import { renderClientPage, cleanFacts, phoneParts, toHash, fromHash, TRADES, tradeName } from "./client-page.js";
import { qrSvg } from "./qr.js"; import { bar, cheer } from "./share.js";
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const cfg = window.RESOLVE_BACK_ONLINE || {}, stripe = (u) => /^https:\/\/buy\.stripe\.com\/[A-Za-z0-9_]+$/.test(u || "") ? u : "";
const store = { get(k) { try { return sessionStorage.getItem("bo_" + k) || ""; } catch { return ""; } }, set(k, v) { try { sessionStorage.setItem("bo_" + k, v); } catch {} } };
const el = (t, c, x) => { const n = document.createElement(t); if (c) n.className = c; if (x != null) n.textContent = x; return n; };

// ---------- where a visitor came from ----------
// Same record, rules and field formats as assets/site.v6.js on the audit pages, so one visit keeps one source across the whole site.
const tidy = (v, dot) => String(v ?? "").toLowerCase().replace(dot ? /[^a-z0-9_.-]+/g : /[^a-z0-9_-]+/g, "-").replace(/-{2,}/g, "-").replace(/^-+|-+$/g, "").slice(0, 40);
const src = (() => {
  const q = new URLSearchParams(location.search), utm = ["source", "medium", "campaign", "term", "content"].map((k) => [k, tidy(q.get("utm_" + k), true)]).filter(([, v]) => v).map((x) => x.join("=")).join(";");
  let ref = "direct", old = null; try { const h = new URL(document.referrer).hostname.replace(/^www\./, ""); if (h && h !== location.hostname.replace(/^www\./, "")) ref = h.slice(0, 60); } catch {}
  const now = { lp: location.pathname.toLowerCase().replace(/index\.html$/, "").slice(0, 80) || "/", ref, c: tidy(q.get("c")) || tidy(q.get("utm_campaign")), u: utm };
  try { old = JSON.parse(sessionStorage.getItem("rv_src") || "null"); } catch {}
  if (old?.lp && !((now.c || now.u) && !(old.c || old.u))) return old;
  try { sessionStorage.setItem("rv_src", JSON.stringify(now)); } catch {} return now;
})();

// ---------- pay buttons ----------
// The reference names the page and campaign only. What someone typed in the builder never goes to Stripe.
function wirePay() {
  const ref = `bo-${tidy(src.lp) || "home"}_ref-${tidy(src.ref)}${src.c ? "_c-" + tidy(src.c) : ""}`.slice(0, 180), add = (u) => `${u}?client_reference_id=${encodeURIComponent(ref)}`;
  if (stripe(cfg.payLink)) { $$("[data-pay]").forEach((a) => { a.href = add(cfg.payLink); }); $$("[data-nopay]").forEach((n) => n.remove()); }
  if (stripe(cfg.careLink)) $$("[data-care]").forEach((a) => { a.href = add(cfg.careLink); });
}
wirePay();

// ---------- phone previews ----------
// The first paint loads the page. After that only the contents change, so typing never flickers.
function paint(frame, facts) {
  const html = renderClientPage(facts); if (frame.ready) return swapIn(frame, html);
  const first = !frame.want; frame.want = html; if (!first) return;
  frame.onload = () => { frame.ready = true; frame.contentDocument.addEventListener("click", (e) => { if (e.target.closest("a")) e.preventDefault(); }); if (frame.want !== html) swapIn(frame, frame.want); }; frame.srcdoc = html;
}
function swapIn(frame, html) { const next = new DOMParser().parseFromString(html, "text/html"), d = frame.contentDocument; d.documentElement.className = next.documentElement.className; d.body.replaceChildren(...next.body.childNodes); }

