"""Sort each listed website into one status. One GET per homepage, one retry."""
import asyncio, csv, re, sys
from urllib.parse import urlparse
import httpx

PARKED = re.compile(r"domain (is )?(for sale|has expired|expired)|buy this domain|parked (free|domain)|sedoparking|hugedomains|afternic|location(\.href)?\s*=\s*[\"']/lander", re.I)
EMPTY = re.compile(r"account (has been )?suspended|site is currently unavailable|website (is )?(offline|expired)|under construction|coming soon|it works!", re.I)
SOCIAL = {"facebook.com", "instagram.com", "linktr.ee", "yelp.com", "google.com", "nextdoor.com", "tiktok.com"}

def root(host):
    return ".".join((host or "").lower().removeprefix("www.").split(".")[-2:])

async def look(client, url):
    if "://" not in url: url = "http://" + url
    try: home = root(urlparse(url).hostname)
    except ValueError: return "unknown", "unreadable address"
    if home in SOCIAL: return "social", "listing points to a social page"
    try:
        r = await client.get(url)
    except httpx.ConnectError as e:
        m = str(e).lower()
        if "certificate" in m or "ssl" in m: return "insecure", "certificate error"
        return "dead", "domain or server not found"
    except httpx.HTTPError as e:
        return "retry", type(e).__name__
    except (httpx.InvalidURL, ValueError):
        return "unknown", "unreadable address"
    words = len(re.sub(r"<[^>]+>", " ", r.text[:200_000]).split())
    if r.status_code in (403, 429, 503): return "unknown", f"HTTP {r.status_code}, maybe bot protection"
    if r.status_code >= 400: return "dead", f"HTTP {r.status_code}"
    if PARKED.search(r.text[:200_000]) and words < 600: return "parked", "for-sale or parking page"
    if EMPTY.search(r.text[:200_000]) and words < 250: return "suspended", "placeholder page"
    if root(r.url.host) != home: return "moved", f"lands on {r.url.host}"
    if r.url.scheme == "http": return "insecure", "no HTTPS"
    if not re.search(r"<meta[^>]+name\s*=\s*[\"']?viewport", r.text, re.I): return "not_mobile", "not built for phones"
    return "ok", ""

async def main(src, dst):
    rows, gate = list(csv.DictReader(open(src))), asyncio.Semaphore(20)
    if not rows: sys.exit("No rows in " + src)
    async with httpx.AsyncClient(follow_redirects=True, timeout=12, headers={"User-Agent": "Mozilla/5.0 (site status check)"}) as client:
        async def go(row):
            async with gate:
                status, why = await look(client, row["website"])
                if status == "retry":
                    await asyncio.sleep(2)
                    status, why = await look(client, row["website"])
                row["status"], row["reason"] = ("dead" if status == "retry" else status), why
        await asyncio.gather(*map(go, rows))
    with open(dst, "w", newline="") as f:
        out = csv.DictWriter(f, rows[0].keys()); out.writeheader(); out.writerows(rows)

asyncio.run(main(sys.argv[1], sys.argv[2]))
