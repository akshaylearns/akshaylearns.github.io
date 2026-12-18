"use strict";
const $ = (id) => document.getElementById(id);
const icons = {
  up: "M12 16V3m-5 5 5-5 5 5M4 15v5h16v-5",
  spark: "M10 4 8 10 2 12l6 2 2 6 2-6 6-2-6-2zM19 2v6m-3-3h6",
  calendar: "M3 5h18v16H3zM3 10h18M7 3v4m10-4v4",
  download: "M12 3v13m-5-5 5 5 5-5M4 16v5h16v-5",
  search: "M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6",
  db: "M4 6c0-5 16-5 16 0s-16 5-16 0v12c0 5 16 5 16 0V6M4 12c0 5 16 5 16 0",
};
const icon = (key) =>
  '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8"><path d="' +
  icons[key] +
  '"/></svg>';
document
  .querySelectorAll("[data-icon]")
  .forEach((b) => b.insertAdjacentHTML("afterbegin", icon(b.dataset.icon)));
for (const [cls, i] of [
  ["search", "search"],
  ["collection", "db"],
])
  document.querySelector("." + cls).insertAdjacentHTML("afterbegin", icon(i));
const esc = (value) =>
  String(value ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const preview =
  location.pathname.includes("/reviewpulse/") ||
  location.search.includes("preview=1");
const api = "/api/v1/",
  classes = ["positive", "neutral", "negative"],
  limit = 10;
let data = [],
  filtered = [],
  selected = [],
  active = "overview",
  metrics,
  only = false,
  page = 0,
  start = "",
  end = "";
let demoPatterns;
const pct = (a, n) =>
  n ? ((a * 100) / n).toFixed(1).replace(/\.0$/, "") + "%" : "—";
const count = (rs, k) => rs.filter((r) => r.sentiment === k).length;
const match = (r) => r.rating >= 4 && r.phrases.length;
const tag = (k) =>
  '<span class="tag ' + k + '"><i class="dot"></i>' + k + "</span>";
const unique = (arr) => [...new Set(arr.filter(Boolean))].sort();
const group = (rows, fn) => {
  const groups = new Map();
  rows.forEach((r) => {
    const k = fn(r);
    if (k) {
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k).push(r);
    }
  });
  return [...groups.entries()].sort(([a], [b]) => a.localeCompare(b));
};
function highlight(r) {
  let parts = [esc(r.text)];
  if (r.phrases.length) {
    const terms = r.phrases
      .map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
      .join("|");
    parts = r.text
      .split(new RegExp("(" + terms + ")", "ig"))
      .map((s, i) => (i % 2 ? "<mark>" + esc(s) + "</mark>" : esc(s)));
  }
  return parts.join("");
}
function bars(values) {
  const n = values.reduce((a, b) => a + b, 0);
  return (
    '<span class="track" title="' +
    classes.map((k, i) => k + " " + values[i]).join(", ") +
    '">' +
    values
      .map(
        (v, i) =>
          '<i class="' + classes[i] + '" style="width:' + pct(v, n) + '"></i>',
      )
      .join("") +
    "</span>"
  );
}
const legend =
  '<div class="legendline">' +
  classes
    .map((k) => '<span class="' + k + '"><i class="dot"></i>' + k + "</span>")
    .join("") +
  "</div>";
