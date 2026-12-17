const projects = [
  {
    id: "wastebot", name: "WasteBot", repo: "WasteBot", type: "ai",
    category: "Robotics & computer vision", image: "prototype.jpg",
    alt: "Two views of the WasteBot chassis, sorting bin and electronics from the project report.",
    description: "A four-wheel rover that spots objects on camera and classifies waste on a Raspberry Pi. An operator drives it and controls pickup from a Flutter app.",
    tools: ["YOLOv8", "MobileNetV2", "Raspberry Pi", "Flutter"],
    notes: [
      ["From camera to controller", "For our final-year project, I trained and deployed vision models on a Raspberry Pi 4. YOLOv8 locates an object and MobileNetV2 predicts its material. The app exchanges commands and status updates with the Pi over TCP."],
      ["Testing the classifier", "The classifier correctly identified 87 of 94 paper and plastic source photos after the team removed duplicate images and overlaps with training and validation. We had too few metal samples to evaluate that class reliably."],
      ["What changed on the bench", "Automatic pickup proved unreliable on the prototype. The revised software gives the operator control of the gripper over live video and uses separate ESP32 controllers for driving and sorting. Grasping and basket alignment still need physical verification."]
    ]
  },
  {
    id: "classbook", name: "Classbook", repo: "classbook", type: "ai",
    category: "Facial recognition & attendance", image: "classbook.jpg",
    alt: "Classbook teacher dashboard with classroom totals, attendance and exam marks.",
    description: "Teachers can take attendance with a camera, review the suggested matches and save a lesson register. Students see their own attendance and marks.",
    tools: ["FaceNet", "OpenCV", "Flask", "SQLite"],
    notes: [
      ["Enrollment", "MTCNN detects and crops the face in an enrollment photo. FaceNet converts it into a 512-value vector that the application stores with the student’s record and model version."],
      ["Taking the roll", "The application compares camera detections to the selected class roster. A match must be unique and fall within the distance threshold. The teacher can correct the proposed register before saving."],
      ["Student records", "Attendance is recorded by lesson and subject. Students sign in to review those records alongside their exam results."]
    ]
  },
  {
    id: "switchyard", name: "Switchyard", repo: "switchyard", type: "software",
    category: "Backend engineering", demo: "https://akshaylearns.github.io/switchyard/",
    description: "An order-processing system that turns purchases into warehouse pick lists. A failed worker can retry an order without counting the same sale twice.",
    tools: ["Python", "Flask", "SQLite", "WebAssembly"],
    notes: [
      ["Recovering from a crash", "A worker can commit revenue and then crash before acknowledging it. Switchyard records pending work with the order and makes repeat deliveries safe for downstream consumers."],
      ["Warehouse synchronization", "A warehouse service reads a paginated change feed. It saves each batch and its checkpoint together, so it can resume after a connection failure."],
      ["Try the recovery path", "In the live demo, open order ORD-00005 and replay its failed ledger delivery. Then open Warehouse to build a pick list from the sample orders."]
    ]
  },
  {
    id: "receipt", name: "ReceiptFlow", repo: "ReceiptFlow", type: "ai",
    category: "Document intelligence", image: "invoice.png",
    alt: "The sample invoice used to test line-item extraction in ReceiptFlow.",
    description: "A document review tool that reads receipts and invoices, suggests expense categories and flags totals that don’t add up before they reach a report.",
    tools: ["FastAPI", "OpenCV", "RapidOCR", "scikit-learn"],
    notes: [
      ["Reading the document", "The Python edition extracts text from scans and PDFs. A classifier uses the vendor and line-item descriptions to propose one of six expense categories."],
      ["A check the reviewer can see", "The app compares the line items, tax and discount with the printed total. Changing tax from ₹252 to ₹250 on the sample invoice triggers a mismatch."],
      ["Keeping reports consistent", "A reviewer can correct the fields or save a draft. Only verified expenses enter spending reports. Duplicate uploads link back to the existing record."]
    ]
  },
  {
    id: "hospital", name: "Hospital System", repo: "hospital-system", type: "software",
    category: "Scheduling & database design", image: "hospital.png",
    alt: "Staff sign-in screen of the Hospital System application.",
    description: "A scheduling app for hospital staff. Administrators manage patients and appointments, and each doctor sees an individual register and schedule.",
    tools: ["Flask", "MySQL", "Python", "Docker"],
    notes: [
      ["Booking rules", "The server looks up a patient’s assigned doctor when scheduling a visit. MySQL enforces unique booked slots for both patients and doctors, even when requests arrive together."],
      ["Patient discharge", "A single transaction updates the patient record and cancels open bookings. Completed and cancelled visits retain their original appointment times."]
    ]
  },
  {
    id: "marks", name: "Mark Management", repo: "Mark-Management-System", type: "software",
    category: "Web development & SQL", image: "marks.png",
    alt: "Subject-wise mark sheet generated from a fictional student record.",
    description: "A Flask exam register that records subject marks and builds a results sheet for a student and exam. The database prevents duplicate entries.",
    tools: ["Python", "Flask", "MySQL", "SQL"],
    notes: [
      ["Choosing a key", "A student can sit several exams in the same subject. I used a composite key of student, subject and exam so each result is unique while midterm and final marks stay separate."],
      ["Generating the mark sheet", "The entry form saves related records and marks together. A query joins the marks, subjects and exams to return a readable result sheet."]
    ]
  }
];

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

let visible = projects;
let current = projects[0];
const names = find("#project-names");
const art = find(".art");
const viewer = find(".viewer");
const switchView = find(".switch-view");
const dialog = find("dialog");
const body = find("#dialog-body");
const repoURL = project => "https://github.com/akshaylearns/" + project.repo;
const asset = project => "assets/projects/" + project.image;

