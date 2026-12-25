# Maya portfolio

The static site for **Maya Da Goat**. Run `npm start` and open `http://127.0.0.1:4173` (Ctrl+C to stop), or serve this directory over HTTP; there is no build step or runtime dependency. The GitHub Pages root and the 15 individual `mods/<slug>/` routes can be deployed as-is. Opening `index.html` via `file://` does not support its ES modules.

## Content and attribution

- `js/content.js` is the curated personal catalog. Download counts use saved values when public listing APIs are unavailable, and the page labels their source. AFKZ Studios discoveries appear in a **separate** list; they do not change the personal total.
- `js/versions.js` records loader/version pairs per published file rather than assuming every loader supports every version. `npm run refresh:catalog` refreshes known listings and share pages from their public release APIs. Review generated changes before publishing.
- `js/gallery.js` lists published screenshots. A project without public screenshots has no screenshot viewer.
- The GitHub chart is the aggregate SVG already published in the owner's public profile repository. No token, private repository name, or private commit detail is queried or embedded.
- The character uses the supplied skin atlas; artwork and fonts remain in `assets/`. The character and landscape remain usable with reduced motion.

## Local checks

Use Node 22+ and a locally installed Chrome (or set `CHROMIUM_CHANNEL=msedge`). Run `npm ci`, then `npm run build:cards` to regenerate the homepage and 15 local 1200×630 social preview JPEGs. Run `npm test` for the desktop and touch-layout flow, including blocked external services. Run `npm test -- --live` separately to exercise public catalog, gallery and activity services. The checks open a temporary loopback server and disposable headless browser, then close both. Screenshots go into the ignored `.qa/` folder. No upload or deployment is performed.