async function get(path, opts) {
  const res = await fetch(path, opts);
  if (!res.ok) {
    const detail = (await res.json().catch(() => ({}))).detail;
    throw Error(
      typeof detail === "string"
        ? detail
        : "Check your selection and try again.",
    );
  }
  return res.json();
}
function modal(html) {
  $("content").innerHTML =
    html + '<div role="status" class="message" id="message"></div>';
  if (!$("modal").open) $("modal").showModal();
  $("modal").scrollTop = 0;
}
function fail(e) {
  const box = $("modal").open ? $("message") : $("notice");
  box.hidden = false;
  box.classList.add("error");
  box.textContent = e.message;
}
function options(id, placeholder, values) {
  $(id).replaceChildren(
    new Option(placeholder, ""),
    ...values.map((k) => new Option(k, k)),
  );
}
function controls() {
  options("product", "All products", unique(data.map((r) => r.product)));
  options("category", "All categories", unique(data.map((r) => r.category)));
  options(
    "topic",
    "All aspects",
    unique(data.flatMap((r) => Object.keys(r.aspects))),
  );
  $("dates").disabled = !data.some((r) => r.date);
  $("status").textContent =
    (preview
      ? "Interactive preview · Invented data"
      : $("collection").value === "1"
        ? "Local · Invented sample"
        : "Local collection") +
    " · " +
    data.length.toLocaleString() +
    " reviews";
  reset();
}
async function load(id) {
  const collections = await get(api + "collections");
  $("collection").replaceChildren(
    ...collections.map(
      (r) =>
        new Option(r.id === 1 ? "Studio sample" : r.name + " · #" + r.id, r.id),
    ),
  );
  if (id) $("collection").value = id;
  const report = await get(
    api + "reports/analytics.json?collection=" + $("collection").value,
  );
  if (String(report.filters.collection) !== $("collection").value) return;
  data = report.rows;
  controls();
}
const fields = ["product", "category", "sentiment", "rating", "topic", "q"];
function reset() {
  fields.forEach((k) => ($(k).value = ""));
  start = end = "";
  only = false;
  page = 0;
  render();
}
function change(view) {
  active = view;
  for (const id of ["overview", "model", "products"])
    $(id).hidden = id !== view;
  $("title").textContent = {
    overview: "Review overview",
    products: "Product insights",
    model: "Model lab",
  }[view];
  $("filters").hidden = $("sources").hidden = view === "model";
  document.querySelectorAll("[data-view]").forEach((b) => {
    b.classList.toggle("active", b.dataset.view === view);
    b.setAttribute("aria-pressed", b.dataset.view === view);
  });
  if (view !== "overview") only = false;
  page = 0;
  render();
}
function filter() {
  const v = Object.fromEntries(fields.map((k) => [k, $(k).value]));
  filtered = data.filter(
    (r) =>
      (!v.product || r.product === v.product) &&
      (!v.category || r.category === v.category) &&
      (!v.rating || String(r.rating ?? "unrated") === v.rating) &&
      (!v.sentiment || r.sentiment === v.sentiment) &&
      (!v.topic || Object.hasOwn(r.aspects, v.topic)) &&
      (!v.q || r.text.toLowerCase().includes(v.q.toLowerCase())) &&
      (!start || (r.date && r.date >= start)) &&
      (!end || (r.date && r.date <= end)),
  );
  selected = only ? filtered.filter(match) : filtered;
  fields.forEach((k) =>
    $(k).parentElement.classList.toggle("filtered", !!v[k]),
  );
  $("dates").classList.toggle("filtered", !!(start || end));
  $("dates").innerHTML =
    icon("calendar") + (start || end ? "Filtered" : "Dates");
}
function aspects(rows) {
  const map = new Map();
  for (const r of rows)
    for (const [name, label] of Object.entries(r.aspects)) {
      if (!map.has(name))
        map.set(name, {
          name,
          total: 0,
          positive: 0,
          neutral: 0,
          mixed: 0,
          negative: 0,
          refs: [],
        });
      const t = map.get(name);
      t.total++;
      t[label]++;
      if (label === "negative") t.refs.push(r);
    }
  return [...map.values()].sort((a, b) => b.total - a.total);
}
function render() {
  filter();
  if (active === "products") {
    compare();
    return;
  }
  if (active === "model") {
    lab();
    return;
  }
  const n = selected.length,
    stats = classes.map((k) => count(selected, k)),
    high = filtered.filter((r) => r.rating >= 4).length,
    hits = filtered.filter(match).length;
  const ring = n
    ? "conic-gradient(var(--pos) 0 " +
      pct(stats[0], n) +
      ",var(--neu) 0 " +
      pct(stats[0] + stats[1], n) +
      ",var(--neg) 0)"
    : "var(--line)";
  $("mix").innerHTML =
    '<div class="ring" style="background:' +
    ring +
    '"><div><b>' +
    n.toLocaleString() +
    '</b><span>reviews</span></div></div><div class="legend">' +
    classes
      .map(
        (k, i) =>
          '<div class="metric ' +
          k +
          '"><i class="dot"></i>' +
          k[0].toUpperCase() +
          k.slice(1) +
          "<b>" +
          stats[i] +
          '</b><span class="hint">' +
          pct(stats[i], n) +
          "</span></div>",
      )
      .join("") +
    "</div>";
  $("sizing").innerHTML =
    '<div class="big">' +
    pct(hits, high) +
    "</div><p>" +
    (high
      ? "<b>" +
        hits +
        " of " +
        high +
        "</b> high-rated reviews include a sizing phrase."
      : "No 4–5 star ratings in this selection.") +
    '</p><div class="track"><i style="width:' +
    (high ? pct(hits, high) : "0%") +
    '"></i></div>';
  $("inspect").disabled = !hits && !only;
  $("inspect").textContent = only ? "Show all reviews →" : "Inspect matches →";
  $("topics").innerHTML =
    aspects(selected)
      .slice(0, 5)
      .map(
        (t) =>
          '<button class="topic" data-topic="' +
          t.name +
          '"><span>' +
          t.name +
          '</span><span class="track"><i style="width:' +
          pct(t.total, n) +
          '"></i></span><b>' +
          t.total +
          "</b></button>",
      )
      .join("") || '<p class="small">No aspect mentions.</p>';
  $("count").textContent = n;
  for (const id of ["all", "only"]) {
    const pressed = (id === "only") === only;
    $(id).classList.toggle("active", pressed);
    $(id).setAttribute("aria-pressed", pressed);
  }
  const first = page * limit;
  $("evidence").innerHTML =
    selected
      .slice(first, first + limit)
      .map(
        (r) =>
          '<button class="row" data-id="' +
          r.id +
          '"><span><strong>' +
          esc(r.product) +
          "</strong><small>" +
          esc(r.category) +
          '</small></span><span class="' +
          (r.rating ? "rating" : "small") +
          '">' +
          (r.rating || "Unrated") +
          '</span><span class="body">' +
          highlight(r) +
          "</span>" +
          tag(r.sentiment) +
          '<span class="arrow">›</span></button>',
      )
      .join("") ||
    '<div class="empty">No matching reviews. Try a different filter or reset the selection.</div>';
  $("range").textContent = n
    ? first + 1 + "–" + Math.min(first + limit, n) + " of " + n
    : "0 reviews";
  $("back").disabled = !page;
  $("next").disabled = first + limit >= n;
}
$("patterns").onclick = async () => {
  modal("<h2>Complaint patterns</h2><p>Grouping reviews…</p>");
  try {
    if (preview && selected.length !== data.length) {
      modal(
        "<h2>Complaint patterns</h2><p>The interactive preview contains precomputed groups for the whole sample. Reset filters to view these groups.</p>",
      );
      return;
    }
    const report = preview
      ? demoPatterns
      : await get(
          api + "analytics/complaints?" + new URLSearchParams(params()),
        );
    const refs = (ids) =>
      sources(
        ids
          .map((id) => selected.find((r) => r.id === id))
          .filter(Boolean)
          .slice(0, 2),
      );
    modal(
      "<h2>Complaint patterns</h2><p>Exploratory TF-IDF clusters of reviews with negative wording. Check the excerpts for actual issues.</p>" +
        (report.clusters
          .map(
            (c) =>
              "<h3>" +
              c.terms.map(esc).join(" · ") +
              " (" +
              c.count +
              ")</h3>" +
              refs(c.evidence),
          )
          .join("") || "<p>Insufficient shared wording.</p>") +
        "<h3>Changes across the last two dated months</h3>" +
        (report.increases
          .map(
            (r) =>
              "<p>" +
              r.topic +
              " · " +
              r.previous +
              " (" +
              r.previous_count +
              "/" +
              r.previous_total +
              ") → " +
              r.current +
              " (" +
              r.current_count +
              "/" +
              r.current_total +
              "). Observed change only.</p>" +
              refs(r.ids),
          )
          .join("") ||
          "<p>No increases with at least two mentions in the latest month, or insufficient dated reviews.</p>"),
    );
  } catch (e) {
    fail(e);
  }
};
function compare() {
  const groups = group(selected, (r) => r.product);
  $("compare").innerHTML =
    legend +
    (groups
      .map(([p, rs]) => {
        const n = rs.length,
          high = rs.filter((r) => r.rating >= 4).length,
          hits = rs.filter(match).length;
        return (
          '<button class="comp" data-product="' +
          esc(p) +
          '"><span>' +
          esc(p) +
          "<br><small>" +
          n +
          " reviews" +
          (n < 10 ? " · small sample" : "") +
          "</small></span>" +
          bars(classes.map((k) => count(rs, k))) +
          "<span>" +
          pct(count(rs, "positive"), n) +
          " positive</span><span>" +
          hits +
          "/" +
          high +
          " <small>sizing matches</small></span></button>"
        );
      })
      .join("") || "No products in this selection.");
  $("trend").innerHTML =
    group(selected, (r) => r.date?.slice(0, 7))
      .map(
        ([m, rs]) =>
          '<div class="mini">' +
          m +
          bars(classes.map((k) => count(rs, k))) +
          rs.length +
          "</div>",
      )
      .join("") || "<p>No review dates available.</p>";
  const topics = aspects(selected);
  $("aspectBars").innerHTML =
    topics
      .map(
        (t) =>
          '<div class="mini">' +
          t.name +
          bars(classes.map((k) => t[k] + (k === "neutral" ? t.mixed : 0))) +
          t.total +
          "</div>",
      )
      .join("") +
    '<p class="small">Rule-based estimates. Grey includes mixed and neutral mentions.</p>';
  const t = topics.sort((a, b) => b.negative - a.negative)[0];
  $("recommend").innerHTML = t?.negative
    ? "<p><b>" +
      t.name +
      "</b> has negative wording in " +
      t.negative +
      " of " +
      t.total +
      " mentions. Check these examples before deciding what to change.</p>" +
      sources(t.refs.slice(0, 3))
    : "<p>No negative aspect signals.</p>";
}
function lab() {
  const s = metrics.test,
    rows = Object.entries(metrics.validation);
  if (metrics.transformer)
    rows.push(["MiniLM + logistic", metrics.transformer.validation]);
  $("model").innerHTML =
    '<div class="cards">' +
    [
      ["Selected classifier", metrics.selected],
      ["Test accuracy", pct(s.accuracy, 1)],
      ["Test macro F1", s.macro_f1.toFixed(3)],
    ]
      .map(
        ([k, v]) =>
          "<article><h2>" +
          k +
          '</h2><div class="big">' +
          v +
          "</div></article>",
      )
      .join("") +
    "</div>" +
    '<section class="panel inset"><h2>Model comparison · validation</h2><p>2,800 training reviews and 600 validation reviews. Macro F1 gives each class equal weight.</p><table class="scores"><thead><tr><th>Classifier</th><th>Accuracy</th><th>Macro F1</th><th>Weighted F1</th></tr></thead><tbody>' +
    rows
      .map(
        ([k, v]) =>
          "<tr><td>" +
          k +
          "</td><td>" +
          pct(v.accuracy, 1) +
          "</td><td>" +
          v.macro_f1.toFixed(3) +
          "</td><td>" +
          v.weighted_f1.toFixed(3) +
          "</td></tr>",
      )
      .join("") +
    "</tbody></table></section>" +
    '<section class="panel inset"><h2>Held-out test · 600 reviews</h2><p>Stars approximate sentiment. Ratings 1–2 are negative, 3 neutral and 4–5 positive. Only the text enters the classifier.</p><table class="scores"><thead><tr><th>Class</th><th>Precision</th><th>Recall</th><th>F1</th><th>Rows</th></tr></thead><tbody>' +
    classes
      .map((k) => {
        const v = s.classes[k];
        return (
          "<tr><td>" +
          k +
          "</td><td>" +
          v.precision.toFixed(3) +
          "</td><td>" +
          v.recall.toFixed(3) +
          "</td><td>" +
          v["f1-score"].toFixed(3) +
          "</td><td>" +
          v.support +
          "</td></tr>"
        );
      })
      .join("") +
    "</tbody></table><p>Overall sentiment can miss a specific complaint. Sizing phrases are flagged independently. Review each match before acting.</p></section>";
}
function sources(rows) {
  return rows
    .map(
      (r) =>
        '<button class="source" data-id="' +
        r.id +
        '"><b>#' +
        r.id +
        " · " +
        esc(r.product) +
        "</b>" +
        esc(r.text.slice(0, 150)) +
        (r.text.length > 150 ? "…" : "") +
        "</button>",
    )
    .join("");
}
function detail(id) {
  const r = data.find((r) => r.id === id);
  modal(
    "<h2>" +
      esc(r.product) +
      "</h2><p>#" +
      r.id +
      " · " +
      (r.rating ? r.rating + " stars" : "Unrated") +
      (r.date ? " · " + r.date : "") +
      '</p><div class="quote">' +
      highlight(r) +
      '</div><div class="label">Overall prediction ' +
      tag(r.sentiment) +
      "</div><h3>Aspect estimates</h3>" +
      (Object.entries(r.aspects)
        .map(([k, v]) => '<div class="metric">' + k + tag(v) + "</div>")
        .join("") || "<p>No phrases identified.</p>") +
      '<p class="small">These rules read clauses separately and may miss negation or implied criticism.</p>' +
      (r.phrases.length
        ? "<h3>Matched wording</h3><p>" +
          r.phrases.map(esc).join(", ") +
          ". A phrase may describe a successful fit.</p>"
        : ""),
  );
}

