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

const projects = all(".project");
const gallery = find(".showcase");
const names = find("#project-names");
const viewer = find(".viewer");
const switchView = find(".switch-view");
const titleOf = project => project.querySelector(".details h3").textContent;
let visible = projects;
let current;

function showProject(index, direction) {
  if (!viewer.hidden) setModel(false);
  current = visible[index];
  for (const project of projects) project.hidden = project !== current;
  Array.from(names.children).forEach((button, i) => {
    button.setAttribute("aria-pressed", String(i === index));
  });
  find(".indicators").replaceChildren(...visible.map((_, i) => node("i", "", i === index ? "active" : "")));
  const active = names.children[index];
  if (active.offsetLeft < names.scrollLeft || active.offsetLeft + active.offsetWidth > names.scrollLeft + names.clientWidth) {
    names.scrollTo({ left: active.offsetLeft - (names.clientWidth - active.offsetWidth) / 2, behavior: paused() ? "instant" : "smooth" });
  }
  if (!direction || paused() || reduced.matches) return;
  for (const panel of current.querySelectorAll(".art, .details")) {
    panel.getAnimations().forEach(animation => animation.cancel());
    panel.animate([{ opacity: .2, transform: "translateX(" + 22 * direction + "px)" }, { opacity: 1, transform: "none" }],
      { duration: 460, easing: "cubic-bezier(.2,.75,.2,1)" });
  }
}

function filterProjects(type) {
  visible = projects.filter(project => type === "all" || project.dataset.type === type);
  for (const button of all(".filters button")) {
    button.setAttribute("aria-pressed", String(button.dataset.category === type));
  }
  names.replaceChildren(...visible.map((project, index) => {
    const button = node("button", titleOf(project));
    button.setAttribute("aria-controls", project.id);
    button.addEventListener("click", () => showProject(index, Math.sign(index - visible.indexOf(current))));
    return button;
  }));
  showProject(0, current ? 1 : 0);
}
for (const button of all(".filters button")) {
  button.addEventListener("click", () => filterProjects(button.dataset.category));
}
filterProjects("all");

function step(amount) {
  const index = (visible.indexOf(current) + amount + visible.length) % visible.length;
  showProject(index, amount);
}
find(".previous").addEventListener("click", () => step(-1));
find(".next").addEventListener("click", () => step(1));
gallery.addEventListener("keydown", event => {
  if (event.target.closest("dialog") || !["ArrowRight", "ArrowLeft"].includes(event.key)) return;
  event.preventDefault();
  const focusName = names.contains(event.target) || current.contains(event.target);
  step(event.key === "ArrowRight" ? 1 : -1);
  if (focusName) names.children[visible.indexOf(current)].focus({ preventScroll: true });
});

let touchStart;
gallery.addEventListener("touchstart", event => {
  touchStart = event.target.closest(".art") && event.touches.length === 1 ? event.touches[0] : null;
}, { passive: true });
gallery.addEventListener("touchend", event => {
  if (!touchStart) return;
  const { clientX, clientY } = event.changedTouches[0];
  const distance = clientX - touchStart.clientX;
  if (Math.abs(distance) > 52 && Math.abs(distance) > 1.4 * Math.abs(clientY - touchStart.clientY)) step(distance < 0 ? 1 : -1);
  touchStart = null;
});

const imageDialog = find("#image-dialog");
for (const button of all(".project [aria-haspopup=dialog]")) {
  button.addEventListener("click", () => {
    const dialog = document.getElementById(button.getAttribute("aria-controls"));
    if (dialog === imageDialog) {
      const image = current.querySelector(".full-image").cloneNode();
      image.loading = "eager";
      find("#image-title").textContent = titleOf(current);
      find(".image-content").replaceChildren(image);
    }
    dialog.showModal();
    dialog.scrollTop = 0;
  });
}
for (const dialog of all("dialog")) {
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

function setModel(open) {
  find("#wastebot .art").hidden = open;
  viewer.hidden = !open;
  const walkthrough = viewer.classList.contains("interactive") ? "Explore 3D concept" : "How it works";
  switchView.textContent = open ? "Prototype photos" : walkthrough;
  switchView.setAttribute("aria-pressed", String(open));
}
switchView.addEventListener("click", () => setModel(viewer.hidden));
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
