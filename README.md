# OCCA website

Team website for OCCA (Occupancy-Controlled Cooling Automation), Conrad Challenge 2026-27, Innovation Stage, Energy & Environment.

## Stack

- [Astro](https://astro.build) 7, static output. The page ships as plain HTML and CSS, plus a few lines of JavaScript for the phone menu.
- Charts are SVG drawn at build time (`src/components/EnergyChart.astro`, `SavingsChart.astro`). No chart library, so they work without JavaScript.
- Fonts are self-hosted from npm (Michroma for display, Inter for text), with no Google Fonts call at runtime.
- `noindex` meta tag and `robots.txt` keep it out of search engines, as the Conrad guide allows.

## Layout

```
src/data/content.ts      every number on the site, with its source
src/pages/index.astro    the one-page site, section by section
src/layouts/Base.astro   head, top strip, navigation
src/components/          logo, charts, image slot, placeholder tag
src/styles/global.css    all styles
public/images/           photos go here (see below)
scripts/check-links.mjs  checks every link and anchor in the build
scripts/single-file.mjs  makes a one-file preview (not used for deployment)
docs/                    reference-site analysis and brand proposal
PLACEHOLDERS.md          everything the team still has to fill
```

## Commands

```
npm install
npm run dev          # local preview at http://localhost:4321
npm run build        # builds to dist/
npm run check-links  # run after build; fails on any broken link or file:// link
```

## Adding the photos

Put these files in `public/images/` and rebuild. Until a file exists, the page shows a dashed placeholder with its name.

| File | What |
|---|---|
| `occa-v2-device.jpg` | Version 2 on the wall (hero and product section) |
| `liveview-empty.jpg` | Live view, room empty, AC off |
| `liveview-2.jpg` | Live view, 2 people |
| `liveview-3.jpg` | Live view, 3 people |

Crop the phone status bar and the IP address bar off the live-view screenshots first. Faces must stay blurred.

## Hosting

Not deployed yet. Nothing goes public until Armaan approves. Free options, in order of preference:

1. **Cloudflare Pages or Netlify (free plan)**: works with a private repo. Build command `npm run build`, output `dist`.
2. **GitHub Pages**: free only if the repo is public. Set `BASE_PATH=/occa-website` (the repo name) and `SITE_URL` when building.
