// Runs the moving parts. Everything is still readable and usable if this file never loads.
(() => {
  const root = document.documentElement, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const less = matchMedia("(prefers-reduced-motion:reduce)"), saved = (v) => { try { if (v === undefined) return sessionStorage.getItem("rv_still") === "1"; sessionStorage.setItem("rv_still", v ? "1" : "0"); } catch { return false; } };
  let still = less.matches || saved(); const jobs = []; // each job is told when motion starts or stops
  const tell = () => { root.classList.toggle("still", still); jobs.forEach((f) => f(!still)); };
  less.addEventListener("change", () => { still = less.matches || saved(); tell(); });

  // pause button, in the footer and under the home page phone
  const foot = $("footer"), slots = $$("[data-mo-slot]"); if (foot) slots.push((foot.firstElementChild || foot).appendChild(document.createElement("p")));
  const toggles = slots.map((s) => { const b = document.createElement("button"); b.type = "button"; b.className = "mo-toggle"; b.addEventListener("click", () => { still = !still; saved(still); tell(); }); s.append(b); return b; });
  jobs.push(() => toggles.forEach((b) => { b.textContent = still ? "Play motion" : "Pause motion"; b.hidden = less.matches; }));

  // a job that only runs while its element is on screen and the tab is open
  const live = (el, start, stop) => { let seen = false, on = false; const go = () => { const want = seen && !still && !document.hidden; if (want !== on) (on = want) ? start() : stop(); }; new IntersectionObserver((e) => { seen = e.at(-1).isIntersecting; go(); }, { threshold: .3 }).observe(el); document.addEventListener("visibilitychange", go); jobs.push(go); };

  // home page phone
  const ph = $("[data-mo-phone]");
  if (ph) {
    const scr = $$(".mo-s", ph), btn = $$(".mo-steps button", ph), cap = $(".mo-cap", ph), T = 4200; let at = 0, timer;
    const show = (n) => { scr.forEach((s, i) => { s.classList.toggle("mo-now", i === n); s.classList.toggle("mo-was", i < n); }); btn.forEach((b, i) => { b.setAttribute("aria-pressed", i === n); b.classList.toggle("mo-done", i < n); }); cap.textContent = btn[n].getAttribute("aria-label"); at = n; };
    const next = () => { clearTimeout(timer); timer = setTimeout(() => { show((at + 1) % scr.length); next(); }, T); };
    ph.style.setProperty("--mo-t", T + "ms"); let playing = false;
    live(ph, () => { playing = true; ph.classList.add("mo-play"); next(); }, () => { playing = false; ph.classList.remove("mo-play"); clearTimeout(timer); });
    btn.forEach((b, i) => b.addEventListener("click", () => { show(i); if (playing) next(); }));
  }

  // home page: the free check acted out
  const scan = $("[data-mo-scan]");
  if (scan) {
    const u = $(".mo-url", scan), text = u.textContent, li = $$("li", scan); let t = [];
    const done = () => { t.forEach(clearTimeout); t = []; u.textContent = text; li.forEach((x) => x.classList.remove("mo-wait")); };
    const play = () => { done(); li.forEach((x) => x.classList.add("mo-wait")); u.textContent = ""; [...text].forEach((c, i) => t.push(setTimeout(() => { u.textContent += c; }, 300 + i * 70))); const s = 700 + text.length * 70; li.forEach((x, i) => t.push(setTimeout(() => x.classList.remove("mo-wait"), s + i * 650))); t.push(setTimeout(play, s + li.length * 650 + 4000)); };
    live(scan, play, done);
  }

  // Website Back Online: the phone flips through what customers can see, until someone touches it or runs a check
  const demo = $("[data-demo]"), tabs = demo ? $$("[data-scene]", demo) : [];
  if (tabs.length) {
    let timer, mine = false; const stop = () => clearInterval(timer);
    const quit = (e) => { if (e.isTrusted) { mine = true; stop(); } };
    demo.addEventListener("click", quit); demo.addEventListener("focusin", quit); $$("[data-check] form").forEach((f) => { f.addEventListener("input", quit); f.addEventListener("submit", () => { mine = true; stop(); }); });
    live(demo, () => { if (!mine) timer = setInterval(() => { const i = tabs.findIndex((b) => b.getAttribute("aria-pressed") === "true"); tabs[(i + 1) % tabs.length].click(); }, 3200); }, stop);
  }

  // a word that takes turns: <span data-swap="plumber,roofer,painter">plumber</span>
  $$("[data-swap]").forEach((n) => { const w = n.dataset.swap.split(","); let i = 0, timer; live(n, () => { timer = setInterval(() => { i = (i + 1) % w.length; n.textContent = w[i]; n.classList.remove("swap-in"); void n.offsetWidth; n.classList.add("swap-in"); }, 2200); }, () => clearInterval(timer)); });

  // sections glide in the first time they're reached
  const items = $$("main section h2, main section article, main section details, .steps li, .tile, .look>div, .sheet, .side>div, #sample .grid>div>div").filter((e) => !e.closest("form,[data-build],.out,[data-mo-phone],[data-game],[data-map]") && !e.parentElement.closest("article") && e.getBoundingClientRect().top > innerHeight);
  const seen = new IntersectionObserver((es) => { let n = 0; es.forEach((e) => { if (!e.isIntersecting) return; const x = e.target; seen.unobserve(x); x.style.setProperty("--mo-d", Math.min(n++, 5) * .08 + "s"); x.classList.add("mo-on"); if (/^\d\/10$/.test(x.dataset.n || "")) count(x); setTimeout(() => x.classList.remove("mo-in", "mo-on"), 1500); }); }, { rootMargin: "100000px 0px -8% 0px" });
  const count = (x) => { const el = $(".tabular-nums", x), to = parseInt(x.dataset.n), t0 = performance.now(); const f = (t) => { const p = Math.min((t - t0) / 1100, 1); el.textContent = Math.round(to * (1 - (1 - p) ** 3)) + "/10"; if (p < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); };
  if (!still) items.forEach((x) => { const n = x.closest("#sample") && $(".tabular-nums", x); if (n) x.dataset.n = n.textContent.trim(); x.classList.add("mo-in"); seen.observe(x); });

  // the main buy button leans toward the mouse
  if (matchMedia("(hover:hover) and (pointer:fine)").matches) $$('main a.rounded-full[href*="buy.stripe.com"], main .btn[data-pay]').forEach((b) => { b.addEventListener("pointermove", (e) => { if (still) return; const r = b.getBoundingClientRect(); b.style.translate = `${(e.clientX - r.left - r.width / 2) * .12}px ${(e.clientY - r.top - r.height / 2) * .25 - 2}px`; }); b.addEventListener("pointerleave", () => { b.style.translate = ""; }); });
  tell();
})();
