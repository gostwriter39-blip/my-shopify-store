# Deploy handoff: audit.getresolve.store

One website for both services: the $300 Google listing audit (already live) and the new $299 Website Back Online. It replaces the current live site and keeps every existing page, form and payment link. Everything is built, so there's no build step.

## Rules
1. Run a **draft deploy first**. Show Jack the draft link and wait for a clear yes before production.
2. **Deploy with the Netlify CLI from this folder.** Don't drag and drop the `site` folder or a zip. The website checker is a server function, and drag and drop would leave it out.
3. Don't start Netlify Agent Runner jobs. A production deploy uses 15 of the 300 free monthly credits, and running out pauses the site. Aim for one production deploy.
4. Don't change the wording, prices, form names or payment links.
5. Don't email or call any business.

## What's here
| Path | What it is |
| --- | --- |
| `site/` | The whole website. This is what gets published. |
| `netlify/functions/site-check/` | The free website checker, at `/api/site-check`. No keys or environment variables needed. |
| `netlify.toml` | Tells Netlify where those two folders are. |
| `tools/smoke.mjs` | Checks a deployed copy. |

Needs Node 20 or newer, and access to Jack's Netlify account. Project: `resolve-visibility-audit`, id `fe41be70-97cd-42c6-b149-aec47885522d`.

## This deploy
Phase 2: the site goes nationwide, for every home-service trade. It also includes the search update that was held back.

- Wording: all 50 states and all home-service trades on every page. The Alabama and Tulsa pages stay as local pages.
- Page builder: 11 trades with their own drawings, plus "another home service" where the owner types the trade.
- License number: a question on the order form and the builder, shown at the bottom of the finished page.
- New page `/play/`: a 30-second game and a state map. Both are also on the home page, and the game is on `/back-online/`.
- Share buttons on every page: Facebook, Instagram, text, email and copy link. They load nothing from those companies.
- Prices, payment links, form names and the page titles of the older pages didn't change. The home page title did.

The `back-online-details` form has three new fields: `state`, `trade` and `license`. Netlify picks them up by itself on deploy. Check they show under Forms after the test entry.

### Social pages
In `site/assets/back-online/config.js`, `RESOLVE_SOCIAL` has empty spots for the Facebook, Instagram and X addresses. Only add addresses Jack gives you. The X share button is off until `shareOnX` is `true`.

## Deploy
```
npx netlify-cli login
npx netlify-cli deploy --site fe41be70-97cd-42c6-b149-aec47885522d
node tools/smoke.mjs https://<the draft address it prints>
```
The deploy output must list one function, `site-check`. Every smoke line must say `ok`.

## Check the draft by hand, at phone size
- [ ] Checker: `github.com` opens, a made-up address doesn't, and `expired.badssl.com` gives a security warning.
- [ ] Page builder: type a name, change the trade, then scan the QR code with a real phone.
- [ ] Every "Get back online" and care plan button goes where it should. Don't pay.
- [ ] The $300 audit button still opens its Stripe page.
- [ ] The chat window opens on the home page.
- [ ] On a real phone: play House Call once, then tap Instagram on the score screen. The picture should reach the phone's share menu.
- [ ] The state map changes when you tap a state and pick a trade.
- [ ] "Pause motion" in the footer stops everything that moves.
- [ ] The chat bubble doesn't cover the game's buttons.
- [ ] With Jack's OK, send one test entry through each of the four forms and confirm it in Netlify under Forms: `listing-check`, `consultation`, `back-online-request`, `back-online-details`.

## Go live, only after Jack says yes
```
npx netlify-cli deploy --prod --site fe41be70-97cd-42c6-b149-aec47885522d
node tools/smoke.mjs https://audit.getresolve.store
```
Then Jack submits `https://audit.getresolve.store/sitemap.xml` again in Google Search Console and requests indexing for the home page, `/back-online/`, `/website-check/` and `/play/`. Before the deploy, he should export the last 3 months of the Performance report, so there's a "before" to compare with.

## If something breaks
In Netlify, open Deploys, pick the last good deploy from before this one, and choose Publish deploy. That puts the old site back.

## For later edits
- The last rule in `site/assets/site.css` makes the menu fit small laptops. Add it back if the CSS is ever rebuilt.
- The chat window stays on the home page only, as before, because the privacy page says so.
