// Sharing on every page. The buttons are plain links and the phone's own share menu, so nothing is sent to
// Facebook, Instagram or anyone else until a visitor taps one. No outside scripts are loaded.
import "./config.js";
const BASE = "https://audit.getresolve.store", soc = window.RESOLVE_SOCIAL || {}, root = document.documentElement;
export const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const el = (t, c, x) => { const n = document.createElement(t); if (c) n.className = c; if (x != null) n.textContent = x; return n; };
export const calm = () => root.classList.contains("still") || matchMedia("(prefers-reduced-motion:reduce)").matches;
const svg = (d, fill) => { const NS = "http://www.w3.org/2000/svg", s = document.createElementNS(NS, "svg"), p = document.createElementNS(NS, "path"); s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("aria-hidden", "true"); p.setAttribute("d", d); p.setAttribute("fill", fill ? "currentColor" : "none"); if (!fill) for (const [k, v] of [["stroke", "currentColor"], ["stroke-width", 2], ["stroke-linecap", "round"], ["stroke-linejoin", "round"]]) p.setAttribute(k, v); s.append(p); return s; };
export const icon = svg;
const I = {
  send: ["M12 15V3m0 0L8 7m4-4 4 4M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"],
  facebook: ["M13.600 22v-8.200h2.900l.5-3.500h-3.400V8.100c0-1 .4-1.800 1.900-1.800H17V3.200C16.600 3.100 15.600 3 14.500 3 11.900 3 10.100 4.600 10.100 7.600v2.700H7v3.500h3.100V22z", 1],
  instagram: ["M8 3h8a5 5 0 0 1 5 5v8a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5V8a5 5 0 0 1 5-5zM12 8a4 4 0 1 0 .01 0zM17.200 6.800h.01"],
  x: ["M4 4l16 16M20 4 4 20"], text: ["M4 5h16v11H10l-5 4v-4H4z"], email: ["M3 6h18v12H3zM3 7l9 6 9-6"], copy: ["M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1"],
};
// Each shared link carries a tag, so a request that starts from a share says so in Netlify.
export const link = (path, from) => { const u = new URL(path, BASE); u.searchParams.set("utm_source", from); u.searchParams.set("utm_medium", "share"); return u.href; };
export const copyText = async (t) => { try { await navigator.clipboard.writeText(t); return true; } catch { prompt("Copy this link:", t); return false; } };

// ---------- the picture people can post ----------
// Drawn in the browser, 1080 by 1350, the tall size Instagram shows in a feed.
const INK = { g: ["#0e463c"], o: ["#0e463c"], b: ["#155447"], r: ["#1f6b5b"], f: ["#ffc83d"], glow: ["#ffc83d", .22], w: [0, 8], "w thin": [0, 4] };
export async function card({ big, line, foot = "audit.getresolve.store/play", trade = "general" }) {
  const { houseArt } = await import("./client-page.js"), W = 1080, H = 1350, c = Object.assign(document.createElement("canvas"), { width: W, height: H }), x = c.getContext("2d"), F = "Inter, system-ui, sans-serif";
  try { await Promise.race([document.fonts.load(`800 80px Inter`), new Promise((r) => setTimeout(r, 1500))]); } catch {}
  x.fillStyle = "#0b2e24"; x.fillRect(0, 0, W, H);
  const art = houseArt(trade).replace(/class="([^"]*)"/g, (m, k) => { const v = INK[k]; return !v ? "" : k[0] === "w" ? `fill="none" stroke="#ffc83d" stroke-width="${v[1]}" stroke-linecap="round" stroke-linejoin="round"` : `fill="${v[0]}"${v[1] ? ` opacity="${v[1]}"` : ""}`; }).replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="749" ');
  const im = new Image(); im.src = "data:image/svg+xml," + encodeURIComponent(art); await im.decode(); x.drawImage(im, 0, H - 749 - 96, W, 749);
  const wrap = (t, y, size, weight, color) => { x.font = `${weight} ${size}px ${F}`; x.fillStyle = color; let row = ""; for (const w of t.split(" ")) { if (row && x.measureText(row + " " + w).width > W - 144) { x.fillText(row, 72, y); y += size * 1.12; row = w; } else row = row ? row + " " + w : w; } x.fillText(row, 72, y); return y + size * 1.12; };
  x.fillStyle = "#3ed25f"; x.beginPath(); x.arc(94, 94, 22, 0, 7); x.fill(); x.fillStyle = "#0b2e24"; x.fill(new Path2D("M94 80c1.700 8.400 5.300 12.300 14 14-8.700 1.700-12.300 5.600-14 14-1.700-8.400-5.300-12.300-14-14 8.700-1.700 12.300-5.600 14-14z")); x.font = `700 34px ${F}`; x.fillStyle = "#fff"; x.fillText("Resolve", 134, 106);
  const long = big.length > 14; wrap(line, wrap(big, long ? 250 : 296, long ? 92 : 170, 800, "#fff") - (long ? -4 : 80), 46, 600, "#cfe3db");
  x.fillStyle = "#3ed25f"; x.fillRect(0, H - 96, W, 96); x.fillStyle = "#06210f"; x.font = `750 40px ${F}`; x.textAlign = "center"; x.fillText(foot, W / 2, H - 34);
  return new Promise((r) => c.toBlob(r, "image/png"));
}

