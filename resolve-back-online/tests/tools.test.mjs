import test from "node:test"; import assert from "node:assert/strict"; import { spawnSync } from "node:child_process"; import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync, cpSync } from "node:fs"; import { tmpdir } from "node:os"; import { join, resolve } from "node:path";
import { createHash } from "node:crypto"; import { qrMatrix } from "../site/assets/back-online/qr.js";
import { TRADES, contactCard, renderClientPage, toHash, fromHash, phoneParts, cleanFacts } from "../site/assets/back-online/client-page.js";
const run = (c, a, cwd = ".") => { const r = spawnSync(c, a, { encoding: "utf8", cwd }); return { code: r.status, out: r.stdout + r.stderr }; }, tmp = () => mkdtempSync(join(tmpdir(), "bo-")), P = resolve(".");
test("preview links survive a round trip and can't inject code", () => {
  const evil = { name: '<img src=x onerror=alert(1)>"\'&', trade: "__proto__", city: "</title><script>", phone: "javascript:1", theme: 'x" onload="', services: ["<b>x</b>"] };
  const back = fromHash(toHash(evil)), h = renderClientPage(back); assert.equal(back.trade, "plumbing"); assert.equal(back.theme, "pine"); assert.ok(!/<img|<script|<b>x|onload="/.test(h)); assert.ok(h.includes('name="robots" content="noindex"'));
  assert.deepEqual(fromHash(toHash({ name: "Ace & Sons", trade: "hvac", city: "Tulsa", state: "OK", phone: "9185550142", theme: "navy", services: ["A", "B"] })), cleanFacts({ name: "Ace & Sons", trade: "hvac", city: "Tulsa", state: "OK", phone: "9185550142", theme: "navy", services: ["A", "B"] }));
});
test("phone numbers", () => { assert.equal(phoneParts("+1 205-555-0142").tel, "+12055550142"); assert.equal(phoneParts("555-0142"), null); assert.equal(phoneParts("1234567890"), null); });
test("finished site needs a source for every fact", () => {
  const d = tmp(), ok = JSON.parse(readFileSync("clients/example.json")); writeFileSync(join(d, "a.json"), JSON.stringify(ok)); let r = run("node", ["tools/make-site.mjs", join(d, "a.json")]); assert.equal(r.code, 0, r.out);
  const h = readFileSync(join(d, "a/index.html"), "utf8"); assert.ok(h.includes('href="tel:+12055550142"') && !h.includes("noindex") && !h.includes("/assets/")); assert.ok(existsSync(join(d, "a/inter.woff2")));
  ok.hours.source = ""; writeFileSync(join(d, "b.json"), JSON.stringify(ok)); r = run("node", ["tools/make-site.mjs", join(d, "b.json")]); assert.equal(r.code, 1); assert.match(r.out, /hours/);
});
test("a finished page stays light enough for a weak signal", () => {
  const d = tmp(); cpSync("clients/example.json", join(d, "a.json")); assert.equal(run("node", ["tools/make-site.mjs", join(d, "a.json")]).code, 0);
  const kb = ["index.html", "inter.woff2"].reduce((n, f) => n + readFileSync(join(d, "a", f)).length, 0) / 1000; assert.ok(kb < 65, `the sales page says about 60 KB, and this is ${kb}`);
});
test("photos need a description, a safe name and a real file", () => {
  const d = tmp(), ok = JSON.parse(readFileSync("clients/example.json")), go = (photos) => { writeFileSync(join(d, "a.json"), JSON.stringify({ ...ok, photos: { value: photos, source: "sent by owner" } })); return run("node", ["tools/make-site.mjs", join(d, "a.json")]); };
  mkdirSync(join(d, "a-photos")); writeFileSync(join(d, "a-photos/job-1.jpg"), "x");
  assert.equal(go([{ file: "job-1.jpg", alt: "New <b>water heater" }]).code, 0); assert.ok(existsSync(join(d, "a/photos/job-1.jpg"))); assert.match(readFileSync(join(d, "a/index.html"), "utf8"), /photos\/job-1\.jpg" alt="New &lt;b&gt;water heater"/);
  for (const bad of [[{ file: "job-1.jpg" }], [{ file: "../a.json", alt: "x" }], [{ file: "gone.jpg", alt: "x" }], "job-1.jpg"]) assert.equal(go(bad).code, 1);
});
test("contact card can't be broken by odd names", () => { const c = contactCard({ name: "A;B, C\nTEL:911", phone: "2055550142", city: "Hoover" }); assert.ok(c.includes("FN:A\\;B\\, C TEL:911\r\n") && c.includes("+12055550142")); assert.equal(c.match(/^TEL/gm).length, 1); });
test("every trade has its own drawing and advice", () => { const seen = new Set(Object.keys(TRADES).map((trade) => renderClientPage({ trade }).match(/<svg class="house"[\s\S]*?<\/svg>/)[0])); assert.equal(seen.size, Object.keys(TRADES).length); for (const t of Object.values(TRADES)) assert.equal(t.tips.length, 3); });
test("a trade that isn't listed and a license number reach the page safely", () => {
  const f = cleanFacts({ name: "A", trade: "other", what: "Garage <b>doors", license: "CA #12<i>", city: "Fresno", state: "CA" }), h = renderClientPage(fromHash(toHash(f)));
  assert.ok(h.includes("<h1>Garage &lt;b&gt;doors in Fresno, CA</h1>") && h.includes("License CA #12&lt;i&gt;")); assert.equal(cleanFacts({ trade: "hvac", what: "x" }).what, ""); assert.ok(!renderClientPage({ name: "A" }).includes("License"));
});
test("the state map has every state once, with a number for every trade", async () => {
  const s = readFileSync("site/assets/back-online/map.js", "utf8"), rows = s.match(/fromEntries\("([^"]+)"/)[1].split(";").map((r) => r.split(" ")), grid = s.match(/const GRID = (\[[^\]]+\])/)[1].match(/[A-Z]{2}/g);
  assert.equal(rows.length, 51); assert.deepEqual(rows.map((r) => r[0]).sort(), [...grid].sort()); assert.ok(rows.every((r) => r.length === 15 && r.slice(1).every((n) => /^\d+$/.test(n)))); assert.equal(rows.find((r) => r[0] === "AL")[1], "1647");
});
test("towns and hours survive a preview link", () => { const f = cleanFacts({ name: "A", area: ["Hoover", "Pell City"], hours: ["Mon, 7 am | noon"] }), b = fromHash(toHash(f)); assert.deepEqual(b.area, f.area); assert.deepEqual(b.hours, ["Mon, 7 am / noon"]); });
// These patterns were read back by a separate QR decoder when they were recorded.
test("QR codes haven't changed since they were last scanned", () => { const h = (s) => createHash("sha256").update(qrMatrix(s).map((r) => r.map(Number).join("")).join("\n")).digest("hex").slice(0, 16); assert.deepEqual([h("https://audit.getresolve.store/"), h("https://audit.getresolve.store/your-page/#" + "x".repeat(400))], ["16aea1d06e17200c", "65d85c945bbcab34"]); assert.equal(qrMatrix("x".repeat(900)), null); });
test("install keeps the old site and verify catches losses", () => {
  const d = tmp(), old = join(d, "old"), neu = join(d, "new"); mkdirSync(join(old, "privacy"), { recursive: true });
  for (const p of ["free-listing-check", "terms-and-refund"]) { mkdirSync(join(old, p)); writeFileSync(join(old, p, "index.html"), "<title>x</title>"); }
  writeFileSync(join(old, "privacy/index.html"), "<title>Privacy</title><a href='/'>h</a>"); writeFileSync(join(old, "sitemap.xml"), "<urlset></urlset>"); writeFileSync(join(old, "netlify.toml"), "[build]\n");
  const home = '<title>Home</title><a href="https://buy.stripe.com/abc123?client_reference_id=x">b</a><form name="consultation" data-netlify="true"><input name="email"></form><div id="pricing"></div><a href="#pricing">p</a>'; writeFileSync(join(old, "index.html"), home);
  let r = run("node", [join(P, "tools/install.mjs"), "--from", old, "--to", neu]); assert.equal(r.code, 0, r.out); assert.match(readFileSync(join(neu, "site/sitemap.xml"), "utf8"), /website-check/); assert.ok(existsSync(join(neu, "netlify/functions/site-check/core.mjs"))); assert.equal(readFileSync(join(old, "index.html"), "utf8"), home);
  const V = () => run("node", [join(P, "tools/verify.mjs"), old, join(neu, "site")]); r = V(); assert.equal(r.code, 1); assert.match(r.out, /doesn't link to \/back-online\//);
  const linked = home + '<a href="/back-online/">x</a><a href="/website-check/">y</a>'; writeFileSync(join(neu, "site/index.html"), linked); r = V(); assert.equal(r.code, 0, r.out);
  for (const [cut, want] of [["abc123", /payment link/], ['name="consultation"', /lost form/], ['id="pricing"', /section/]]) { writeFileSync(join(neu, "site/index.html"), linked.replace(cut, "zz")); r = V(); assert.equal(r.code, 1); assert.match(r.out, want); }
  assert.equal(run("node", [join(P, "tools/install.mjs"), "--from", old, "--to", neu]).code, 1);
});
test("lead pull and email drafts hold back anything unconfirmed", () => {
  const d = tmp(), py = join(d, "t.py"); cpSync("pipeline", join(d, "pipeline"), { recursive: true });
  writeFileSync(py, `
import sys, csv, datetime; sys.path.insert(0,'pipeline')
import duckdb, leads, outreach as o
con=duckdb.connect()
con.execute("""COPY (SELECT * FROM (VALUES
 ('1',{'primary':'Ace Plumbing'},{'primary':'plumbing_service','hierarchy':['home_service']},['+12055550142'],['http://ace.example'],[{'region':'AL','locality':'Hoover'}],0.95,'open',{'xmin':-86.8,'ymin':33.4}),
 ('2',{'primary':'Ace Dupe'},{'primary':'plumbing_service','hierarchy':['home_service']},['+12055550142'],['http://ace.example'],[{'region':'AL','locality':'Hoover'}],0.7,'open',{'xmin':-86.8,'ymin':33.4}),
 ('3',{'primary':'Pipe Store'},{'primary':'plumbing_supply_store','hierarchy':['x']},['+12055550143'],['http://s.example'],[{'region':'AL','locality':'Hoover'}],0.9,'open',{'xmin':-86.8,'ymin':33.4}),
 ('4',{'primary':'Shut HVAC'},{'primary':'hvac_service','hierarchy':['x']},['+12055550144'],['http://h.example'],[{'region':'AL','locality':'Hoover'}],0.9,'permanently_closed',{'xmin':-86.8,'ymin':33.4}),
 ('5',{'primary':'Tulsa Air'},{'primary':'hvac_service','hierarchy':['x']},['+19185550144'],['http://t.example'],[{'region':'OK','locality':'Tulsa'}],0.9,'open',{'xmin':-95.9,'ymin':36.1})
) t(id,names,taxonomy,phones,websites,addresses,confidence,operating_status,bbox)) TO 'm.parquet' (FORMAT parquet)""")
import pathlib; pathlib.Path('work').mkdir()
leads.query(con,'m.parquet','AL',leads.WANT,'l.csv'); got=[r['name'] for r in csv.DictReader(open('l.csv'))]; assert got==['Ace Plumbing'],got
t=datetime.date(2027,1,5)
base=dict(name='Ace & Sons',trade='hvac_service',city='Tulsa',state='OK',phone='+19185550142',website='http://www.ace.example/',status='dead',reason='x')
mk=lambda i,**k:{**base,'phone':f'+1918555{i:04d}','name':f'B{i}','website':f'http://b{i}.example',**k}
o.save('c.csv',[mk(1),mk(2),mk(3,status='ok'),mk(4,status='unknown'),mk(5,status='parked')],['name','trade','city','state','phone','website','status','reason'])
o.save('do-not-contact.csv',[{'email':'no@b9.example','phone':'','website':'https://b2.example/x'}],['email','phone','website'])
o.queue('c.csv'); o.queue('c.csv'); q=o.rows(o.W/'review.csv'); assert [r['name'] for r in q]==['B1','B5'],q
good=dict(confirmed_down_on='2027-01-05',still_in_business_proof='review Dec 2026',email='a@b.example',email_source='https://x.example')
o.save(o.W/'review.csv',[{**base,**good},mk(6,**{**good,'confirmed_down_on':'2027-01-04'}),mk(7,**{**good,'email_source':''}),mk(8,**{**good,'still_in_business_proof':' '}),mk(9,**{**good,'email':'NO@b9.example'}),mk(10,**good,result='replied'),mk(11,**{**good,'status':'moved'})],o.COLS)
o.drafts(t); d=o.rows(o.W/'drafts-2027-01-05.csv'); assert [x['name'] for x in d]==['Ace & Sons'],d
assert "didn't open" in d[0]['subject']; assert 'for-sale' in o.body({**base,'status':'parked'},t) and "didn't open" not in o.body({**base,'status':'parked'},t)
assert 'unsubscribe' in d[0]['body'] and '1401 Doug Baker' in d[0]['body'] and '$299' in d[0]['body']; print('LINK',d[0]['preview'])
`);
  const r = run("python3", [py], d); assert.equal(r.code, 0, r.out); const f = fromHash(new URL(r.out.match(/LINK (\S+)/)[1]).hash); assert.equal(f.name, "Ace & Sons"); assert.equal(f.trade, "hvac"); assert.equal(phoneParts(f.phone).text, "(918) 555-0142");
});
