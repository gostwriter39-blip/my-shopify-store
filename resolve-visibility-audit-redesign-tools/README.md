# Audit site tools

The site that gets deployed is `../resolve-visibility-audit-redesign/`. Nothing in this folder is deployed.

## Why there is a build step

The Stitch design loaded Tailwind through its Play CDN script, which Tailwind documents as development-only: it generates the CSS inside the visitor's browser and blocks the first paint. `assets/site.css` is the same CSS, compiled ahead of time (25 KB). The Material Symbols icon font and Inter are also hosted in `assets/fonts/` (5 KB and 48 KB) instead of loaded from Google.

## When to rebuild the CSS

Rebuild after you add or change Tailwind classes in any HTML file. A class that is not in `site.css` gets no styling.

    cd resolve-visibility-audit-redesign-tools
    npm install
    npm run build:css

## Things not to undo

1. `index.html` has `data-netlify="true" netlify-honeypot="bot-field"` on both forms. Netlify removes those attributes from the HTML it serves, so never copy the live page's HTML back in as the new source: a redeploy would stop registering the `listing-check` and `consultation` forms and new submissions would fail.
2. New icons must be added to the icon font subset in `assets/fonts/material-symbols-subset.woff2`. It holds only the 13 icons the pages use: arrow_back, arrow_forward, call, check, check_circle, close, expand_more, fact_check, mail, menu, person, screenshot_monitor, search.
3. Both forms that post to Netlify exist on the home page. The `listing-check` form also exists on `/free-listing-check/`. Netlify merges forms with the same name, so keep the field names identical on both. Each form carries five hidden source fields (`form_page`, `landing_page`, `came_from`, `campaign_tag`, `utm`) that `assets/site.v6.js` fills in.
4. `_headers` tells browsers to keep `/images/*`, `/assets/fonts/*` and `/assets/site.v6.js` for a year. To change one of those files, save it under a new file name and point the HTML at the new name (the hero picture is `service-van-owner-v6.webp`; if you change the script, name it `site.v7.js` and update the `<script>` tag on every page). Reusing the old name means returning visitors keep seeing the old file.

## Tagging links to measure what works

Add `?c=<short-tag>` to any link you send, for example `https://audit.getresolve.store/free-listing-check/?c=tulsa-email-1`. Letters, digits, dash and underscore only. The tag travels with the visit, is saved on each form entry in Netlify, and rides on the Stripe link as the payment's `client_reference_id`. No cookies and no analytics scripts are used.

The script file is also scanned by Tailwind, so a class that only appears in `assets/site.v6.js` still gets compiled.
