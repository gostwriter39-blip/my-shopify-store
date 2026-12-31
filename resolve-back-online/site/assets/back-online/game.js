// House Call: fix the house before the customer calls someone else. Thirty seconds, or no clock at all.
import { houseArt } from "./client-page.js";
import { el, icon, bar, cheer, calm } from "./share.js";
const T = 30000, SPOTS = { roof: [170, 126], chimney: [412, 112], attic: [294, 150], bath: [166, 242], bed: [302, 234], win: [440, 240], sink: [196, 342], floor: [342, 340], tank: [446, 350], ac: [548, 352], yard: [46, 352], walk: [272, 408] };
const PIC = {
  drop: ["M12 3c4 5 6.500 8 6.500 11.500a6.500 6.500 0 0 1-13 0C5.500 11 8 8 12 3z", 1], bolt: ["M13 2 5 14h6l-1 8 9-12h-6z", 1], flame: ["M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-4 2-7 2 1 3 2 3 4 1-2 2-5 1-9z", 1], cold: ["M12 3v18M4.200 7.500l15.600 9M19.800 7.500l-15.600 9"], leaf: ["M5 19C4 9 10 4 20 4c0 10-5 16-15 15zM5 19l8-8"],
  roller: ["M4 4h13v5H4zM17 6.500h3v5h-9V15M9.500 15h3v6h-3z"], pane: ["M5 4h14v16H5zM12 4v16M5 12h14"], roof: ["M3 13l9-8 9 8M6 11v9h12v-9"], plank: ["M3 6h18M3 12h18M3 18h18M9 6v6M15 12v6"], crack: ["M13 2l-4 7 5 3-4 5 3 5"], fence: ["M4 21V7l2-2 2 2v14M16 21V7l2-2 2 2v14M2 11h20M2 17h20"], paw: ["M12 11.500c-3 0-5.500 3-5.500 5.200S8.500 21 12 19.500s5.500-.5 5.500-2.800-2.500-5.200-5.500-5.200zM4.500 9.500a1.900 2.200 0 1 0 .1 0zM9 4a1.900 2.300 0 1 0 .1 0zM15 4a1.900 2.300 0 1 0 .1 0zM19.500 9.500a1.900 2.200 0 1 0 .1 0z", 1],
  phone: ["M6.600 10.800a15 15 0 0 0 6.600 6.600l2.200-2.200a1 1 0 0 1 1-.25 11.400 11.400 0 0 0 3.600.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.500a1 1 0 0 1 1 1c0 1.250.2 2.450.57 3.600a1 1 0 0 1-.25 1z", 1],
};
const JOBS = [["roof", "roof", "Missing shingles"], ["chimney", "roof", "Chimney leak"], ["attic", "paw", "Raccoon in the attic"], ["bath", "drop", "Overflowing tub"], ["bed", "bolt", "Lights out"], ["bed", "roller", "Peeling paint"], ["win", "pane", "Cracked window"], ["sink", "drop", "Clogged sink"], ["sink", "bolt", "Dead outlet"], ["floor", "plank", "Loose floorboard"], ["floor", "roller", "Hole in the wall"], ["tank", "flame", "No hot water"], ["ac", "cold", "AC quit"], ["yard", "leaf", "Jungle for a lawn"], ["yard", "fence", "Fence blew down"], ["walk", "crack", "Cracked walkway"]];
const JUNK = ["Spam call", "Lead sold to 5 others", "Wrong number"];
const RANK = [[32, "Whole-house legend"], [25, "Master of the trade"], [17, "Journeyman"], [9, "Apprentice"], [0, "First day on the job"]];
const best = (v) => { try { if (v === undefined) return +localStorage.getItem("rv_best") || 0; localStorage.setItem("rv_best", v); } catch { return 0; } };
const num = (n) => n.toLocaleString("en-US"), pick = (a) => a[Math.floor(Math.random() * a.length)];

