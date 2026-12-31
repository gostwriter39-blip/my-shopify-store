import test from "node:test"; import assert from "node:assert/strict";
import http from "node:http"; import https from "node:https"; import { execFileSync } from "node:child_process"; import { mkdtempSync, readFileSync } from "node:fs"; import { tmpdir } from "node:os"; import { join } from "node:path";
import { inspect, BadInput, isPublic, readAddress, root } from "../netlify/functions/site-check/core.mjs";
import handler from "../netlify/functions/site-check/site-check.mjs";

const good = `<meta name="viewport" content="width=device-width"><a href="tel:+1205">Call</a>` + " word".repeat(300);
const d = mkdtempSync(join(tmpdir(), "bo-"));
const mk = (n, names) => { execFileSync("openssl", ["req", "-x509", "-newkey", "rsa:2048", "-nodes", "-keyout", join(d, n + ".k"), "-out", join(d, n + ".c"), "-days", "90", "-subj", "/CN=" + names[0], "-addext", "subjectAltName=" + names.map((x) => "DNS:" + x).join(",")], { stdio: "ignore" }); return { key: readFileSync(join(d, n + ".k")), cert: readFileSync(join(d, n + ".c")) }; };
const names = ["good", "plain", "old", "gone", "err", "guard", "sale", "soon", "bigsoon", "rebrand", "loop", "nocall", "inward", "slow", "tofb", "metahop", "metasocial", "lander", "blank", "script", "bothways", "www.bothways", "oneway"].map((x) => x + ".example");
const pair = mk("a", [...names, "www.half.example"]), wrong = mk("b", ["other.example"]);
const reply = (req, res) => {
  const h = req.headers.host.split(":")[0], send = (c, b, x = {}) => { res.writeHead(c, { "content-type": "text/html", ...x }); res.end(b); };
  if (h === "gone.example") return send(404, "nope"); if (h === "err.example") return send(500, "x"); if (h === "guard.example") return send(403, "x");
  if (h === "sale.example") return send(200, "<h1>This domain is for sale</h1>"); if (h === "soon.example") return send(200, "<h1>Coming soon</h1>");
  if (h === "bigsoon.example") return send(200, good + " New showroom coming soon"); if (h === "rebrand.example") return send(301, "", { location: "https://good.example/" });
  if (h === "loop.example") return send(302, "", { location: "/again" }); if (h === "old.example") return send(200, "word ".repeat(300) + '<a href="tel:1">c</a>');
  if (h === "nocall.example") return send(200, good.replace(/<a.*?<\/a>/, "")); if (h === "inward.example") return send(302, "", { location: "http://secret.example/" });
  if (h === "metahop.example") return send(200, '<meta http-equiv="refresh" content="0; url=https://good.example/">'); if (h === "metasocial.example") return send(200, "<META HTTP-EQUIV=refresh CONTENT='0;URL=https://www.facebook.com/x'>");
  if (h === "lander.example") return send(200, '<script>window.onload=function(){window.location.href="/lander"}</script>'); if (h === "blank.example") return send(200, "<html><body></body></html>"); if (h === "script.example") return send(200, '<meta name=viewport content=x><div id=app></div><script src=a.js></script>');
  if (h === "tofb.example") return send(302, "", { location: "https://www.facebook.com/x" }); if (h === "slow.example") return; send(200, good);
};
const up = (s) => new Promise((r) => s.listen(0, "127.0.0.1", () => r(s)));
const H = await up(http.createServer((q, r) => q.headers.host.startsWith("badcert-only") ? r.destroy() : reply(q, r)));
const T = await up(https.createServer({ ...pair, SNICallback: undefined }, reply)), W = await up(https.createServer(wrong, reply)), X = await up(http.createServer((q, r) => r.destroy()));
test.after(() => [H, T, W, X].forEach((s) => { s.closeAllConnections(); s.close(); }));
const dnsMiss = () => { throw Object.assign(new Error("x"), { code: "ENOTFOUND" }); };
const base = { ca: [pair.cert, wrong.cert], hopMs: 400, totalMs: 3000, ports: { http: H.address().port, https: T.address().port },
  hasV6: async () => false, allow: (ip) => ip === "127.0.0.1",
  lookup: async (h) => h === "secret.example" ? [{ address: "169.254.169.254" }] : (names.includes(h) || ["www.half.example", "badcert.example", "good.example"].includes(h) || h === "www.facebook.com") ? [{ address: "127.0.0.1" }] : h === "flaky.example" ? (() => { throw Object.assign(new Error("x"), { code: "EAI_AGAIN" }); })() : dnsMiss() };