function params() {
  const query = { collection: Number($("collection").value), candidates: only };
  for (const k of fields) if ($(k).value) query[k] = $(k).value;
  if (start) query.start = start;
  if (end) query.end = end;
  return query;
}
function ask() {
  modal(
    "<h2>Ask about these reviews</h2><p>" +
      selected.length +
      " reviews in scope. Answers use the selected collection.</p>" +
      '<div class="actionline"><button class="outline">What are the common complaints?</button><button class="outline">Find hidden sizing issues</button><button class="outline">Negative fabric feedback</button></div>' +
      '<form id="question"><label>Question<input id="prompt" required minlength="2" maxlength="300" placeholder="What should we improve?"></label>' +
      (metrics.semantic
        ? '<label><input type="checkbox" id="semantic"> MiniLM search for free text</label>'
        : "") +
      (!preview
        ? '<label><input type="checkbox" id="generate"> Select quotes with local Ollama (optional)</label>'
        : "") +
      '<button class="primary">Find evidence</button></form><div id="answer" aria-live="polite"></div>',
  );
  const form = $("question"),
    out = $("answer");
  document.querySelectorAll(".actionline button").forEach(
    (b) =>
      (b.onclick = () => {
        $("prompt").value = b.textContent;
        form.requestSubmit();
      }),
  );
  form.onsubmit = async (e) => {
    e.preventDefault();
    const question = $("prompt").value;
    out.textContent = "Checking reviews…";
    try {
      let result;
      if (preview) {
        const q = question.toLowerCase(),
          ts = aspects(selected),
          t = ts.find((t) => q.includes(t.name.toLowerCase()));
        const top = t || ts.sort((a, b) => b.negative - a.negative)[0];
        let answer =
            "This preview can show common complaints, sizing and negative aspect feedback.",
          evidence = [];
        if (/why|returns?|sales|revenue/.test(q))
          answer = "Reviews alone cannot establish this.";
        else if (/sizing|hidden/.test(q)) {
          evidence = selected.filter(match);
          answer =
            evidence.length +
            " of " +
            selected.filter((r) => r.rating >= 4).length +
            " high-rated reviews match sizing phrases.";
        } else if (top && (t || /complaints?|improve|issues/.test(q))) {
          evidence = top.refs;
          answer =
            top.name +
            " has negative wording in " +
            top.negative +
            " of " +
            top.total +
            " mentions.";
        }
        result = {
          answer,
          evidence: evidence.slice(0, 5),
          method: "Sample data · wording rules",
        };
      } else
        result = await get(api + "assistant/query", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...params(),
            question,
            semantic: !!$("semantic")?.checked,
            generate: !!$("generate")?.checked,
          }),
        });
      out.innerHTML =
        '<p class="small">' +
        esc(result.method) +
        "</p><p>" +
        esc(result.answer) +
        "</p>" +
        sources(result.evidence);
    } catch (e) {
      out.textContent = e.message;
    }
  };
}
function importFile() {
  if (preview) {
    modal(
      '<h2>Use your own reviews</h2><p>This public preview shows invented reviews only. Install the app to import files privately, train the classifier and use semantic search.</p><p><a href="https://github.com/akshaylearns/ReviewPulse#quick-start" target="_blank" rel="noopener">Open the setup guide ↗</a></p>',
    );
    return;
  }
  modal(
    '<h2>Import reviews</h2><p>Choose a UTF-8 CSV or JSON array. Use product and text, with optional category, rating (1–5) and date (YYYY-MM-DD). Each file becomes a separate collection on this computer.</p><form id="send"><label>File · up to 10 MiB<input type="file" id="file" accept=".csv,.json" required></label><button class="primary">Analyse file</button></form><h3>Or add one review</h3><form id="manual"><label>Product<input required id="item" maxlength="100"></label><label>Rating (optional)<input type="number" min="1" max="5" id="stars"></label><label>Feedback<textarea id="body" required maxlength="5000"></textarea></label><button class="outline">Create collection</button></form>',
  );
  for (const k of ["send", "manual"])
    $(k).onsubmit = async (e) => {
      e.preventDefault();
      const fd = new FormData();
      if (k === "send") fd.append("file", $("file").files[0]);
      else
        fd.append(
          "file",
          new File(
            [
              JSON.stringify([
                {
                  product: $("item").value,
                  rating: $("stars").value,
                  text: $("body").value,
                },
              ]),
            ],
            "manual.json",
          ),
        );
      const msg = $("message");
      msg.classList.remove("error");
      msg.textContent = "Analysing…";
      try {
        const r = await get(api + "reviews/upload", {
          method: "POST",
          body: fd,
        });
        await load(r.id);
        change("overview");
        modal(
          "<h2>" +
            (r.replay ? "Collection reopened" : "Import complete") +
            "</h2><p>" +
            r.inserted +
            " new reviews · " +
            r.duplicates +
            " duplicates · " +
            r.rejected +
            " rejected in source file</p><p>" +
            r.accepted +
            ' reviews available in this collection.</p><div class="issues">' +
            r.issues
              .map((i) => "<p>Row " + i.row + " · " + esc(i.reason) + "</p>")
              .join("") +
            '</div><div class="tools"><button class="primary" id="done">View reviews</button></div>',
        );
        $("done").onclick = () => $("modal").close();
      } catch (e) {
        fail(e);
      }
    };
}
function exportFile() {
  modal(
    "<h2>Export selection</h2><p>" +
      selected.length +
      ' matching reviews across all pages. Check the content before sharing.</p><div class="tools"><button class="primary" id="csv">Review CSV</button><button class="outline" id="json">Analytics JSON</button><button class="outline" id="pdf">Print / PDF</button></div>',
  );
  for (const k of ["csv", "json"])
    $(k).onclick = async () => {
      try {
        let blob;
        if (preview) {
          const lines = [
            ["product", "text", "rating", "sentiment"],
            ...selected.map((r) => [r.product, r.text, r.rating, r.sentiment]),
          ];
          blob = new Blob([
            k === "json"
              ? JSON.stringify(
                  { reviews: selected, aspects: aspects(selected) },
                  null,
                  2,
                )
              : lines
                  .map((line) =>
                    line
                      .map((s) => '"' + String(s).replaceAll('"', '""') + '"')
                      .join(","),
                  )
                  .join("\r\n"),
          ]);
        } else {
          const resp = await fetch(
            api +
              "reports/" +
              (k === "csv" ? "reviews.csv" : "analytics.json") +
              "?" +
              new URLSearchParams(params()),
          );
          if (!resp.ok) throw Error("Export failed. Check your filters.");
          blob = await resp.blob();
        }
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = "reviewpulse." + k;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 2000);
        $("modal").close();
      } catch (e) {
        fail(e);
      }
    };
  $("pdf").onclick = () => {
    $("modal").close();
    const high = filtered.filter((r) => r.rating >= 4).length;
    const t = aspects(selected);
    $("printReport").innerHTML =
      "<h1>ReviewPulse · Apparel report</h1><p>" +
      esc($("collection").selectedOptions[0].text) +
      " · " +
      selected.length +
      " reviews · " +
      (preview || $("collection").value === "1"
        ? "Invented examples"
        : "Imported collection") +
      "</p><p>" +
      Object.entries(params())
        .filter(([k, v]) => k !== "collection" && v)
        .map(([k, v]) => esc(k) + " = " + esc(v))
        .join(" · ") +
      "</p><h2>Overall predictions</h2><p>" +
      classes.map((k) => k + " " + count(selected, k)).join(" · ") +
      "</p><p>" +
      filtered.filter(match).length +
      " sizing matches in " +
      high +
      " high-rated reviews before the sizing toggle.</p><h2>Aspect mentions</h2><p>" +
      t
        .map((a) => a.name + " " + a.total + " (" + a.negative + " negative)")
        .join(" · ") +
      "</p><h2>Supporting reviews</h2><p>Predictions and phrase matches require human verification.</p>" +
      selected
        .map(
          (r) =>
            '<div class="quote">#' +
            r.id +
            " · " +
            esc(r.product) +
            " · " +
            (r.rating || "unrated") +
            " · " +
            r.sentiment +
            "<br>" +
            highlight(r) +
            "</div>",
        )
        .join("");
    window.print();
  };
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  const ds = b.dataset;
  if (ds.view) change(ds.view);
  if (ds.id) detail(Number(ds.id));
  if (ds.topic) {
    $("topic").value = ds.topic;
    page = 0;
    render();
  }
  if (ds.product) {
    $("product").value = ds.product;
    change("overview");
    window.scrollTo(0, 0);
  }
});
for (const id of fields)
  $(id).addEventListener("input", () => {
    page = 0;
    render();
  });