// ---------- what a customer sees after the tap ----------
const ICON = { page: "M10 4h20l8 8v32H10zM30 4v8h8M18 25h.1M30 25h.1M18 36c3-4 9-4 12 0", alert: "M24 6 4 42h40zM24 18v12M24 36h.1", check: "M24 4a20 20 0 1 0 .1 0M15 24l7 7 12-14", ask: "M24 4a20 20 0 1 0 .1 0M18 19c0-8 12-8 12 0 0 5-6 5-6 10M24 35h.1", arrow: "M6 24h34M28 12l12 12-12 12" };
const icon = (k) => { const NS = "http://www.w3.org/2000/svg", s = document.createElementNS(NS, "svg"), p = document.createElementNS(NS, "path"); s.setAttribute("viewBox", "0 0 48 48"); s.setAttribute("aria-hidden", "true"); for (const [a, v] of Object.entries({ d: ICON[k], fill: "none", stroke: "currentColor", "stroke-width": 3, "stroke-linecap": "round", "stroke-linejoin": "round" })) p.setAttribute(a, v); s.append(p); return s; };
const DRAWN = "Drawing of a typical screen. Browsers differ.";
const SCENE = {
  dead: (h) => [icon("page"), el("b", "", "This site can't be reached"), el("p", "", `${h} didn't respond.`), el("i", "", "Try again")],
  insecure: (h) => [icon("alert"), el("b", "", "Your connection is not private"), el("p", "", `Someone might be trying to steal your information from ${h}.`), el("i", "", "Go back")],
  parked: (h) => [el("b", "", `${h} is for sale`), el("p", "", "The domain owner is taking offers."), el("i", "", "Buy this domain"), el("i", "", "Contractors near me"), el("i", "", "Free repair quotes")],
  placeholder: () => [icon("page"), el("b", "", "Website unavailable"), el("p", "", "Please contact the hosting provider.")],
  not_mobile: () => [el("b", "", "Welcome to our web site!!"), el("p", "", "We are a full service company. Please look around our site to learn about what we do. For service call our office during normal hours. ".repeat(16))],
  moved: (h, r) => [icon("arrow"), el("b", "", "You're somewhere else now"), el("p", "", `${h} sent you to ${r?.landed || "another website"}.`)],
  social: () => [el("b", "", "Log in to see more"), el("p", "", "Some social pages ask visitors to sign in first."), el("i", "", "Log in")],
  unsure: (h) => [icon("ask"), el("b", "", "We couldn't see this one"), el("p", "", `Open ${h} on your phone with Wi-Fi off to be sure.`)],
  ok: (h) => [icon("check"), el("b", "", "It opens"), el("p", "", `Customers who tap ${h} get your website.`)],
}; SCENE.half = SCENE.dead;
const demo = $("[data-demo]"); let showScene = () => {};
if (demo) {
  const SAMPLE = "plumbing.example", view = $("[data-view]", demo), host = $("[data-host]", demo), cap = $("[data-cap]", demo); let mine = SAMPLE, timer;
  paint($("iframe", demo), { name: "Example Plumbing Co.", trade: "plumbing", city: "Birmingham", state: "AL" });
  showScene = (k, r) => {
    clearTimeout(timer); if (r) mine = r.host; const isNew = k === "new"; host.textContent = isNew ? SAMPLE : mine; view.hidden = isNew; if (!isNew) { view.className = "view v-" + k; view.replaceChildren(...SCENE[k](mine, r)); }
    cap.textContent = isNew ? "Fictional sample" : r ? (k === "ok" ? "Based on the check we just ran." : "Based on the check we just ran. " + DRAWN) : DRAWN;
    $$("[data-scene]", demo).forEach((b) => b.setAttribute("aria-pressed", b.dataset.scene === (k === "half" ? "dead" : k)));
  };
  $$("[data-scene]", demo).forEach((b) => b.addEventListener("click", () => showScene(b.dataset.scene)));
  showScene("dead"); timer = setTimeout(() => showScene("new"), 2800);
}

const sendable = (b, url, name) => { if (navigator.share) b.textContent = "Send it to someone"; b.addEventListener("click", async () => { const u = url(), was = b.textContent; if (navigator.share) { try { await navigator.share({ title: name() || "Page preview", text: "Take a look at this page idea:", url: u }); } catch {} return; } try { await navigator.clipboard.writeText(u); b.textContent = "Link copied"; } catch { prompt("Copy this link:", u); } setTimeout(() => (b.textContent = was), 2000); }); };