// ---------- a row of share buttons ----------
let made = 0;
export function bar({ path = "/", title = "Resolve", text, pic, compact = false }) {
  const box = el("div", "sh"), row = el("div", "sh-row"), note = el("p", "sh-note"); note.setAttribute("role", "status"); row.setAttribute("role", "group"); row.setAttribute("aria-label", "Share");
  let timer; const say = (t) => { note.textContent = t; clearTimeout(timer); if (t) timer = setTimeout(() => (note.textContent = ""), 9000); };
  const put = (k, label, href, run) => { const b = el(href ? "a" : "button", "sh-b sh-" + k); b.append(svg(...I[k]), el("span", "", label)); if (href) { b.href = href; if (/^https/.test(href)) { b.target = "_blank"; b.rel = "noopener noreferrer"; } } else { b.type = "button"; b.addEventListener("click", run); } row.append(b); return b; };
  if (navigator.share) put("send", "Share", "", async () => { try { await navigator.share({ title, text, url: link(path, "phone") }); } catch {} });
  put("facebook", "Facebook", "https://www.facebook.com/sharer/sharer.php?u=" + encodeURIComponent(link(path, "facebook")));
  if (pic) {
    // Instagram takes pictures, not links. On a phone the picture goes to the share menu, where Instagram is listed. On a computer it's saved.
    let file; const ig = put("instagram", "Instagram", "", async () => {
      if (!file) { ig.disabled = true; say("Making your picture"); try { file = new File([await card(pic)], `resolve-${++made}.png`, { type: "image/png" }); } catch { say("That didn't work in this browser. Try the copy button instead."); } ig.disabled = false; if (!file) return; }
      if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); say(""); } catch (e) { say(e.name === "AbortError" ? "" : "Your picture is ready. Tap Instagram once more."); } return; }
      const a = el("a"), u = URL.createObjectURL(file); a.href = u; a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 5000);
      let ok = false; try { await navigator.clipboard.writeText(link(path, "instagram")); ok = true; } catch {} say(ok ? "Picture saved and link copied. Post the picture, then add the link to your bio or story." : "Picture saved. Post it on Instagram from your phone.");
    });
  }
  if (soc.shareOnX) put("x", "X", `https://x.com/intent/post?text=${encodeURIComponent(text)}&url=${encodeURIComponent(link(path, "x"))}`);
  if (!compact) { if (matchMedia("(pointer:coarse)").matches) put("text", "Text", `sms:?&body=${encodeURIComponent(text + " " + link(path, "text"))}`); put("email", "Email", `mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(text + "\n\n" + link(path, "email"))}`); }
  put("copy", "Copy link", "", async () => { if (await copyText(link(path, "copy"))) say("Link copied."); });
  box.append(row, note); return box;
}

