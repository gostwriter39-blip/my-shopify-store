// Small local server: site/ plus the checker. node tests/serve.mjs [port]
import http from "node:http"; import { readFile } from "node:fs/promises"; import { extname, join, normalize } from "node:path";
import handler from "../netlify/functions/site-check/site-check.mjs";
const dir = process.env.SITE || new URL("../site/", import.meta.url).pathname, T = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".woff2": "font/woff2", ".txt": "text/plain" };
// The strict policy below proves the pages need no inline scripts or styles.
const CSP = "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; frame-src 'self'; form-action 'self'";
http.createServer(async (q, r) => {
  const u = new URL(q.url, "http://" + q.headers.host);
  if (u.pathname === "/api/site-check") { const b = []; for await (const c of q) b.push(c); const x = await handler(new Request(u, { method: "POST", body: Buffer.concat(b), headers: { origin: q.headers.origin || "" } })); r.writeHead(x.status, Object.fromEntries(x.headers)); return r.end(await x.text()); }
  let p = normalize(decodeURIComponent(u.pathname)); if (p.endsWith("/")) p += "index.html";
  try { const b = await readFile(join(dir, p)); r.writeHead(200, { "content-type": T[extname(p)] || "text/plain", "content-security-policy": CSP }); r.end(b); } catch { r.writeHead(404); r.end("not found"); }
}).listen(+process.argv[2] || 8080, "127.0.0.1");
