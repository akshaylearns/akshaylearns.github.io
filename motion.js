(() => {
  const root = document.documentElement;
  const hero = find(".hero");
  const portrait = find(".portrait");
  const toggle = find(".motion");
  const timeline = find(".timeline");
  const bar = find(".progress");
  const canvas = find("#waves");
  const ctx = canvas.getContext("2d");
  let width = 0, height = 0, phase = 0;
  let raf = 0, last = 0, elapsed = 0;
  let dx = 0, dy = 0, px = 0, py = 0;
  let inView = true;
  const stars = Array.from({length: 108}, () => ({
    x: Math.random(), y: Math.random(), size: .3 + Math.random() * 1.1, shift: Math.random() * Math.PI * 2
  }));

  function draw() {
    if (!ctx || !width) return;
    ctx.clearRect(0, 0, width, height);
    const narrow = width <= 700;
    const base = height * (narrow ? .8 : .62);
    const amplitude = narrow ? height * .12 : height * .24;
    const ink = ctx.createLinearGradient(0, 0, width, 0);
    ink.addColorStop(0, narrow ? "#8974dc75" : "#7462af42");
    ink.addColorStop(.3, narrow ? "#baa0fc85" : "#6559a110");
    ink.addColorStop(.55, "#a895ff6b");
    ink.addColorStop(.74, "#9768ff80");
    ink.addColorStop(1, "#b5a0ffba");
    ctx.lineWidth = .8;
    ctx.strokeStyle = ink;
    for (let strand = 0; strand < 42; strand++) {
      const offset = strand / 41;
      ctx.beginPath();
      for (let i = 0; i <= 120; i++) {
        const u = i / 120;
        const ripples = Math.sin(u * 7.4 + 1.35 + phase * .62 + offset * .72);
        const weave = Math.sin(u * 10.2 + phase * .47 + 1.7 - offset * 1.8);
        const y = base + amplitude * ((.75 - u) * 1.8 + ripples * .82 + weave * .48 + (offset - .5) * 1.24) + py * u;
        ctx.lineTo(width * u, y);
      }
      ctx.globalAlpha = .33 + .5 * (1 - offset);
      ctx.stroke();
    }
    ctx.fillStyle = "#ded6ff";
    for (const star of stars) {
      const x = star.x * width + Math.sin(phase + star.shift) * 9 + px * star.size;
      const y = star.y * height + Math.cos(phase + star.shift) * 7 + py * star.size;
      ctx.globalAlpha = (.33 + .29 * Math.sin(phase * 1.9 + star.shift)) * (star.x < .48 ? .38 : .92);
      ctx.beginPath();
      ctx.arc(x, y, star.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function resize() {
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    width = hero.clientWidth;
    height = hero.clientHeight;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx?.setTransform(ratio, 0, 0, ratio, 0, 0);
    draw();
  }
  function frame(now) {
    if (now - last > 32) {
      elapsed += Math.min(80, now - last);
      last = now;
      phase = elapsed * .00036;
      px += (dx - px) * .09;
      py += (dy - py) * .09;
      portrait.style.setProperty("--px", px.toFixed(2) + "px");
      portrait.style.setProperty("--py", py.toFixed(2) + "px");
      draw();
    }
    raf = requestAnimationFrame(frame);
  }
  function syncMotion() {
    cancelAnimationFrame(raf);
    if (inView && !paused() && !document.hidden) {
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }
  }
  function setPaused(value) {
    root.classList.toggle("paused", value);
    toggle.setAttribute("aria-pressed", String(value));
    toggle.setAttribute("aria-label", value ? "Play animations" : "Pause animations");
    if (value) {
      portrait.style.setProperty("--lift", "0px");
      document.getAnimations().filter(animation => !animation.animationName).forEach(animation => animation.cancel());
      timeline.style.setProperty("--track", 1);
    }
    syncMotion();
  }
  setPaused(reduced.matches);
  reduced.addEventListener("change", event => setPaused(event.matches));
  toggle.addEventListener("click", () => setPaused(!paused()));
  document.addEventListener("visibilitychange", syncMotion);
  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    syncMotion();
  }).observe(hero);
  new ResizeObserver(resize).observe(hero);
  hero.addEventListener("pointermove", event => {
    if (event.pointerType !== "mouse" || paused()) return;
    const rect = hero.getBoundingClientRect();
    dx = ((event.clientX - rect.left) / rect.width - .5) * 18;
    dy = ((event.clientY - rect.top) / rect.height - .5) * 12;
  });
  hero.addEventListener("pointerleave", () => { dx = dy = 0; });

  const navLinks = all("nav a");
  const sections = navLinks.slice(1).map(link => find(link.hash));
  let scheduled = false;
  function updateScroll() {
    scheduled = false;
    const scrollable = root.scrollHeight - innerHeight;
    const progress = Math.max(0, Math.min(1, scrollY / Math.max(1, scrollable)));
    bar.style.transform = "scaleX(" + progress + ")";
    const bounds = timeline.getBoundingClientRect();
    const track = Math.min(1, Math.max(0, (innerHeight * .82 - bounds.top) / bounds.height));
    timeline.style.setProperty("--track", paused() ? 1 : track);
    if (inView && !paused()) portrait.style.setProperty("--lift", Math.min(58, scrollY * .105) + "px");
    let active = 0;
    sections.forEach((section, i) => {
      if (section.getBoundingClientRect().top < innerHeight * .38) active = i + 1;
    });
    if (find("#contact").getBoundingClientRect().top < innerHeight * .55) active = -1;
    navLinks.forEach((link, i) => {
      if (i === active) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
  }
  function queueScroll() {
    if (!scheduled) requestAnimationFrame(updateScroll);
    scheduled = true;
  }
  document.addEventListener("scroll", queueScroll, { passive: true });
  window.addEventListener("resize", queueScroll);
  updateScroll();

  const ease = "cubic-bezier(.19,.74,.22,1)";
  if (!paused()) {
    all(".intro > .kicker, h1 > *, .intro h2, .lead, .actions, .socials").forEach((element, i) => {
      element.animate([
        { opacity: 0, transform: "translateY(24px)", clipPath: "inset(0 0 100% 0)" },
        { opacity: 1, transform: "none", clipPath: "inset(-10% -10% -10% -10%)" }
      ], { duration: 790, delay: i * 67, easing: ease, fill: "backwards" });
    });
    portrait.animate([{ opacity: 0, transform: "scale(.94)" }, { opacity: 1, transform: "scale(1)" }],
      { duration: 1050, easing: ease });
  }
  const reveal = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      reveal.unobserve(entry.target);
      if (paused()) continue;
      entry.target.animate([{ opacity: 0, transform: "translateY(34px)" }, { opacity: 1, transform: "none" }],
        { duration: 780, easing: ease });
    }
  }, { threshold: .07 });
  all(".reveal").forEach(element => reveal.observe(element));
})();