const build = $("[data-build]");
if (build) {
  const frame = $("#live iframe"), box = $("[data-services]"), own = $("#own"), note = $("#phone-note"), F = build.elements; let extra = [], t;
  const chips = (on) => { const std = TRADES[F.trade.value].services; box.replaceChildren(...[...std, ...extra.filter((x) => !std.includes(x))].map((s) => { const l = el("label", "chip"), i = el("input"); i.type = "checkbox"; i.name = "services"; i.value = s; i.checked = on ? on.includes(s) : true; l.append(i, el("span", "", s)); return l; })); };
  const picked = () => $$("input:checked", box).map((i) => i.value);
  const read = () => { const f = Object.fromEntries(new FormData(build)); return cleanFacts({ ...f, services: picked(), area: f.area.split(","), hours: f.hours.split("\n") }); };
  try { const s = JSON.parse(store.get("facts") || "{}"); for (const k of ["name", "trade", "what", "license", "city", "state", "phone", "theme"]) if (s[k]) F[k].value = s[k]; if (s.area?.length) F.area.value = s.area.join(", "); if (s.hours?.length) F.hours.value = s.hours.join("\n"); if (s.area?.length || s.hours?.length || s.license) $(".more").open = true; extra = (s.services || []).filter((x) => !TRADES[F.trade.value].services.includes(x)); chips(s.services?.length ? s.services : null); } catch { chips(); }
  const go = () => {
    $("[data-what]", build).hidden = F.trade.value !== "other";
    const f = read(), path = "/your-page/" + toHash(f); paint(frame, f); store.set("facts", JSON.stringify(f)); $("[data-share]").href = path; $("#live [data-host]").textContent = store.get("host") || "yourcompany.com"; fillForms();
    const q = $("[data-qr]"), svg = f.name ? qrSvg(location.origin + path) : null; q.hidden = !svg; if (svg) $("[data-code]", q).replaceChildren(svg);
  };
  const add = () => { const s = own.value.trim().slice(0, 40), on = picked(); if (!s) return; if (on.length >= 8 && !on.includes(s)) { own.value = ""; own.placeholder = "Eight is the most. Untick one first."; return; } if (!extra.includes(s)) extra.push(s); own.value = ""; own.placeholder = "Add another service"; chips([...on, s]); go(); };
  $("[data-add]").addEventListener("click", add); own.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); add(); } });
  F.trade.addEventListener("change", () => { extra = []; chips(); });
  build.addEventListener("input", (e) => { if (e.target === F.phone) note.textContent = ""; clearTimeout(t); t = setTimeout(go, 120); }); build.addEventListener("submit", (e) => { e.preventDefault(); go(); });
  F.phone.addEventListener("blur", () => { const p = phoneParts(F.phone.value), bad = F.phone.value.trim() && !p; note.textContent = bad ? "That isn't a 10-digit US phone number yet." : ""; F.phone.setAttribute("aria-invalid", bad ? "true" : "false"); if (p && F.phone.value !== p.text) { F.phone.value = p.text; go(); } });
  $$("[data-trade]").forEach((a) => a.addEventListener("click", () => { F.trade.value = a.dataset.trade; F.theme.value = a.dataset.theme; extra = []; chips(); go(); }));
  sendable($("[data-send]", build), () => location.origin + $("[data-share]").getAttribute("href"), () => F.name.value.trim());
  addEventListener("bo:host", go); go();
}

const pv = $("[data-preview]");
if (pv) {
  const f = fromHash(location.hash), frame = $("iframe", pv), size = $("[data-size]", pv), copy = $("[data-copy]", pv);
  paint(frame, f); if (f.name) { document.title = `Preview for ${f.name} | Resolve`; store.set("facts", JSON.stringify(f)); }
  size.addEventListener("click", () => { const w = pv.classList.toggle("wide"); size.setAttribute("aria-pressed", w); size.textContent = w ? "Phone view" : "Computer view"; });
  sendable(copy, () => location.href, () => f.name);
  addEventListener("hashchange", () => location.reload());
}