const is = (host, want, o = {}) => test(`${host} is ${want}`, async () => { const r = await inspect(host, { ...base, ...o }); assert.equal(r.status, want, JSON.stringify(r)); });

is("good.example", "ok"); is("https://good.example/about", "ok"); is("nocall.example", "ok"); is("bigsoon.example", "ok");
is("old.example", "not_mobile"); is("gone.example", "dead"); is("err.example", "dead"); is("guard.example", "unsure"); is("flaky.example", "unsure");
is("sale.example", "parked"); is("soon.example", "placeholder"); is("rebrand.example", "moved"); is("loop.example", "dead"); is("slow.example", "dead");
is("nothing.example", "dead"); is("half.example", "half"); is("tofb.example", "social"); is("facebook.com/acme", "social"); is("inward.example", "dead");
is("badcert.example", "insecure", { ports: { http: X.address().port, https: W.address().port } });
is("badcert.example", "insecure", { ports: { http: H.address().port, https: W.address().port } });
is("plain.example", "insecure", { ports: { http: H.address().port, https: 1 } });

is("metahop.example", "moved"); is("metasocial.example", "social"); is("lander.example", "parked"); is("blank.example", "placeholder"); is("script.example", "ok");
is("v6only.example", "unsure", { hasV6: async (h) => h === "v6only.example" });
is("good.example", "unsure", { ports: { http: X.address().port, https: X.address().port } });
test("both versions of the address are checked", async () => {
  const step = async (h) => (await inspect(h, base)).steps.find((s) => s.id === "both")?.state;
  assert.equal(await step("bothways.example"), "pass"); assert.equal(await step("oneway.example"), "warn"); assert.equal(await step("www.bothways.example"), "pass");
});
test("a private address behind a refresh tag is never opened", async () => { let hit = false; const s = await up(https.createServer(pair, (q, r) => { hit = q.headers.host.startsWith("secret") || hit; r.end('<meta http-equiv="refresh" content="0;url=http://secret.example/">'); })); const r = await inspect("good.example", { ...base, ports: { ...base.ports, https: s.address().port } }); assert.equal(hit, false); assert.equal(r.status, "dead"); s.closeAllConnections(); s.close(); });
test("a private redirect is never opened", async () => { let hit = false; const s = await up(http.createServer((q, r) => { hit = true; r.end(); })); await inspect("inward.example", { ...base }); assert.equal(hit, false); s.close(); });
test("private and reserved addresses are refused", () => {
  for (const ip of ["127.0.0.1", "10.1.2.3", "172.16.0.1", "172.31.9.9", "192.168.1.1", "169.254.169.254", "100.64.0.1", "0.0.0.0", "224.0.0.1", "255.255.255.255", "::1", "fd00::1", "::ffff:127.0.0.1"]) assert.equal(isPublic(ip), false, ip);
  for (const ip of ["8.8.8.8", "172.32.0.1", "1.1.1.1"]) assert.equal(isPublic(ip), true, ip);
});
test("bad input is refused in plain words", () => { for (const s of ["", "localhost", "127.0.0.1", "http://2130706433/", "http://0x7f.1/", "[::1]", "a@b.com", "ftp://x.com", "http://x.com:8080", "http://u:p@x.com", "foo.internal", "just words", "x".repeat(400)]) assert.throws(() => readAddress(s), (e) => e instanceof BadInput, s); });
test("root domains", () => { assert.equal(root("www.a.co.uk"), "a.co.uk"); assert.equal(root("shop.b.com"), "b.com"); });
test("handler guards", async () => {
  const go = (body, h = {}) => handler(new Request("https://audit.example/api/site-check", { method: "POST", body, headers: h }));
  assert.equal((await go("{}")).status, 400); assert.equal((await go("nope")).status, 400); assert.equal((await go(JSON.stringify({ url: "http://127.0.0.1" }))).status, 400);
  assert.equal((await go("{}", { "sec-fetch-site": "cross-site" })).status, 403);
});
