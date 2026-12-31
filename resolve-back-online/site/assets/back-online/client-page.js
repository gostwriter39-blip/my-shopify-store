// One template, three uses: the live builder, private preview links, and the finished site (tools/make-site.mjs).
export const TRADES = {
  plumbing: { label: "Plumbing", need: "plumbing", services: ["Leak repair", "Drain cleaning", "Water heaters", "Toilets and faucets", "Sewer lines", "Fixture installation"],
    tips: ["Turn off the water if something is leaking. Most sinks and toilets have a small valve underneath.", "Take a photo of the problem and of any label on the water heater.", "Note when it started and which rooms have trouble."], safe: "Water near an outlet or a panel? Stay out of it." },
  hvac: { label: "Heating and cooling", need: "heating or cooling", services: ["AC repair", "Furnace repair", "New systems", "Tune-ups", "Duct work", "Thermostats"],
    tips: ["Check the thermostat setting and the breaker. Sometimes that's all it is.", "Look at the air filter. A clogged one can stop the system.", "Take a photo of the label on the unit so the model is handy."], safe: "Smell gas? Leave the house first, then call your gas company or 911." },
  electrical: { label: "Electrical", need: "electrical", services: ["Outlets and switches", "Panel upgrades", "Lighting", "Ceiling fans", "Troubleshooting", "EV chargers"],
    tips: ["Note which rooms or outlets stopped working.", "If a breaker trips again after one reset, leave it off.", "Take a photo of your panel with the door open and the cover on."], safe: "Burning smell, smoke or sparks? Get out and call 911." },
  roofing: { label: "Roofing", need: "roofing", services: ["Roof repair", "Roof replacement", "Leak inspections", "Storm damage", "Gutters", "Flashing"],
    tips: ["Put a bucket under the drip and move what you can.", "Take photos from the ground and of the ceiling inside.", "Note the roof's age if you know it."], safe: "Stay off the roof, especially when it's wet." },
  landscaping: { label: "Landscaping", need: "yard", services: ["Mowing", "Cleanups", "Planting", "Mulch", "Hedge trimming", "Sod"],
    tips: ["Take a few photos of the yard from each corner.", "Decide what matters most and what can wait.", "Mention gates, pets and sprinklers."], safe: "Digging? Call 811 a few days before, so buried lines get marked." },
  painting: { label: "Painting", need: "painting", services: ["Interior painting", "Exterior painting", "Cabinets", "Drywall patches", "Trim and doors", "Deck staining"],
    tips: ["Count the rooms or walls you want painted.", "Take photos in daylight, and include any cracks or peeling.", "Have a color in mind? Write down its name or code."], safe: "Home built before 1978? Old paint can contain lead, so don't sand or scrape it yourself." },
  flooring: { label: "Flooring", need: "flooring", services: ["Hardwood", "Tile", "Vinyl plank", "Laminate", "Carpet", "Floor repair"],
    tips: ["Measure each room's length and width. Rough is fine.", "Take photos of the floor and of any soft or damaged spots.", "Mention pets, stairs and heavy furniture."], safe: "Older house? Some old floor tile contains asbestos, so don't pull it up yourself." },
  concrete: { label: "Concrete", need: "concrete", services: ["Driveways", "Patios", "Sidewalks", "Steps", "Slabs", "Crack repair"],
    tips: ["Measure the area roughly, in feet.", "Take photos of any cracks, with a coin beside them for scale.", "Check how a truck could reach the spot."], safe: "Digging first? Call 811 a few days before, so buried lines get marked." },
  fencing: { label: "Fencing", need: "fence", services: ["Wood fences", "Vinyl fences", "Chain link", "Gates", "Fence repair", "Post replacement"],
    tips: ["Pace off the length you want fenced.", "Find your property survey. It shows where your line is.", "Ask your city or HOA about height rules."], safe: "Digging post holes? Call 811 a few days before, so buried lines get marked." },
  windows: { label: "Windows and doors", need: "window or door", services: ["Window replacement", "Door installation", "Glass repair", "Screens", "Storm doors", "Weather sealing"],
    tips: ["Count the windows and doors that need work.", "Take photos from inside and outside.", "Note which ones stick, leak or feel drafty."], safe: "Broken glass? Keep kids and pets away from it." },
  general: { label: "General contracting", need: "repair or remodeling", services: ["Repairs", "Remodeling", "Drywall", "Painting", "Doors and windows", "Decks"],
    tips: ["Take photos of the space from two or three angles.", "Measure the room roughly. It doesn't need to be exact.", "Think about when you'd like the work done."], safe: "" },
  // Any trade that isn't listed. The owner types its name (the "what" fact).
  other: { label: "Another home service", need: "", services: ["Repairs", "Installation", "Maintenance", "Inspections"],
    tips: ["Take photos of the problem from two or three angles.", "Write down when it started, or when you need the work done.", "Keep any model number or paperwork handy."], safe: "" },
};
// What the trade is called on the page.
export const tradeName = (f) => (f.trade === "other" ? f.what || "Home services" : TRADES[f.trade].label);
export const THEMES = ["pine", "navy", "brick", "coal", "sky"];

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const line = (s, n) => String(s ?? "").replace(/[\u0000-\u001f\u007f\u200e\u200f\u202a-\u202e\u2066-\u2069]+/g, " ").replace(/\s+/g, " ").trim().slice(0, n);

