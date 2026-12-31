// Weekly check for care-plan clients: node tools/care.mjs   (reads clients/care.txt, one address per line)
import { readFileSync, existsSync } from "node:fs"; import { inspect } from "../netlify/functions/site-check/core.mjs";
const list = existsSync("clients/care.txt") ? readFileSync("clients/care.txt", "utf8").split("\n").map((s) => s.trim()).filter((s) => s && !s.startsWith("#")) : [];
if (!list.length) console.log("No addresses in clients/care.txt yet.");
let bad = 0; for (const u of list) { const r = await inspect(u).catch((e) => ({ status: e.message })); if (r.status !== "ok") bad++; console.log(r.status === "ok" ? "OK   " : "LOOK ", u, r.status === "ok" ? "" : r.status); }
process.exitCode = bad ? 1 : 0;
