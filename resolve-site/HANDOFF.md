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
The site is already live. This version adds motion: a phone on the home page that plays both services, a turning logo, moving buy buttons and sections that glide in. Two new files run it, `site/assets/back-online/motion.css` and `motion.js`, and every page now loads them.

Also check on the draft, on a real phone:
- [ ] The home page phone moves through its four screens by itself.
- [ ] "Pause motion" under that phone, and in the footer, stops everything.
- [ ] Scrolling the home page quickly to the bottom leaves no blank sections.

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
- [ ] With Jack's OK, send one test entry through each of the four forms and confirm it in Netlify under Forms: `listing-check`, `consultation`, `back-online-request`, `back-online-details`.

## Go live, only after Jack says yes
```
npx netlify-cli deploy --prod --site fe41be70-97cd-42c6-b149-aec47885522d
node tools/smoke.mjs https://audit.getresolve.store
```
Then submit `https://audit.getresolve.store/sitemap.xml` again in Google Search Console, if Jack uses it.

## If something breaks
In Netlify, open Deploys, pick the last good deploy from before this one, and choose Publish deploy. That puts the old site back.

## For later edits
- The last rule in `site/assets/site.css` makes the menu fit small laptops. Add it back if the CSS is ever rebuilt.
- The chat window stays on the home page only, as before, because the privacy page says so.