function projectImage(project) {
  const img = new Image();
  img.src = asset(project);
  img.alt = project.alt;
  return img;
}

function orderDiagram() {
  const flow = node("div", "", "flow");
  for (const [label, value] of [["Order accepted", "ORD-00005"], ["Ledger retry", "Attempt 4"], ["Warehouse", "Ready to pick"]]) {
    const row = node("div", label);
    row.append(node("small", value));
    flow.append(row);
  }
  return flow;
}

function setModel(open) {
  art.hidden = open;
  viewer.hidden = !open;
  const walkthrough = viewer.classList.contains("interactive") ? "Explore 3D concept" : "How it works";
  switchView.textContent = open ? "Prototype photos" : walkthrough;
  switchView.setAttribute("aria-pressed", String(open));
  find(".zoom").hidden = open || !current.image;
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

function showProject(project, direction = 1) {
  current = project;
  setModel(false);
  switchView.hidden = project.id !== "wastebot";
  art.dataset.project = project.id;
  art.removeAttribute("role");
  art.removeAttribute("aria-label");
  if (project.id === "wastebot") {
    art.setAttribute("role", "img");
    art.setAttribute("aria-label", project.alt);
    art.replaceChildren(node("div", "", "prototype"), node("div", "", "prototype"));
  } else {
    art.replaceChildren(project.image ? projectImage(project) : orderDiagram());
  }
  find(".details .category").textContent = project.category;
  find(".details h3").textContent = project.name;
  find(".description").textContent = project.description;
  find(".tags").replaceChildren(...project.tools.map(tool => node("span", tool)));
  find(".source").href = repoURL(project);
  find(".demo")?.remove();
  if (project.demo) {
    const demo = node("a", "Live demo", "demo");
    demo.href = project.demo;
    demo.target = "_blank";
    demo.rel = "noopener";
    find(".project-links").append(demo);
  }
  const index = visible.indexOf(project);
  all("#project-names button").forEach((button, i) => button.setAttribute("aria-pressed", String(index === i)));
  find(".indicators").replaceChildren(...visible.map((item, i) => node("i", "", index === i ? "active" : "")));
  const active = names.children[index];
  if (active.offsetLeft < names.scrollLeft || active.offsetLeft + active.offsetWidth > names.scrollLeft + names.clientWidth) {
    names.scrollTo({ left: active.offsetLeft - (names.clientWidth - active.offsetWidth) / 2, behavior: paused() ? "instant" : "smooth" });
  }
  if (paused() || reduced.matches) return;
  for (const panel of [art, find(".details")]) {
    panel.getAnimations().forEach(animation => animation.cancel());
    panel.animate([{ opacity: .2, transform: "translateX(" + 22 * direction + "px)" }, { opacity: 1, transform: "none" }],
      { duration: 460, easing: "cubic-bezier(.2,.75,.2,1)" });
  }
}

function filterProjects(type) {
  visible = projects.filter(project => type === "all" || project.type === type);
  all(".filters button").forEach(button => button.setAttribute("aria-pressed", String(button.dataset.category === type)));
  names.replaceChildren(...visible.map(project => {
    const button = node("button", project.name);
    button.addEventListener("click", () => showProject(project, Math.sign(visible.indexOf(project) - visible.indexOf(current))));
    return button;
  }));
  showProject(visible[0]);
}
all(".filters button").forEach(button => button.addEventListener("click", () => filterProjects(button.dataset.category)));
filterProjects("all");
function step(amount) {
  const index = (visible.indexOf(current) + amount + visible.length) % visible.length;
  showProject(visible[index], amount);
}
find(".previous").addEventListener("click", () => step(-1));
find(".next").addEventListener("click", () => step(1));
find(".showcase").addEventListener("keydown", event => {
  if (!["ArrowRight", "ArrowLeft"].includes(event.key)) return;
  event.preventDefault();
  step(event.key === "ArrowRight" ? 1 : -1);
  if (names.contains(event.target)) names.children[visible.indexOf(current)].focus({preventScroll:true});
});
let touchStart;
find(".media").addEventListener("touchstart", event => {
  touchStart = viewer.hidden && event.touches.length === 1 ? event.touches[0] : null;
}, { passive: true });
find(".media").addEventListener("touchend", event => {
  if (!touchStart) return;
  const { clientX, clientY } = event.changedTouches[0];
  const distance = clientX - touchStart.clientX;
  if (Math.abs(distance) > 52 && Math.abs(distance) > 1.4 * Math.abs(clientY - touchStart.clientY)) step(distance < 0 ? 1 : -1);
  touchStart = null;
});

function openDialog(large) {
  dialog.classList.toggle("large", large);
  find("#dialog-title").textContent = current.name;
  body.replaceChildren();
  if (large) body.append(projectImage(current));
  else {
    for (const [heading, copy] of current.notes) body.append(node("h3", heading), node("p", copy));
    const source = node("a", "View repository");
    source.href = repoURL(current);
    source.target = "_blank";
    source.rel = "noopener";
    body.append(source);
    if (current.demo) body.append(find(".demo").cloneNode(true));
  }
  dialog.showModal();
  dialog.scrollTop = 0;
}
find(".zoom").addEventListener("click", () => openDialog(true));
find(".notes").addEventListener("click", () => openDialog(false));
find(".close").addEventListener("click", () => dialog.close());
dialog.addEventListener("click", event => {
  if (event.target !== dialog) return;
  const bounds = dialog.getBoundingClientRect();
  if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
});
