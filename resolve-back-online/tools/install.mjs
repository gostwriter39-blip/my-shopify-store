// Makes a NEW project folder from your current site plus the new service. Your original folder is never changed.
// node tools/install.mjs --from <folder with your current index.html> --to <new folder>
import { cpSync, existsSync, readFileSync, writeFileSync, mkdirSync, readdirSync, statSync, rmSync } from "node:fs"; import { join, dirname, resolve, relative } from "node:path"; import { fileURLToPath } from "node:url";
const PACK = join(dirname(fileURLToPath(import.meta.url)), ".."), arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : ""; }, stop = (m) => { console.error("Stopped. " + m); process.exit(1); };
const from = arg("--from") && resolve(arg("--from")), to = arg("--to") && resolve(arg("--to"));
if (!from || !to) stop("Use: node tools/install.mjs --from <current site> --to <new folder>");
if (!existsSync(join(from, "index.html"))) stop("No index.html in " + from + ". Point --from at the folder that gets published.");
if (existsSync(to) && readdirSync(to).length) stop(to + " already has files in it. Pick a new folder.");
if (!relative(from, to).startsWith("..")) stop("The new folder can't be inside the current site.");
const walk = (d, b = d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p, b) : [relative(b, p)]; });
const clash = walk(join(PACK, "site")).filter((f) => existsSync(join(from, f))); if (clash.length) stop("Your site already has these files: " + clash.join(", "));
const pub = join(to, "site"); mkdirSync(pub, { recursive: true });
cpSync(from, pub, { recursive: true, filter: (s) => !/(^|[\\/])(node_modules|\.git|\.netlify)([\\/]|$)/.test(relative(from, s)) }); cpSync(join(PACK, "site"), pub, { recursive: true }); cpSync(join(PACK, "netlify"), join(to, "netlify"), { recursive: true });
const notes = [], toml = join(pub, "netlify.toml");
if (existsSync(join(pub, "netlify"))) notes.push("Your site folder has its own netlify/ folder. Move any functions in it to " + join(to, "netlify/functions") + " so they aren't published as plain files.");
if (existsSync(toml)) { writeFileSync(join(to, "netlify.toml"), readFileSync(toml)); rmSync(toml); notes.push('netlify.toml moved to the top folder. In its [build] section set publish = "site" and functions = "netlify/functions".'); }
else writeFileSync(join(to, "netlify.toml"), '[build]\n  publish = "site"\n  functions = "netlify/functions"\n');
const map = join(pub, "sitemap.xml"), urls = ["/back-online/", "/website-check/", "/play/", "/back-online/terms/"];
if (existsSync(map)) { let x = readFileSync(map, "utf8"); if (x.includes("</urlset>")) { x = x.replace("</urlset>", urls.filter((u) => !x.includes("https://audit.getresolve.store" + u + "<")).map((u) => `  <url><loc>https://audit.getresolve.store${u}</loc></url>\n`).join("") + "</urlset>"); writeFileSync(map, x); } else notes.push("Add " + urls.join(", ") + " to your sitemap by hand."); } else notes.push("No sitemap.xml found, so none was updated.");
const heads = [join(pub, "_headers"), join(to, "netlify.toml")].filter(existsSync).map((f) => readFileSync(f, "utf8")).join("\n");
if (/x-frame-options:?\s*=?\s*"?deny/i.test(heads)) notes.push("X-Frame-Options is DENY. The phone previews don't need it changed, but check that they show.");
if (/content-security-policy/i.test(heads)) notes.push("A Content-Security-Policy is set. The new pages need: script-src 'self', style-src 'self', font-src 'self', connect-src 'self', frame-src 'self', form-action 'self'.");
console.log("New project ready in " + to); notes.forEach((n) => console.log("- " + n));