// ---------- forms ----------
function fillForms() {
  $$("form[data-track]").forEach((form) => {
    const set = (n, v) => { const i = form.elements[n]; if (i && v) i.value = v; };
    set("form_page", location.pathname); set("landing_page", src.lp); set("came_from", src.ref); set("utm", src.u); set("campaign_tag", src.c);
    set("page_details", store.get("facts")); set("check_result", store.get("check")); for (const n of ["website", "domain"]) { const i = form.elements[n]; if (i && !i.dataset.touched) set(n, store.get("host")); }
    try { const s = JSON.parse(store.get("facts") || "{}"); for (const [n, v] of [["business", form.getAttribute("name") === "back-online-request" ? [s.name, s.city, s.state].filter(Boolean).join(", ") : s.name], ["phone", s.phone], ["state", s.state], ["trade", s.name && tradeName(s)], ["license", s.license], ["services", s.name && s.services?.join("\n")], ["area", s.area?.join(", ")], ["hours", s.hours?.join("\n")]]) { const i = form.elements[n]; if (i && v && !i.dataset.touched) i.value = i.options ? [...i.options].find((o) => [o.value, o.text].some((x) => x.toLowerCase() === v.toLowerCase()))?.value || "" : v; } } catch {}
  });
}
$$("form[data-track]").forEach((f) => f.addEventListener("input", (e) => { e.target.dataset.touched = 1; })); fillForms();