$("collection").onchange = () => load($("collection").value).catch(fail);
$("clear").onclick = reset;
$("dates").onclick = () => {
  modal(
    '<h2>Review dates</h2><label>Start<input type="date" id="start" value="' +
      start +
      '"></label><label>End<input type="date" id="end" value="' +
      end +
      '"></label><button class="primary" id="apply">Apply dates</button>',
  );
  $("apply").onclick = () => {
    if (
      $("start").value &&
      $("end").value &&
      $("start").value > $("end").value
    ) {
      $("message").textContent = "End date precedes start.";
      return;
    }
    start = $("start").value;
    end = $("end").value;
    page = 0;
    render();
    $("modal").close();
  };
};
$("inspect").onclick = () => {
  only = !only;
  page = 0;
  render();
};
$("all").onclick = () => {
  only = false;
  page = 0;
  render();
};
$("only").onclick = () => {
  only = true;
  page = 0;
  render();
};
$("next").onclick = () => {
  page++;
  render();
};
$("back").onclick = () => {
  page--;
  render();
};
$("import").onclick = importFile;
$("export").onclick = exportFile;
$("ask").onclick = ask;
async function init() {
  if (preview) {
    const payload = await get("sample.json");
    data = payload.rows;
    metrics = payload.metrics;
    demoPatterns = payload.complaints;
    $("collection").replaceChildren(new Option("Studio sample", "1"));
    $("collection").disabled = true;
    $("import").innerHTML = icon("download") + "Get app";
    controls();
  } else {
    metrics = await get(api + "models/metrics");
    await load();
  }
}
init().catch(fail);