export function phoneParts(raw) {
  let d = String(raw ?? "").replace(/\D/g, ""); if (d.length === 11 && d[0] === "1") d = d.slice(1);
  return /^[2-9]\d{2}[2-9]\d{6}$/.test(d) ? { tel: "+1" + d, text: `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}` } : null;
}

export function cleanFacts(f = {}) {
  const trade = Object.hasOwn(TRADES, f.trade) ? f.trade : "plumbing";
  const list = (v, n, w) => (Array.isArray(v) ? v : []).map((x) => line(x, w)).filter(Boolean).slice(0, n);
  return { name: line(f.name, 60), trade, what: trade === "other" ? line(f.what, 40) : "", license: line(f.license, 60), city: line(f.city, 40), state: line(f.state, 20), phone: line(f.phone, 24),
    theme: THEMES.includes(f.theme) ? f.theme : "pine", services: list(f.services, 8, 40), area: list(f.area, 12, 40),
    hours: list(f.hours, 7, 60), email: /^[^\s@<>"']+@[^\s@<>"']+\.[a-z]{2,}$/i.test(f.email || "") ? f.email : "", about: line(f.about, 400),
    photos: (Array.isArray(f.photos) ? f.photos : []).filter((p) => /^[\w-]+\.(jpe?g|png|webp)$/i.test(p?.file || "") && line(p.alt, 120)).slice(0, 6).map((p) => ({ file: p.file, alt: line(p.alt, 120) })), textOk: f.textOk === true };
}

// Preview links carry the details after the "#". Browsers never send that part to a server, so nothing is published or stored.
const KEYS = { n: "name", t: "trade", w: "what", l: "license", c: "city", s: "state", p: "phone", k: "theme" }, LISTS = { v: "services", a: "area", h: "hours" };
export function toHash(f) { const c = cleanFacts(f), q = new URLSearchParams(); for (const k in KEYS) if (c[KEYS[k]]) q.set(k, c[KEYS[k]]); for (const k in LISTS) if (c[LISTS[k]].length) q.set(k, c[LISTS[k]].map((x) => x.replaceAll("|", "/")).join("|")); return "#" + q; }
export function fromHash(h) { const q = new URLSearchParams(String(h || "").replace(/^#/, "").slice(0, 3000)), f = {}; for (const k in KEYS) if (q.has(k)) f[KEYS[k]] = q.get(k); for (const k in LISTS) if (q.has(k)) f[LISTS[k]] = q.get(k).split("|"); return cleanFacts(f); }

// One house, cut open. Each trade lights up the part of it they work on.
const HOUSE = '<path class="g" d="M-3000 392h6600v60h-6600z"/><path class="b" d="M392 84h38v70h-38zM110 186h380v206H110zM72 200 300 52l228 148z"/><path class="r" d="M190 186 300 114l110 72zM124 200h120v84H124zM256 200h220v84H256zM124 298h170v94H124zM306 298h170v94H306z"/>'
  + '<path class="o" d="M134 254h84v14a12 12 0 0 1-12 12h-60a12 12 0 0 1-12-12zM372 262h92v22h-92zM372 244h12v40h-12zM388 252h24v10h-24zM136 344h96v48h-96zM130 338h108v8H130zM252 322h32v70h-32zM326 352h92v30h-92zM318 362h14v26h-14zM412 362h14v26h-14zM334 340h76v16h-76z"/>';
const LIT = {
  painting: '<path class="glow" d="M124 200h120v84H124zM256 200h110v84H256zM306 298h170v94H306z"/><path class="f" d="M392 210h62a5 5 0 0 1 5 5v12a5 5 0 0 1-5 5h-62a5 5 0 0 1-5-5v-12a5 5 0 0 1 5-5z"/><path class="w thin" d="M459 221h11v18h-46v20"/><path class="w" d="M424 259v22"/><path class="w thin" d="m536 392 20-150M592 392l-20-150M556 242h16M551 276h26M547 308h34M543 340h42M539 370h50"/><path class="f" d="M494 366h30l-4 26h-22z"/><path class="w thin" d="M496 366q13-20 26 0"/>',
  flooring: '<path class="f" d="M124 282h40v10h-40zM168 282h40v10h-40zM212 282h40v10h-40zM256 282h40v10h-40zM300 282h40v10h-40zM344 282h40v10h-40zM388 282h40v10h-40zM432 282h40v10h-40zM124 390h40v10h-40zM168 390h40v10h-40zM212 390h40v10h-40zM256 390h40v10h-40zM306 390h38v10h-38zM350 390h38v10h-38zM394 390h38v10h-38zM438 390h38v10h-38z"/><path class="f" d="M508 380h80v12h-80zM514 364h80v12h-80zM506 348h80v12h-80z"/>',
  concrete: '<path class="f" d="M0 398h56v16h-56zM62 398h56v16h-56zM124 398h56v16h-56zM186 398h56v16h-56zM248 398h56v16h-56zM310 398h56v16h-56zM372 398h56v16h-56zM434 398h56v16h-56zM496 398h56v16h-56zM558 398h56v16h-56z"/><path class="f" d="M118 418h28v22h-28zM286 418h28v22h-28zM454 418h28v22h-28z"/><path class="w thin" d="M24 386h40M44 386v-30"/><path class="f" d="m12 340 44-30 22 32-44 30z"/><path class="f" d="M508 384h84l-14-28h-56z"/><path class="w thin" d="m30 322 20 30M44 312l20 30"/>',
  fencing: '<path class="f" d="M2 392v-54l7-9 7 9v54zM23 392v-54l7-9 7 9v54zM44 392v-54l7-9 7 9v54zM65 392v-54l7-9 7 9v54zM86 392v-54l7-9 7 9v54zM498 392v-54l7-9 7 9v54zM519 392v-54l7-9 7 9v54zM540 392v-54l7-9 7 9v54zM561 392v-54l7-9 7 9v54zM582 392v-54l7-9 7 9v54z"/><path class="w thin" d="M0 352h102M0 378h102M496 352h104M496 378h104"/>',
  windows: '<path class="glow" d="M276 140h48v34h-48z"/><path class="w thin" d="M276 140h48v34h-48zM300 140v34M276 157h48"/><path class="glow" d="M140 212h50v34h-50z"/><path class="w thin" d="M140 212h50v34h-50zM165 212v34M140 229h50"/><path class="glow" d="M276 212h60v38h-60z"/><path class="w thin" d="M276 212h60v38h-60zM306 212v38M276 231h60"/><path class="glow" d="M400 206h56v32h-56z"/><path class="w thin" d="M400 206h56v32h-56zM428 206v32M400 222h56"/><path class="glow" d="M326 306h60v34h-60z"/><path class="w thin" d="M326 306h60v34h-60zM356 306v34M326 323h60"/><path class="f" d="M110 316h14v76h-14zM476 316h14v76h-14z"/><path class="w thin" d="M92 316v76M508 316v76M92 316h18M92 392h18M490 316h18M490 392h18"/>',
  other: '<path class="glow" d="M190 186 300 114l110 72zM124 200h120v84H124zM256 200h220v84H256zM124 298h170v94H124zM306 298h170v94H306z"/><path class="f" d="M4 384v-58a8 8 0 0 1 8-8h52v66zM68 330h16l14 24v30H68z"/><circle class="b" cx="26" cy="386" r="11"/><circle class="b" cx="80" cy="386" r="11"/><circle class="f" cx="26" cy="386" r="5"/><circle class="f" cx="80" cy="386" r="5"/><path class="w thin" d="M10 306h50"/><path class="w" d="M534 392v-66M534 326l-16-16M534 326l16-16M566 392v-84M556 308h20"/>',
  plumbing: '<path class="w" d="M0 416h110V312h68M110 312V240h38M178 312v22M110 416h340v-24M148 240v10"/><path class="f" d="M432 316h36a6 6 0 0 1 6 6v64a6 6 0 0 1-6 6h-36a6 6 0 0 1-6-6v-64a6 6 0 0 1 6-6z"/><circle class="f" cx="110" cy="416" r="11"/><circle class="f" cx="110" cy="312" r="11"/><path class="w thin" d="M178 330q14 0 14-12h-14M450 316v-12h20"/>',
  hvac: '<path class="f" d="M508 336h64a6 6 0 0 1 6 6v50h-76v-50a6 6 0 0 1 6-6z"/><circle class="b" cx="540" cy="364" r="20"/><path class="w thin" d="M540 350v28M526 364h28"/><path class="w" d="M504 372h-22V291H184M250 291V192h100M184 291v-4M350 192v8M380 291v14"/><path class="w thin" d="M166 312q9 9 0 18t0 18M184 312q9 9 0 18t0 18M202 312q9 9 0 18t0 18M332 212q9 8 0 16t0 16M350 212q9 8 0 16t0 16M368 212q9 8 0 16t0 16"/>',
  electrical: '<circle class="glow" cx="184" cy="222" r="30"/><circle class="glow" cx="330" cy="222" r="34"/><circle class="glow" cx="196" cy="320" r="32"/><circle class="glow" cx="364" cy="322" r="34"/><path class="w thin" d="M482 330V194H184v18M330 194v18M482 291H196v18M364 291v20"/><path class="f" d="M466 322h32a4 4 0 0 1 4 4v46a4 4 0 0 1-4 4h-32a4 4 0 0 1-4-4v-46a4 4 0 0 1 4-4z"/><path class="o" d="m484 330-12 22h9l-3 17 13-23h-9z"/><circle class="f" cx="184" cy="222" r="11"/><circle class="f" cx="330" cy="222" r="11"/><circle class="f" cx="196" cy="320" r="11"/><circle class="f" cx="364" cy="322" r="11"/>',
  roofing: '<path class="f" d="M54 206 300 40l246 166-13 19L300 70 67 225z"/><path class="w thin" d="M70 226H46v160M530 226h24v160"/><path class="w" d="M20 392 86 236M44 392l60-146M32 364h23M44 334h23M56 304h23M68 274h23"/>',
  landscaping: '<path class="b" d="M552 392V270h12v122z"/><circle class="f" cx="558" cy="252" r="44"/><circle class="f" cx="582" cy="284" r="26"/><circle class="f" cx="530" cy="290" r="22"/><path class="f" d="M0 392v-26a22 22 0 0 1 40-13 24 24 0 0 1 40 6 18 18 0 0 1 22 17v16zM498 392v-10a14 14 0 0 1 26-6 16 16 0 0 1 28 6v10z"/><path class="w thin" d="M30 416h90M160 428h70M270 414h110M420 430h80M540 414h50"/>',
  general: '<path class="w thin" d="M124 200h352M124 284h352M124 298h352M124 390h352M124 200v190M164 200v84M204 200v84M244 200v190M284 200v84M324 200v84M364 200v84M404 200v84M444 200v84M476 200v190M164 298v92M204 298v92M284 298v92M324 298v92M364 298v92M404 298v92M444 298v92M190 186l110-72 110 72M300 114v72M245 150v36M355 150v36"/><path class="w" d="m22 392 34-148M64 392l24-140M30 358h40M38 322h38M46 288h36"/>',
};
const I = { call: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M6.6 10.8a15 15 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.6a1 1 0 0 1-.25 1z"/></svg>' };
const DEEP = { pine: "#0b3b33", navy: "#12305c", brick: "#7a2418", coal: "#22262b", sky: "#0a4a66" };
export const houseArt = (trade) => `<svg class="house" viewBox="0 24 600 416" aria-hidden="true">${HOUSE}${trade === "" ? "" : LIT[trade] || LIT.general}</svg>`;

// A contact card customers can save, written next to the finished page by tools/make-site.mjs.
export function contactCard(raw) {
  const f = cleanFacts(raw), v = (s) => s.replace(/([\\;,])/g, "\\$1");
  return ["BEGIN:VCARD", "VERSION:3.0", `N:;${v(f.name)};;;`, `FN:${v(f.name)}`, `ORG:${v(f.name)}`, `TEL;TYPE=WORK,VOICE:${phoneParts(f.phone)?.tel || ""}`, ...(f.email ? [`EMAIL:${v(f.email)}`] : []), `ADR;TYPE=WORK:;;;${v(f.city)};${v(f.state)};;`, "END:VCARD", ""].join("\r\n");
}

export function renderClientPage(raw, { mode = "preview", css = null, cssHref = "/assets/back-online/client-page.css" } = {}) {
  const f = cleanFacts(raw), T = TRADES[f.trade], label = tradeName(f), preview = mode !== "final";
  const name = f.name || (preview ? "Your Business Name" : ""), city = f.city || (preview ? "Your City" : ""), place = [city, f.state].filter(Boolean).join(", ");
  const ph = phoneParts(f.phone) || (preview ? { tel: "", text: "(205) 555-0142" } : null);
  if (!preview && (!f.name || !f.city || !ph || !f.services.length)) throw new Error("The finished page needs a name, city, working phone number and services.");
  const services = f.services.length ? f.services : T.services;
  const tel = preview ? ' href="#call"' : ` href="tel:${ph.tel}"`;
  const maps = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([name, place].join(" "))}`;
  const ld = { "@context": "https://schema.org", "@type": ({ plumbing: "Plumber", hvac: "HVACBusiness", electrical: "Electrician", roofing: "RoofingContractor", general: "GeneralContractor", painting: "HousePainter" })[f.trade] || "HomeAndConstructionBusiness", name, telephone: ph.tel, email: f.email || undefined, areaServed: f.area.length ? f.area : undefined, address: { "@type": "PostalAddress", addressLocality: f.city, addressRegion: f.state || undefined } };
  const icon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="7" fill="${DEEP[f.theme]}"/><path fill="#fff" d="M16 6 4 15h3v11h18V15h3z"/></svg>`;
  return `<!doctype html><html lang="en" class="${f.theme}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(name)} | ${esc(label)} in ${esc(place)}</title>
<meta name="description" content="${esc(`${name}: ${services.slice(0, 3).join(", ")} and more in ${place}. Call ${ph.text}.`)}"><meta name="theme-color" content="${DEEP[f.theme]}">${preview ? '<meta name="robots" content="noindex">' : `<link rel="icon" href="data:image/svg+xml,${encodeURIComponent(icon)}"><script type="application/ld+json">${JSON.stringify(ld).replace(/</g, "\\u003c")}</script>`}
${css !== null ? `<style>${css}</style>` : `<link rel="stylesheet" href="${esc(cssHref)}">`}</head><body>
<header><b>${esc(name)}</b><a class="mini"${tel}>${I.call}<span>Call</span></a></header>
<main><section class="hero"><div><div class="in"><h1>${esc(label)} in ${esc(place)}</h1><p>Tell us what's going on. Call ${esc(name)} and talk about the job.</p><a class="big" id="call"${tel}>${I.call}<span>${esc(ph.text)}</span></a>${f.textOk ? `<a class="txt" href="${preview ? "#call" : "sms:" + ph.tel}">Send a text instead</a>` : ""}</div>${houseArt(f.trade)}</div></section>
<section class="sec"><h2>What we do</h2><ul class="svc">${services.map((s) => `<li>${esc(s)}</li>`).join("")}</ul></section>
${!preview && f.photos.length ? `<section class="sec"><h2>Our work</h2><div class="pics">${f.photos.map((p) => `<img src="photos/${esc(p.file)}" alt="${esc(p.alt)}" loading="lazy" width="800" height="600">`).join("")}</div></section>` : ""}
${f.about ? `<section class="sec"><h2>About us</h2><p>${esc(f.about)}</p></section>` : ""}
<section class="tint"><div class="sec"><h2>Before you call</h2><ol class="tips">${T.tips.map((x) => `<li><span>${esc(x)}</span></li>`).join("")}</ol>${T.safe ? `<p class="safe">${esc(T.safe)}</p>` : ""}</div></section>
<section class="sec two"><div><h2>Where we work</h2>${f.area.length ? `<ul class="towns">${f.area.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : `<p>${esc(place)} and nearby.</p>`}${preview ? "" : `<a class="lnk" href="${esc(maps)}" rel="noopener">See us on Google Maps</a>`}</div><div><h2>Hours</h2>${f.hours.length ? `<ul class="hrs">${f.hours.map((h) => `<li>${esc(h)}</li>`).join("")}</ul>` : `<p>${preview ? "Your real hours go here." : "Call for current hours."}</p>`}</div></section>
<section class="end"><div><h2>${T.need ? `Need ${esc(T.need)} work?` : "Ready to get it done?"}</h2><a class="big"${tel}>${I.call}<span>${esc(ph.text)}</span></a>${f.email ? `<a class="txt" href="${preview ? "#call" : "mailto:" + esc(f.email)}">${esc(f.email)}</a>` : ""}<a class="txt" href="${preview ? "#call" : "contact.vcf"}">Save our number to your phone</a></div></section></main>
<footer>${esc(name)}, ${esc(place)}${f.license ? `<br>License ${esc(f.license)}` : ""}</footer><a class="bar"${tel}>${I.call}<span>Tap to call ${esc(name)}</span></a></body></html>`;
}
