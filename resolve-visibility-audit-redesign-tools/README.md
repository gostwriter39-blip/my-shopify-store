# Audit site tools

The site that gets deployed is `../resolve-visibility-audit-redesign/`. Nothing in this folder is deployed.

## Why there is a build step

The Stitch design loaded Tailwind through its Play CDN script, which Tailwind documents as development-only: it generates the CSS inside the visitor's browser and blocks the first paint. `assets/site.css` is the same CSS, compiled ahead of time (24 KB). The Material Symbols icon font and Inter are also hosted in `assets/fonts/` (5 KB and 48 KB) instead of loaded from Google.

## When to rebuild the CSS

Rebuild after you add or change Tailwind classes in any HTML file. A class that is not in `site.css` gets no styling.

    cd resolve-visibility-audit-redesign-tools
    npm install
    npm run build:css

## Two things not to undo

1. `index.html` has `data-netlify="true" netlify-honeypot="bot-field"` on both forms. Netlify removes those attributes from the HTML it serves, so never copy the live page's HTML back in as the new source: a redeploy would stop registering the `listing-check` and `consultation` forms and new submissions would fail.
2. New icons must be added to the icon font subset in `assets/fonts/material-symbols-subset.woff2`. It holds only the 13 icons the pages use: arrow_back, arrow_forward, call, check, check_circle, close, expand_more, fact_check, mail, menu, person, screenshot_monitor, search.
