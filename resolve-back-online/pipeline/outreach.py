"""Turn checked sites into a review list, then into email DRAFTS. This script never sends anything.
python3 pipeline/outreach.py queue work/checked-AL.csv   -> adds new broken sites to work/review.csv
python3 pipeline/outreach.py drafts                      -> work/drafts-<today>.csv for rows you confirmed today"""
import csv, datetime, pathlib, re, sys
from urllib.parse import urlencode
W = pathlib.Path("work"); SITE = "https://audit.getresolve.store/your-page/"
FIRST = ["dead", "parked", "suspended", "moved"]
COLS = ["name", "trade", "city", "state", "phone", "website", "status", "reason", "confirmed_down_on", "still_in_business_proof", "email", "email_source", "result"]
def rows(p): return list(csv.DictReader(open(p, newline="", encoding="utf-8"))) if pathlib.Path(p).exists() else []
def save(p, data, cols):
    with open(p, "w", newline="", encoding="utf-8") as f: w = csv.DictWriter(f, cols, extrasaction="ignore"); w.writeheader(); w.writerows(data)
def digits(s): return re.sub(r"\D", "", s or "")[-10:]
def host(s): return re.sub(r"^(https?://)?(www\.)?", "", (s or "").lower()).split("/")[0]
def stop():
    out = set()
    for r in rows("do-not-contact.csv"):
        for k, f in (("email", lambda v: v.strip().lower()), ("phone", digits), ("website", host)):
            v = f(r.get(k) or "")
            if v: out.add(v)
    return out
def blocked(r, no): return bool({(r.get("email") or "").strip().lower(), digits(r.get("phone")), host(r.get("website"))} & no)
def trade(t):
    t = (t or "").lower()
    for k, p in (("hvac", "hvac|heat|air_cond|furnace"), ("plumbing", "plumb"), ("electrical", "electric"), ("roofing", "roof"), ("landscaping", "landscap|lawn")):
        if re.search(p, t): return k
    return "general"
def link(r): return SITE + "#" + urlencode({k: v for k, v in (("n", r["name"][:60]), ("t", trade(r["trade"])), ("c", r["city"][:40]), ("s", r["state"][:20]), ("p", r["phone"][:24])) if v})
def queue(src):
    old, no = rows(W / "review.csv"), stop(); have = {digits(r["phone"]) for r in old}
    new = [r for r in rows(src) if r["status"] in FIRST and digits(r["phone"]) not in have and not blocked(r, no)]
    new.sort(key=lambda r: FIRST.index(r["status"])); save(W / "review.csv", old + new, COLS)
    print(f"Added {len(new)} to work/review.csv. For each one: open the site on your phone, then fill in confirmed_down_on (today, YYYY-MM-DD), still_in_business_proof, email and email_source.")
# What the owner reads has to match what Jack saw, so each status has its own words.
SAW = {"dead": ("Your website didn't open on my phone", "it didn't open"), "parked": ("Your website shows a for-sale page", "it showed a for-sale or parking page instead of your business"), "suspended": ("Your website shows a placeholder page", "it showed a placeholder page instead of your business")}
def body(r, today):
    return f"""Hi,

I'm Jack with Resolve Enterprises in Birmingham. I tried the website listed for {r['name']} on my phone today, {today:%B} {today.day}, and {SAW[r['status']][1]}: {host(r['website'])}

You may already know. If not, it's worth checking, because customers who tap it may see the same thing.

I replace broken contractor websites, so I drafted a simple one-page version to show you:
{link(r)}

It's only a preview and isn't published anywhere. I filled in common services for your trade, so some details may be wrong. If you'd like it live, it's $299 once and the page is yours. If you've got it handled, there's no need to reply.

Jack Jhonson
Resolve Enterprises
1401 Doug Baker Blvd Ste 107 #757, Birmingham, AL 35242
audit@getresolve.store

This is an offer for a paid service. Reply "unsubscribe" and I won't email you again."""
def drafts(today=None):
    today = today or datetime.date.today(); no = stop(); ready, held = [], []
    for r in rows(W / "review.csv"):
        if r.get("result"): continue
        why = "on the do-not-contact list" if blocked(r, no) else "site not confirmed down today" if r["confirmed_down_on"] != today.isoformat() else "no proof it's still in business" if not r["still_in_business_proof"].strip() else "no valid email" if not re.fullmatch(r"[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}", r["email"].strip()) else "no link showing where the email came from" if not r["email_source"].startswith("http") else "lands on another website, so write this one by hand" if r["status"] not in SAW else ""
        (held if why else ready).append({**r, "why": why, "to": r["email"].strip(), "subject": SAW.get(r["status"], SAW["dead"])[0], "body": "" if why else body(r, today), "preview": link(r)})
    p = W / f"drafts-{today}.csv"; save(p, ready, ["to", "name", "subject", "body", "preview", "email_source"])
    print(f"{len(ready)} drafts in {p}. Nothing was sent. Read each one and approve the batch before anyone sends it.")
    for r in held: print("held:", r["name"], "-", r["why"])
if __name__ == "__main__":
    W.mkdir(exist_ok=True)
    if sys.argv[1:2] == ["queue"] and len(sys.argv) == 3: queue(sys.argv[2])
    elif sys.argv[1:] == ["drafts"]: drafts()
    else: sys.exit(__doc__)