// ---------- a burst of confetti ----------
export function cheer(at) {
  if (calm() || !at.animate) return; const r = at.getBoundingClientRect(), box = el("div", "fx-cheer"); box.setAttribute("aria-hidden", "true"); document.body.append(box);
  for (let i = 0; i < 44; i++) { const p = el("i", "fx-c" + (i % 4)); p.style.left = r.left + r.width / 2 + "px"; p.style.top = r.top + Math.min(r.height / 2, innerHeight / 2) + "px"; box.append(p); const a = Math.random() * 6.3, d = 90 + Math.random() * 260; p.animate([{ transform: "none", opacity: 1 }, { transform: `translate(${Math.cos(a) * d}px,${Math.sin(a) * d - 120}px) rotate(${Math.random() * 500}deg)`, opacity: 1, offset: .5 }, { transform: `translate(${Math.cos(a) * d * 1.2}px,${Math.sin(a) * d + 300}px) rotate(${Math.random() * 900}deg)`, opacity: 0 }], { duration: 1500 + Math.random() * 900, easing: "cubic-bezier(.2,.7,.4,1)", fill: "forwards" }); }
  setTimeout(() => box.remove(), 2600);
}

// ---------- put them on the page ----------
const THIS = { "/website-check/": ["Does your website open?", "This checks in seconds if your business website opens for customers. Free, no email needed:"], "/back-online/": ["See your new page", "Type your business name and watch a one-page website build itself. Free to try:"], "/play/": ["House Call", "Can you fix the whole house in 30 seconds?"] };
const [title, text] = THIS[location.pathname] || ["For contractors", "Know a contractor? This checks for free if their website opens for customers:"], here = THIS[location.pathname] ? location.pathname : "/website-check/";
const house = { big: "Does your website open?", line: "Check it free in seconds. No email needed.", foot: "audit.getresolve.store/website-check", trade: "electrical" };
$$("[data-share-bar]").forEach((n) => n.replaceChildren(bar({ path: n.dataset.path || here, title: n.dataset.title || title, text: n.dataset.text || text, pic: n.dataset.path === "/play/" ? { big: "Fix the house in 30 seconds.", line: "I dare you. It's free." } : house })));
const foot = $("footer"); if (foot && !$("[data-share-bar]")) { const d = el("div", "sh-foot"); d.append(el("b", "", "Know a contractor who could use this?"), bar({ path: here, title, text, pic: here === "/play/" ? { big: "Fix the house in 30 seconds.", line: "I dare you. It's free." } : house })); (foot.firstElementChild || foot).append(d); }
const pages = [["facebook", "Facebook", /^https:\/\/(www\.|m\.)?facebook\.com\/./], ["instagram", "Instagram", /^https:\/\/(www\.)?instagram\.com\/./], ["x", "X", /^https:\/\/(www\.)?(x|twitter)\.com\/./]].filter(([k, , ok]) => ok.test(soc[k] || ""));
if (foot && pages.length) { const p = el("p", "sh-follow"); p.append("Follow us"); pages.forEach(([k, n]) => { const a = el("a"); a.href = soc[k]; a.target = "_blank"; a.rel = "me noopener noreferrer"; a.setAttribute("aria-label", "Resolve on " + n); a.append(svg(...I[k])); p.append(a); }); (foot.firstElementChild || foot).append(p); }
// The game and the map load only when someone scrolls near them.
for (const [s, f] of [["[data-game]", "./game.js"], ["[data-map]", "./map.js"]]) $$(s).forEach((n) => new IntersectionObserver((e, o) => { if (e.some((x) => x.isIntersecting)) { o.disconnect(); import(f).then((m) => m.mount(n)).catch(() => {}); } }, { rootMargin: "700px 0px" }).observe(n));
