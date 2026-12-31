// Opens one homepage the way a customer's phone would and explains what happened.
// No packages. Never connects to a private address (see isPublic).
import http from "node:http";
import https from "node:https";
import net from "node:net";
import dns from "node:dns/promises";

const MAX_BODY = 400_000, MAX_HOPS = 6, HOP_MS = 6_000, TOTAL_MS = 14_000;
const PARKED = /domain (is |name is )?(for sale|has expired|expired)|buy this domain|this domain (may be|is) for sale|parked (free|domain)|sedoparking|hugedomains\.com|afternic\.com|dan\.com\/buy|location(\.href)?\s*=\s*["']\/lander/i;
const PLACEHOLDER = /account (has been )?suspended|site is currently unavailable|website (is )?(offline|expired)|under construction|coming soon|it works!|default web (site )?page|welcome to nginx/i;
const SOCIAL = new Set(["facebook.com", "instagram.com", "linktr.ee", "yelp.com", "google.com", "nextdoor.com", "tiktok.com"]);
const CERT = /^(CERT_|ERR_TLS_CERT|DEPTH_ZERO|SELF_SIGNED|UNABLE_TO_(VERIFY|GET)|HOSTNAME_MISMATCH)/;

const blocked = new net.BlockList();
for (const [a, p] of [["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8], ["169.254.0.0", 16], ["172.16.0.0", 12], ["192.0.0.0", 24], ["192.0.2.0", 24], ["192.88.99.0", 24], ["192.168.0.0", 16], ["198.18.0.0", 15], ["198.51.100.0", 24], ["203.0.113.0", 24], ["224.0.0.0", 3]]) blocked.addSubnet(a, p, "ipv4");
export const isPublic = (ip) => net.isIPv4(ip) && !blocked.check(ip, "ipv4"); // IPv4 only, on purpose

export const root = (h) => {
  const p = String(h || "").toLowerCase().replace(/^www\./, "").split(".");
  const two = p.slice(-2).join(".");
  return /^(co|com|org|net|gov|ac)\.[a-z]{2}$/.test(two) ? p.slice(-3).join(".") : two;
};

export class BadInput extends Error {}

export function readAddress(raw) {
  let s = String(raw ?? "").trim();
  if (!s) throw new BadInput("Type your website address first.");
  if (s.length > 300) throw new BadInput("That address is too long.");
  if (/^[^\s/@]+@[^\s/@]+$/.test(s)) throw new BadInput("That looks like an email address. Type the website, like yourcompany.com.");
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(s)) s = "https://" + s;
  let u;
  try { u = new URL(s); } catch { throw new BadInput("That doesn't look like a website address. Try yourcompany.com."); }
  checkUrl(u);
  return { host: u.hostname, path: u.pathname || "/" };
}

function checkUrl(u) {
  if (!/^https?:$/.test(u.protocol)) throw new BadInput("Only normal website addresses can be checked.");
  if (u.username || u.password || u.port) throw new BadInput("Use the plain address, without a port or login.");
  const h = u.hostname;
  if (net.isIP(h.replace(/^\[|\]$/g, "")) || !/^[a-z0-9.-]+\.[a-z0-9-]{2,}$/i.test(h) || /\.(local|internal|localhost|lan|home|arpa|test|onion)$/i.test(h))
    throw new BadInput("That doesn't look like a public website address. Try yourcompany.com.");
}

function fail(code) { return Object.assign(new Error(code), { code }); }

async function hop(u, o) {
  let ips;
  try { ips = (await o.lookup(u.hostname)).map((a) => a.address); }
  catch (e) {
    if (!["ENOTFOUND", "ENODATA"].includes(e.code)) throw fail("DNS_UNSURE");
    throw fail(await o.hasV6(u.hostname) ? "V6_ONLY" : "NO_DNS"); // we only connect over IPv4, so an IPv6-only site isn't "dead"
  }
  if (!ips.length) throw fail("NO_DNS");
  if (!ips.every(o.allow)) throw fail("PRIVATE");           // one private answer is enough to refuse
  const ip = ips[0], tls = u.protocol === "https:";
  return new Promise((done, bad) => {
    const req = (tls ? https : http).request({
      host: u.hostname, servername: u.hostname, path: u.pathname + u.search, method: "GET", agent: false,
      port: tls ? o.ports.https : o.ports.http, ca: o.ca,
      lookup: (_h, opt, cb) => opt?.all ? cb(null, [{ address: ip, family: 4 }]) : cb(null, ip, 4), // pinned: no second DNS answer
      headers: { "user-agent": "Mozilla/5.0 (compatible; ResolveSiteCheck/1.0; +https://audit.getresolve.store/website-check/)", accept: "text/html,*/*;q=0.5", "accept-encoding": "identity" },
    }, (res) => {
      const cert = tls ? res.socket.getPeerCertificate() : null;
      const chunks = []; let size = 0;
      const end = () => { clearTimeout(t); done({ status: res.statusCode, location: res.headers.location, body: Buffer.concat(chunks).toString("utf8"), certEnds: cert?.valid_to ? new Date(cert.valid_to) : null }); };
      res.on("data", (c) => { chunks.push(c); size += c.length; if (size > MAX_BODY) { end(); res.destroy(); } });
      res.on("end", end); res.on("error", () => size ? end() : (clearTimeout(t), bad(fail("RESET"))));
    });
    const t = setTimeout(() => req.destroy(fail("SLOW")), Math.max(500, Math.min(o.hopMs, o.deadline - Date.now())));
    req.on("error", (e) => { clearTimeout(t); bad(e); });
    req.end();
  });
}

// Old sites often forward people with a tag in the page instead of a real redirect.
function refresh(body) {
  const tag = body.slice(0, 20_000).replace(/<(script|noscript)[\s\S]*?<\/\1>|<!--[\s\S]*?-->/gi, "").match(/<meta[^>]+http-equiv\s*=\s*["']?refresh[^>]*>/i)?.[0];
  return tag?.match(/content\s*=\s*["']?\s*[0-5]\s*[;,]\s*url\s*=\s*['"]?([^"'>\s]+)/i)?.[1]?.replace(/&amp;/g, "&");
}
const hasV6 = (h) => Promise.race([dns.resolve6(h).then((a) => a.length > 0, () => false), new Promise((r) => setTimeout(r, 1500, false).unref())]);

async function open(start, o) {
  const t0 = Date.now(); let u = new URL(start), hops = 0;
  try {
    for (;;) {
      const r = await hop(u, o);
      if (r.status >= 300 && r.status < 400 && r.location) {
        if (++hops > MAX_HOPS) return { error: "LOOP", url: u };
        const next = new URL(r.location, u); checkUrl(next); u = next;
        if (SOCIAL.has(root(u.hostname))) return { status: 200, body: "", url: u, ms: Date.now() - t0 }; // no need to open it
        continue;
      }
      const meta = r.status < 300 && refresh(r.body);
      if (meta) { if (++hops > MAX_HOPS) return { error: "LOOP", url: u }; const next = new URL(meta, u); checkUrl(next); if (next.href !== u.href) { u = next; if (SOCIAL.has(root(u.hostname))) return { status: 200, body: "", url: u, ms: Date.now() - t0 }; continue; } }
      return { ...r, url: u, ms: Date.now() - t0 };
    }
  } catch (e) {
    const code = e instanceof BadInput ? "BAD_REDIRECT" : e.code || "FAILED";
    return { error: CERT.test(code) ? "CERT" : code, url: u, ms: Date.now() - t0 };
  }
}

const S = (id, state, label, detail) => ({ id, state, label, detail });
const swap = (h) => h.startsWith("www.") ? h.slice(4) : "www." + h;
const days = (d) => Math.floor((d - Date.now()) / 864e5);

export async function inspect(raw, opts = {}) {
  const o = { lookup: (h) => dns.lookup(h, { all: true, family: 4 }), hasV6, allow: isPublic, ports: { http: 80, https: 443 }, hopMs: HOP_MS, ...opts };
  o.deadline = Date.now() + (opts.totalMs || TOTAL_MS);
  const { host, path } = readAddress(raw);
  const out = (status, steps, extra = {}) => ({ status, host, checkedAt: new Date().toISOString(), steps, ...extra });

  if (SOCIAL.has(root(host))) return out("social", [S("own", "warn", "Your own website", "This address is a social or listing page, not a site you control.")]);

  let r = await open(`https://${host}${path}`, o), tls = r, viaHttp = false;
  if (["ECONNREFUSED", "ECONNRESET", "RESET", "SLOW", "EPROTO", "CERT", "EHOSTUNREACH", "ENETUNREACH"].includes(r.error) || /SSL/.test(r.error || "")) {
    const h = await open(`http://${host}${path}`, o);
    if (!h.error) { r = h; viaHttp = true; }
    else if (r.error !== "CERT") r = h.error === "SLOW" || r.error === "SLOW" ? { ...h, error: "SLOW" } : h;
  }

  // The most common hidden fault: one of yourcompany.com / www.yourcompany.com works and the other doesn't.
  if (r.error && r.error !== "PRIVATE" && r.error !== "CERT" && (host.startsWith("www.") || root(host) === host)) {
    const other = await open(`https://${swap(host)}/`, o);
    if (!other.error && other.status < 400 && !PARKED.test(other.body)) return out("half", [
      S("typed", "fail", host, "Does not open."),
      S("other", "pass", swap(host), "Opens normally."),
    ], { works: swap(host) });
  }

  if (r.error === "PRIVATE") return out("dead", [S("dns", "fail", "Address leads somewhere", "The address points to a private network, so the public can't reach it.")]);
  if (r.error === "NO_DNS") return out("dead", [
    S("dns", "fail", "Address leads somewhere", "The address leads nowhere. The domain may have expired, or its settings were removed."),
    S("answer", "skip", "Website answers", "Couldn't test this."), S("secure", "skip", "Secure connection", "Couldn't test this."), S("phone", "skip", "Built for phones", "Couldn't test this.")], { why: "NO_DNS" });
  if (["DNS_UNSURE", "BAD_REDIRECT", "V6_ONLY", "RESET", "ECONNRESET"].includes(r.error)) return out("unsure", [S("answer", "unsure", "Website answers", "Our test couldn't finish. Open it on your phone with Wi-Fi off to be sure.")]);
  if (r.error === "CERT") return out("insecure", [
    S("dns", "pass", "Address leads somewhere", "The address leads to a server."),
    S("secure", "fail", "Secure connection", "The security certificate is expired or wrong, so browsers show a full-page warning."),
  ], { why: "CERT" });
  if (r.error) return out("dead", [
    S("dns", "pass", "Address leads somewhere", "The address is registered and leads to a server."),
    S("answer", "fail", "Website answers", r.error === "SLOW" ? "The server didn't answer in time." : r.error === "LOOP" ? "The site keeps redirecting in a circle and never opens." : "The server refused the connection."),
  ], { why: r.error });

  const steps = [S("dns", "pass", "Address leads somewhere", "The address leads to a server.")];
  if ([401, 403, 429, 503].includes(r.status)) return out("unsure", [...steps, S("answer", "unsure", "Website answers", `It answered with code ${r.status}. It may be blocking automated checks, so open it on your phone to be sure.`)]);
  if (r.status >= 400) return out("dead", [...steps, S("answer", "fail", "Website answers", r.status === 404 ? "The server says the page doesn't exist (error 404)." : `The server returned an error (${r.status}).`)], { why: "HTTP_" + r.status });

  const words = r.body.replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ").replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length;
  const landed = r.url.hostname;
  if (PARKED.test(r.body) && words < 600) return out("parked", [...steps, S("answer", "fail", "Shows your business", "It opens a for-sale or parking page instead of your website.")]);
  if (PLACEHOLDER.test(r.body) && words < 250) return out("placeholder", [...steps, S("answer", "fail", "Shows your business", "It opens a placeholder, not a finished website.")]);
  if (!words && !/<(script|img|iframe|frame|svg|canvas|object|video|embed)\b/i.test(r.body) && root(landed) === root(host)) return out("placeholder", [...steps, S("answer", "fail", "Shows your business", "It opens a blank page.")]);
  if (root(landed) !== root(host)) return out(SOCIAL.has(root(landed)) ? "social" : "moved", [...steps, S("answer", "warn", "Stays on your address", `It sends visitors to ${landed}.`)], { landed });

  steps.push(S("answer", "pass", "Website answers", `It opened from our server in ${(r.ms / 1000).toFixed(1)} seconds.`));
  const secure = r.url.protocol === "https:", left = r.certEnds ? days(r.certEnds) : null;
  const slowTls = viaHttp && tls.error === "SLOW";
  if (slowTls) steps.push(S("secure", "unsure", "Secure connection", "The secure version didn't answer our test in time. Open it on your phone to be sure."));
  else if (viaHttp && tls.error === "CERT") steps.push(S("secure", "fail", "Secure connection", "The security certificate is expired or wrong, so browsers show a full-page warning."));
  else if (!secure) steps.push(S("secure", "fail", "Secure connection", "There's no secure version, so browsers label it Not Secure."));
  else if (left !== null && left < 10) steps.push(S("secure", "warn", "Secure connection", `Secure today, but the certificate ends in ${left} day${left === 1 ? "" : "s"}. Most renew by themselves. Check that yours does.`));
  else steps.push(S("secure", "pass", "Secure connection", "Visitors get a normal secure connection."));
  const mobile = /<meta[^>]+name\s*=\s*["']?viewport/i.test(r.body), call = /href\s*=\s*["']?tel:/i.test(r.body);
  steps.push(mobile ? S("phone", "pass", "Built for phones", "The page is set up to fit a phone screen.") : S("phone", "fail", "Built for phones", "The page isn't set up for phones, so text will look tiny."));
  // Script-built pages may add the button later, so a miss is a caution and not a failure.
  steps.push(call ? S("call", "pass", "Tap to call", "Customers can tap your number to call.") : S("call", "warn", "Tap to call", "We didn't find a tap-to-call number in the page code."));
  // Some customers type www and some don't. Only a certain failure is worth mentioning.
  if (secure && mobile && (host.startsWith("www.") || root(host) === host)) {
    const other = await open(`https://${swap(host)}/`, o);
    if (["NO_DNS", "CERT"].includes(other.error)) steps.push(S("both", "warn", "Works with and without www", `${swap(host)} ${other.error === "CERT" ? "shows a security warning" : "leads nowhere"}. It's usually one setting at your domain or hosting company.`));
    else if (!other.error && other.status < 400) steps.push(S("both", "pass", "Works with and without www", `${swap(host)} opens too.`));
  }
  if (slowTls) return out("unsure", steps, { ms: r.ms });
  return out(!secure || (viaHttp && tls.error === "CERT") ? "insecure" : !mobile ? "not_mobile" : "ok", steps, { ms: r.ms });
}
