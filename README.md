# SOBHA ParQ City — website

Static site for **SOBHA ParQ City** (North Bengaluru, Hennur–Bagalur Road).

Captured from the live deployment at `https://sobha-parq-city.vercel.app/` on 2026-12-12.

## Structure

```
index.html              Home page
disclaimer/index.html   Disclaimer page
privacy-policy/index.html  Privacy policy page
assets/site.css         Styles
assets/site.js          Scripts
brand/                  Logos (webp)
img/                    Imagery (hero, sections, floor plans, OG image)
favicon.svg
```

Paths are root-relative, so the site serves as-is from any static host (Vercel, Netlify, GitHub Pages at a root domain, etc.).

## External dependencies (loaded at runtime, not vendored)

- Google Fonts — Source Serif 4, Figtree
- Google Tag Manager / gtag — `AW-18543741279`

## Deploy

No build step. Point a static host at the repo root, or drag the folder into Vercel.