export function mount(root) {
  const beat = /^\d{3,5}$/.test(new URLSearchParams(location.search).get("beat") || "") ? +new URLSearchParams(location.search).get("beat") : 0;
  root.replaceChildren(); root.classList.add("hc-on");
  const hud = el("div", "hc-hud"), stage = el("div", "hc-stage"), art = el("div", "hc-art"), jobs = el("div", "hc-jobs"), toast = el("p", "hc-toast"), panel = el("div", "hc-panel");
  const stat = (l) => { const d = el("div"), b = el("b", "", "0"); d.append(el("span", "", l), b); hud.append(d); return b; }, clock = stat("Time"), pts = stat("Score"), run = stat("In a row"), snd = el("button", "hc-snd", "Sound off");
  snd.type = "button"; hud.append(snd); hud.setAttribute("aria-label", "Score board"); toast.setAttribute("aria-hidden", "true");
  art.innerHTML = houseArt("") + '<svg class="hc-glow" viewBox="0 24 600 416" aria-hidden="true"><path d="M190 186 300 114l110 72zM124 200h120v84H124zM256 200h220v84H256zM124 298h170v94H124zM306 298h170v94H306z"/></svg>';
  stage.innerHTML = '<div class="hc-sky" aria-hidden="true"></div><svg class="hc-van" viewBox="0 0 90 84" aria-hidden="true"><path fill="#fff" d="M2 66V14a8 8 0 0 1 8-8h50v60zM63 20h14l11 20v26H63z"/><path fill="#0b2e24" d="M68 26h7l7 14H68z"/><circle cx="22" cy="68" r="11" fill="#050807"/><circle cx="70" cy="68" r="11" fill="#050807"/><path fill="#3ed25f" d="M31 20c1.200 9 5 12.800 14 14-9 1.200-12.800 5-14 14-1.200-9-5-12.800-14-14 9-1.200 12.800-5 14-14z"/></svg>'; art.append(jobs); stage.append(art, toast, panel); root.append(hud, stage);

  // sound is off until someone turns it on
  let ctx = null; snd.setAttribute("aria-pressed", "false"); snd.addEventListener("click", () => { const on = snd.getAttribute("aria-pressed") !== "true"; snd.setAttribute("aria-pressed", on); snd.textContent = on ? "Sound on" : "Sound off"; if (on) { try { ctx ||= new AudioContext(); ctx.resume(); beep(660, .08); } catch { ctx = null; } } });
  const beep = (f, d = .07, type = "triangle") => { if (!ctx || snd.getAttribute("aria-pressed") !== "true") return; const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime; o.type = type; o.frequency.value = f; g.gain.setValueAtTime(.14, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + d); };

  let mode = "idle", t = 0, next = 0, last = 0, live = [], score = 0, fixed = 0, lost = 0, streak = 0, top = 0, sent = 0, seen = false, frame = 0;
  const place = (n, [x, y]) => { n.style.setProperty("--x", x / 6 + "%"); n.style.setProperty("--y", (y - 24) / 4.16 + "%"); return n; };
  const float = (at, text, bad) => { const f = place(el("span", "hc-float" + (bad ? " bad" : ""), text), at); f.setAttribute("aria-hidden", "true"); jobs.append(f); setTimeout(() => f.remove(), 900); };
  const say = (x, bad) => { toast.textContent = x; toast.classList.toggle("bad", !!bad); toast.classList.remove("in"); void toast.offsetWidth; toast.classList.add("in"); };
  const show = () => { pts.textContent = num(score); run.textContent = streak; clock.textContent = mode === "slow" ? "No rush" : Math.max(0, Math.ceil((T - t) / 1000)) + "s"; hud.classList.toggle("hot", mode === "play" && T - t < 6000); art.style.setProperty("--lit", Math.min(fixed / 26, 1)); };
  const drop = (j, cls) => { live = live.filter((x) => x !== j); const had = document.activeElement === j.n; j.n.classList.add(cls); j.n.disabled = true; setTimeout(() => j.n.remove(), 420); if (had) (live.find((x) => !x.junk)?.n || stage).focus({ preventScroll: true }); };

  function spawn() {
    const used = live.map((j) => j.spot), junk = mode === "play" && t > 4000 && !live.some((j) => j.junk) && Math.random() < .26, open = JOBS.filter((j) => !used.includes(j[0])); if (!open.length) return;
    const [spot, pic, name] = pick(open), label = junk ? pick(JUNK) : name, demo = mode === "idle", n = place(el(demo ? "span" : "button", "hc-job" + (junk ? " junk" : "")), SPOTS[spot]), j = { n, spot, junk, name: label, at: SPOTS[spot], life: junk ? 1900 : mode === "slow" || demo ? Infinity : 2500 - t / T * 1050 };
    j.left = j.life; n.append(icon(...PIC[junk ? "phone" : pic])); if (junk) n.append(el("small", "", label)); if (demo) n.setAttribute("aria-hidden", "true"); else { n.type = "button"; n.setAttribute("aria-label", junk ? label + ". Don't answer." : "Fix: " + name); n.addEventListener("pointerdown", (e) => { e.preventDefault(); hit(j); }); n.addEventListener("click", () => hit(j)); }
    live.push(j); jobs.append(n); sent++; return j;
  }
  function hit(j) {
    if (!live.includes(j)) return;
    if (j.junk) { score = Math.max(0, score - 150); streak = 0; float(j.at, "−150", true); say(j.name + "! Let those ring.", true); beep(140, .2, "sawtooth"); navigator.vibrate?.([30, 40, 30]); if (!calm()) stage.animate?.([{ translate: "0" }, { translate: "-7px" }, { translate: "6px" }, { translate: "-3px" }, { translate: "0" }], 260); drop(j, "gone"); return show(); }
    fixed++; streak++; top = Math.max(top, streak); const p = 100 + Math.min(streak - 1, 10) * 10; score += p; float(j.at, "+" + p); beep(440 + Math.min(streak, 12) * 45); navigator.vibrate?.(8); drop(j, "done");
    if (streak % 10 === 0) say(streak + " in a row!"); show(); if (mode === "slow" && fixed >= 20) finish();
  }
  function tick(now) {
    const dt = Math.min(now - last, 100); last = now; frame = requestAnimationFrame(tick); t += dt; next -= dt;
    if (mode === "play") {
      if (t >= T) return finish();
      for (const j of [...live]) { j.left -= dt; j.n.style.setProperty("--p", Math.max(j.left / j.life, 0)); if (j.left <= 0) { if (!j.junk) { lost++; streak = 0; float(j.at, "Called someone else", true); beep(200, .12); } drop(j, "gone"); } }
      if (next <= 0 && live.length < 6) { spawn(); next = 860 - t / T * 420; } show();
    } else if (next <= 0 && live.length < 3) { spawn(); next = 350; }
  }
  const halt = () => { cancelAnimationFrame(frame); live.forEach((j) => j.n.remove()); live = []; };
  function start(m) {
    halt(); clearInterval(demo); mode = m; t = next = score = fixed = lost = streak = top = sent = 0; panel.hidden = true; root.classList.remove("hc-over"); root.classList.add("hc-live"); root.classList.remove("hc-go"); void root.offsetWidth; root.classList.add("hc-go"); stage.tabIndex = -1; stage.focus({ preventScroll: true }); root.scrollIntoView({ block: "nearest" }); show(); say(m === "slow" ? "Fix 20 jobs. Take your time." : "Go!"); beep(520, .1); last = performance.now(); frame = requestAnimationFrame(tick);
  }
  const button = (text, cls, f) => { const b = el(typeof f === "string" ? "a" : "button", "hc-btn " + cls, text); if (typeof f === "string") b.href = f; else { b.type = "button"; b.addEventListener("click", f); } return b; };
  function finish() {
    const slow = mode === "slow"; halt(); mode = "over"; root.classList.remove("hc-live"); root.classList.add("hc-over"); const old = best(), record = !slow && score > old && score > 0; if (record) best(score);
    const rank = RANK.find(([n]) => fixed >= n)[1], h = el("h3", "", slow ? "House fixed." : record && old ? "New personal best!" : rank), big = el("p", "hc-score", slow ? "20 jobs" : num(score)); h.tabIndex = -1;
    const text = slow ? "Every job done, no rush." : `You fixed ${fixed} ${fixed === 1 ? "job" : "jobs"}, ${top} in a row at your best. ${lost ? `${lost} ${lost === 1 ? "customer" : "customers"} called someone else.` : "Nobody had to call someone else."}`;
    const acts = el("div", "hc-acts"); acts.append(button("Play again", "", () => start(slow ? "slow" : "play")), button("One job left: does your website open?", "ghost", "/website-check/"));
    panel.replaceChildren(h, big, el("p", "", text)); if (beat && !slow) panel.append(el("p", "hc-dare", score > beat ? `You beat the ${num(beat)} your friend sent you.` : `Your friend's ${num(beat)} still stands.`)); panel.append(acts);
    panel.append(el("b", "hc-sub", "Dare a friend to beat you"), bar({ path: slow || !score ? "/play/" : "/play/?beat=" + score, title: "House Call", text: slow ? "Can you fix the whole house in 30 seconds?" : `I fixed ${fixed} house problems in 30 seconds and scored ${num(score)}. Beat me:`, pic: slow ? { big: "Fix the house in 30 seconds.", line: "I dare you. It's free." } : { big: num(score), line: `I fixed ${fixed} house problems in 30 seconds. ${rank}. Beat me.` }, compact: true }));
    panel.hidden = false; clock.textContent = slow ? "Done" : "0s"; h.focus({ preventScroll: true }); if (slow || record || score > 2500) cheer(stage); beep(660, .12); setTimeout(() => beep(880, .2), 130);
  }

  // before the first game the house plays by itself
  let demo; const idle = () => { const on = mode === "idle" && seen && !calm() && !document.hidden; clearInterval(demo); if (!on) return; demo = setInterval(() => { if (mode !== "idle") return clearInterval(demo); if (calm() || document.hidden) return; if (live.length > 2) { const j = live[0]; float(j.at, "Fixed"); fixed = (fixed + 1) % 27; art.style.setProperty("--lit", fixed / 26); drop(j, "done"); } else spawn(); }, 620); };
  new IntersectionObserver((e) => { seen = e.at(-1).isIntersecting; idle(); }, { threshold: .25 }).observe(stage); document.addEventListener("visibilitychange", idle);
  const h = el("h3", "", beat ? `Someone scored ${num(beat)}. Beat it.` : "House Call"), acts = el("div", "hc-acts"); acts.append(button("Start the clock", "", () => start("play")), button("Play without the clock", "ghost", () => start("slow")));
  panel.append(h, el("p", "", "Yellow is a job, so tap it. Red is spam, so let it ring."), acts); if (best()) panel.append(el("p", "hc-best", "Your best: " + num(best()))); show(); clock.textContent = "30s";
}
