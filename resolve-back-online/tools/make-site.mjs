// Finished client site from a facts file: node tools/make-site.mjs clients/ace.json
// Every fact needs a source, or it stops. Output: clients/<name>/ with index.html, contact.vcf, photos, the font and its license.
import { readFileSync, writeFileSync, mkdirSync, copyFileSync, existsSync } from "node:fs"; import { join, dirname, basename } from "node:path"; import { fileURLToPath } from "node:url";
import { renderClientPage, contactCard } from "../site/assets/back-online/client-page.js";
const A = join(dirname(fileURLToPath(import.meta.url)), "../site/assets/back-online"), src = process.argv[2];
if (!src) { console.error("Usage: node tools/make-site.mjs clients/<name>.json"); process.exit(1); }
const raw = JSON.parse(readFileSync(src, "utf8")), facts = {}, bad = [];
for (const [k, v] of Object.entries(raw)) { if (["theme", "textOk"].includes(k)) { facts[k] = v?.value ?? v; continue; } if (!v || typeof v !== "object" || !("value" in v) || !String(v.source || "").trim()) bad.push(k); else facts[k] = v.value; }
if (bad.length) { console.error("Stopped. No source for: " + bad.join(", ")); process.exit(1); }
const css = readFileSync(join(A, "client-page.css"), "utf8").replace("/assets/back-online/inter.woff2", "inter.woff2");
let html; try { html = renderClientPage(facts, { mode: "final", css }); } catch (e) { console.error("Stopped. " + e.message); process.exit(1); }
const out = join(dirname(src), basename(src, ".json"));
// Photos live in clients/<name>-photos/. Each one needs a file name and a short description.
const pics = facts.photos ?? [], from = out + "-photos"; if (!Array.isArray(pics)) { console.error("Stopped. photos must be a list."); process.exit(1); }
for (const p of pics) { if (!/^[\w-]+\.(jpe?g|png|webp)$/i.test(p?.file || "") || !String(p?.alt || "").trim()) { console.error(`Stopped. Photo "${p?.file || "?"}" needs a simple .jpg, .png or .webp file name and an alt description.`); process.exit(1); } if (!existsSync(join(from, p.file))) { console.error("Stopped. Missing photo: " + join(from, p.file)); process.exit(1); } }
if (pics.length > 6) { console.error("Stopped. Use six photos or fewer."); process.exit(1); } mkdirSync(out, { recursive: true }); writeFileSync(join(out, "index.html"), html); writeFileSync(join(out, "contact.vcf"), contactCard(facts));
if (pics.length) { mkdirSync(join(out, "photos"), { recursive: true }); for (const p of pics) copyFileSync(join(from, p.file), join(out, "photos", p.file)); }
 for (const f of ["inter.woff2", "inter-LICENSE.txt"]) copyFileSync(join(A, f), join(out, f));
console.log("Site written to " + out);
