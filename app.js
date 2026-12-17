const find = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const paused = () => document.documentElement.classList.contains("paused");

function node(tag, text, className) {
  const item = document.createElement(tag);
  item.textContent = text;
  if (className) item.className = className;
  return item;
}

const technologies = ["Python", "TensorFlow", "OpenCV", "Flask", "MySQL", "Linux", "Docker", "Git", "Flutter", "JavaScript"];
for (const title of technologies) {
  const item = node("li", title);
  const icon = new Image();
  icon.src = "assets/tech/" + title.toLowerCase() + ".svg";
  icon.alt = "";
  item.prepend(icon);
  find("#tech").append(item);
}
for (const item of all("#tech li")) {
  const duplicate = item.cloneNode(true);
  duplicate.setAttribute("aria-hidden", "true");
  find("#tech").append(duplicate);
}

const menu = find(".menu");
const nav = find("nav");
function toggleMenu(open) {
  menu.setAttribute("aria-expanded", String(open));
  nav.classList.toggle("open", open);
}
menu.addEventListener("click", () => toggleMenu(!nav.classList.contains("open")));
document.addEventListener("click", event => {
  if (!menu.contains(event.target)) toggleMenu(false);
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && nav.classList.contains("open")) {
    toggleMenu(false);
    menu.focus();
  }
});

const filters = all(".filters button");
const projects = all(".project");
for (const button of filters) {
  button.addEventListener("click", () => {
    for (const filter of filters) filter.setAttribute("aria-pressed", String(filter === button));
    const category = button.dataset.category;
    for (const project of projects) {
      project.hidden = category !== "all" && category !== project.dataset.type;
    }
  });
}

for (const project of projects) {
  const dialog = project.querySelector("dialog");
  for (const button of project.querySelectorAll("[aria-haspopup=dialog]")) {
    button.addEventListener("click", () => {
      dialog.showModal();
      dialog.scrollTop = 0;
    });
  }
  dialog.querySelector(".close").addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", event => {
    if (event.target !== dialog) return;
    const bounds = dialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right ||
        event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
  });
}

// A local illustration of the duplicate-write check. The full demo runs separately.
const retry = find("#retry-order");
function showRetry(retried) {
  find("#attempts").textContent = retried ? "2" : "1";
  find("#retry-state").textContent = retried
    ? "The second worker found the existing entry and confirmed it. Revenue stayed at $48."
    : "The worker booked $48, then crashed before confirming the write.";
  retry.textContent = retried ? "Reset simulation" : "Retry order";
}
retry.addEventListener("click", () => showRetry(find("#attempts").textContent === "1"));
find("#switchyard-detail").addEventListener("close", () => showRetry(false));

const tax = find("#tax");
const review = find("#review-state");
const currency = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" });
function checkInvoice() {
  const difference = Math.round(tax.valueAsNumber * 100) - 25200;
  review.classList.toggle("matches", tax.validity.valid && difference === 0);
  if (!tax.validity.valid) {
    review.textContent = "Enter a tax amount between ₹0 and ₹99,999 with up to two decimals.";
  } else if (difference === 0) {
    review.textContent = "The amounts match. The total is ₹1,652.";
  } else {
    review.textContent = "The calculated total is " + currency.format(Math.abs(difference) / 100)
      + (difference < 0 ? " below" : " above") + " the printed total.";
  }
}
tax.addEventListener("input", checkInvoice);
find("#fix-tax").addEventListener("click", () => { tax.value = "252"; checkInvoice(); });
find("#receiptflow-detail").addEventListener("close", () => { tax.value = tax.defaultValue; checkInvoice(); });
checkInvoice();

const viewer = find(".viewer");
const switchView = find(".switch-view");
function setModel(open) {
  find("#wastebot .full-image").hidden = open;
  viewer.hidden = !open;
  const walkthrough = viewer.classList.contains("interactive") ? "Explore 3D concept" : "How it works";
  switchView.textContent = open ? "Prototype photos" : walkthrough;
  switchView.setAttribute("aria-pressed", String(open));
}
switchView.addEventListener("click", () => {
  setModel(viewer.hidden);
  find("#wastebot-detail").scrollTop = 0;
});
find("#wastebot-detail").addEventListener("close", () => setModel(false));
const stageDescriptions = [
  "YOLOv8 locates an item. MobileNetV2 classifies the cropped camera image.",
  "The operator controls pickup. The sorting mechanism has destinations for paper and plastic.",
  "The Flutter app uses TCP to send commands and receive updates from the Raspberry Pi."
];
all(".stages button").forEach((button, index) => {
  button.addEventListener("click", () => {
    all(".stages button").forEach(item => item.setAttribute("aria-pressed", String(item === button)));
    find("#stage-description").textContent = stageDescriptions[index];
  });
});