// ---------- website check ----------
const V = {
  ok: ["good", "Your website opens.", "It passed the basics. You don't need a new website from us."],
  not_mobile: ["warn", "It opens, but it isn't built for phones.", "Customers on a phone will have to pinch and zoom to find your number."],
  insecure: ["bad", "Browsers warn people about your website.", "Many visitors will turn back when they see it. This can often be fixed without a new website, so ask your hosting company first."],
  half: ["bad", "Only half of your address works.", null],
  parked: ["bad", "Your address doesn't show your business.", "Customers land on a for-sale or parking page. Check right away that you still own the domain."],
  placeholder: ["bad", "Your website shows a placeholder.", "Customers tap through and find nothing about your business."],
  moved: ["warn", "Your address sends people somewhere else.", null],
  social: ["warn", "This leads to a social page, not your own website.", "That can work fine. The catch is that you don't control how it looks or whether visitors have to log in."],
  dead: ["bad", "Your website didn't open.", "A customer who taps it would probably see an error page."],
  unsure: ["warn", "We couldn't tell for sure.", "Your website may be fine. It may be blocking automated checks like ours."],
};
const MARK = { pass: "Yes", fail: "No", warn: "Look", unsure: "Unsure", skip: "Not tested" };
// What the owner can try before paying anyone, us included.
const RENEW = ["Search your email for \"domain renewal\" to find the company you bought it from.", "Log in there. If the domain expired, renew it soon, before someone else can buy it.", "Wait a few hours and check again. Your old website may come back."];
const TRY = {
  insecure: ["Log in to your hosting company, or call their support.", "Ask them to turn on or renew the SSL certificate. Many plans include one free.", "Check again here afterward."],
  half: ["Log in to the company where you bought the domain.", "Ask support to make your address work with and without www.", "Check again here afterward."],
  parked: RENEW, NO_DNS: RENEW,
  placeholder: ["Log in to your hosting company and look for an unpaid bill or a paused account.", "If the account is fine, ask support to show your website again."],
  dead: ["Log in to your hosting company and look for an unpaid bill or a paused account.", "Ask support if the server is up and if they have a backup of your website."],
  not_mobile: ["Ask whoever built it if they can make it fit phones, and what that costs.", "Compare that price with a new page."],
};
const letter = (r, head) => `Hi,\n\nPlease look at our website, ${r.host}. A check on ${new Date(r.checkedAt).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })} found this: ${head}\n\n${r.steps.filter((s) => !["pass", "skip"].includes(s.state)).map((s) => `- ${s.label}: ${s.detail}`).join("\n")}\n\nCan you fix it, and tell me what it costs before you start?\n\nThanks`;
function report(box, r) {
  const [tone, head, body] = V[r.status] || V.unsure; box.replaceChildren(); box.hidden = false; box.className = "out " + tone;
  box.append(el("h2", "", head), el("p", "host", r.host));
  const text = r.status === "half" ? `${r.works} opens, but ${r.host} doesn't. That's usually a small settings fix at your domain company, not a new website.` : r.status === "moved" ? `It opens ${r.landed}. If that's your new website, you're fine. If you don't recognize it, someone else may own your old address.` : body;
  box.append(el("p", "", text));
  const ul = el("ul", "res"); for (const s of r.steps) { const li = el("li", s.state); li.append(el("span", "mk", MARK[s.state] || "")); const d = el("div"); d.append(el("b", "", s.label), el("span", "", s.detail)); li.append(d); ul.append(li); } box.append(ul);
  const todo = TRY[r.why] || TRY[r.status]; if (todo) { const ol = el("ol", "do"); todo.forEach((x) => ol.append(el("li", "", x))); box.append(el("h3", "", "Try this first"), ol); }
  if (r.status !== "ok") box.append(el("p", "hint", "Before you act on this, open the address on your own phone with Wi-Fi off."));
  const acts = el("div", "acts"), link = (t, h, c) => { const a = el("a", "btn " + c, t); a.href = h; acts.append(a); };
  if (["dead", "parked", "placeholder", "not_mobile", "social"].includes(r.status)) link("See a new page for my business", "/back-online/#build", ""); else if (r.status === "ok") link("Check my Google listing next, free", "/free-listing-check/", "ghost"); else link("Ask us about it", "/back-online/#request", "ghost");
  if (todo) { const b = el("button", "btn ghost", "Copy a note for my web person"); b.type = "button"; b.addEventListener("click", async () => { const s = letter(r, head); try { await navigator.clipboard.writeText(s); b.textContent = "Copied. Paste it in an email"; } catch { const a = el("textarea"); a.value = s; a.rows = 9; a.readOnly = true; b.replaceWith(a); a.select(); } }); acts.append(b); }
  box.append(acts);
  const sh = el("div", "pass-on"); sh.append(el("h3", "", r.status === "ok" ? "Yours works. Does your buddy's?" : "Know someone else whose site might be down?"), bar({ path: "/website-check/", title: "Does your website open?", text: r.status === "ok" ? "My website passed this check. Does yours? It's free:" : "I just checked my website with this. Yours might be down and nobody told you. It's free:", pic: { big: r.status === "ok" ? "My website opens. Does yours?" : "Does your website open?", line: "Check it free in seconds. No email needed.", foot: "audit.getresolve.store/website-check", trade: "electrical" }, compact: true })); box.append(sh); if (r.status === "ok") cheer(box);
  store.set("check", `${r.host}: ${r.status} at ${r.checkedAt}`); store.set("host", r.status === "social" ? "" : r.host); fillForms(); showScene(r.status in SCENE ? r.status : "unsure", r); dispatchEvent(new Event("bo:host")); box.focus({ preventScroll: true }); box.scrollIntoView({ block: "nearest" });
}
$$("[data-check]").forEach((w) => {
  const form = $("form", w), box = $(".out", w), btn = $("button", form), input = form.elements.url; let busy = false;
  const say = (m) => { box.hidden = false; box.className = "out note"; box.replaceChildren(el("p", "", m)); };
  form.addEventListener("submit", async (e) => {
    e.preventDefault(); if (busy) return; const url = input.value.trim(); if (!url) { say("Type your website address first."); input.focus(); return; }
    busy = true; btn.disabled = true; btn.textContent = "Opening it now"; say("Opening your website. This can take up to 15 seconds.");
    try {
      const r = await fetch("/api/site-check", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ url }), signal: AbortSignal.timeout?.(25000) });
      if (r.status === 429) say("That's a lot of checks in one minute. Wait a moment and try again.");
      else { const d = await r.json(); if (d.steps) report(box, d); else say(d.error || "Our checker had a problem. Try again in a minute."); }
    } catch { say("Our checker didn't answer. This says nothing about your website. Try again in a minute, or send us the address with the form on the Website Back Online page."); }
    busy = false; btn.disabled = false; btn.textContent = "Check my website";
  });
});
