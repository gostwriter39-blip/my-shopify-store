# Resolve: Website Back Online

Adds a $299 website service to audit.getresolve.store. Read START-HERE.md for the install steps.

## Rules that never bend
1. Don't publish anything that names a real business until its owner says yes. Private preview links (`/your-page/#...`) aren't published, because the details stay in the link.
2. Never tell an owner their site is down unless Jack opened it on his own phone that day.
3. Every fact on a finished page needs a source in `clients/<name>.json`. No invented reviews, licenses, years or photos.
4. Don't copy a business's old website.
5. Never send a message. Scripts only write drafts. Jack approves each exact batch first.
6. Contact is by email only. The live terms page promises no outreach by phone.
7. Anyone who opts out goes in `do-not-contact.csv` (columns: email, phone, website) and stays there.
8. Show a preview and wait for Jack's yes before every production deploy.
9. Don't start Netlify Agent Runner jobs. They use the same free credits that keep the live site up.

## Commands
| Job | Command |
| --- | --- |
| Tests | `node --test tests/*.test.mjs` (needs openssl, and duckdb for the lead test) |
| See the pages locally | `node tests/serve.mjs 8080` |
| Rebuild service pages after editing `src/pages.mjs` | `node src/pages.mjs` |
| Pull leads | `python3 pipeline/leads.py AL` (or OK) |
| Check their sites | `python3 pipeline/check.py work/leads-AL.csv work/checked-AL.csv` |
| Add broken ones to the review list | `python3 pipeline/outreach.py queue work/checked-AL.csv` |
| Write email drafts | `python3 pipeline/outreach.py drafts` |
| Build a client's finished site | `node tools/make-site.mjs clients/<name>.json` |
| Add photos to a client's site | Put them in `clients/<name>-photos/` and list them in the JSON: `"photos": {"value": [{"file": "job-1.jpg", "alt": "New water heater in a garage"}], "source": "emailed by the owner, Jan 5"}` |
| Weekly care-plan check | `node tools/care.mjs` (addresses in `clients/care.txt`) |
| Prove the old site is intact | `node tools/verify.mjs <original> <project>/site` |

## Where things are
- `site/` new pages. `src/pages.mjs` writes them, so edit that file and not the HTML.
- `site/assets/back-online/client-page.js` is the contractor page design. The on-screen builder, preview links and finished sites all use it.
- Each trade's services, drawing (`LIT`) and "Before you call" tips are at the top of that file. The tips are general advice, so the owner must approve them along with the rest of the page.
- `site/assets/back-online/qr.js` makes the QR code in the browser. Don't swap it for a QR website, because that would send a private preview link to a stranger.
- `site/assets/back-online/bo.js` holds the words people see after a check (`V`), the phone drawings (`SCENE`) and the do-it-yourself steps (`TRY`).
- `site/assets/back-online/config.js` holds the two Stripe links and the social page addresses. Paste a Facebook, Instagram or X address there and a "Follow us" link appears in every footer. `shareOnX: true` adds an X share button.
- `share.js` makes the share buttons, the Instagram picture and the confetti. `game.js` is House Call. `map.js` is the state map, with its Census numbers inside. `fun.css` styles all three. None of them load anything from another website.
- `netlify/functions/site-check/` opens addresses that strangers type. Keep the private-address block, the pinned address, the size and time limits, and the rate limit.

## Hosting client sites
Put each paid client site on Cloudflare Pages, one project per client, not on this Netlify account. If the Netlify free credits run out, every site on the account is paused together.
