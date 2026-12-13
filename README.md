# OCCA website

Team website for OCCA (Occupancy-Controlled Cooling Automation), Conrad Challenge 2026-27, Innovation Stage, Energy & Environment.

## Stack

- [Astro](https://astro.build) 7, static output. The page ships as plain HTML and CSS, plus a few lines of JavaScript for the phone menu.
- Charts are SVG drawn at build time (`src/components/EnergyChart.astro`, `SavingsChart.astro`). No chart library, so they work without JavaScript.
- A 3D model of OCCA v2, drawn with [three.js](https://threejs.org) (`src/scripts/`). The case is built in code from the device photo: `occa-model.ts` is the model, `hero3d.ts` the hero scene, `tour3d.ts` the scroll-driven "How it works" tour, `boot.ts` loads them after first paint. With no WebGL or no JavaScript the page shows the photo instead. Motion is reduced for people who ask their system for less motion.
- The exploded "Inside" view uses real part models (`parts.ts`, `public/models/parts.glb`, 141 KB): the BC547 (KiCad TO-92_Inline), DHT11, SSD1306 OLED module, 5 mm LEDs and the Pi's connectors (micro USB, microSD, camera FPC, 2x20 header) come from the [KiCad 3D library](https://gitlab.com/kicad/libraries/kicad-packages3D) (CC BY-SA 4.0, credited in the footer). KiCad has no Raspberry Pi Zero 2 W, so the board is drawn to the official 65 x 30 mm drawing with those connectors placed on it. The STEP files were converted with occt-import-js and gltf-transform (meshopt compressed).
- One typeface, Archivo (variable width), self-hosted from npm with no Google Fonts call at runtime.
- Design direction and tokens: `docs/brand.md`. Product facts the design rests on: `PRODUCT.md`.
- `noindex` meta tag and `robots.txt` keep it out of search engines, as the Conrad guide allows.

## Layout

```
src/data/content.ts      every number on the site, with its source
src/pages/index.astro    the one-page site, section by section
src/layouts/Base.astro   head and navigation
src/components/          logo, charts, image slot, placeholder tag
src/styles/global.css    all styles
public/images/           photos go here (see below)
scripts/check-links.mjs  checks every link and anchor in the build
scripts/make-preview.mjs copies the build to preview/ with relative paths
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

These are in `public/images/`. A missing file shows as a dashed placeholder with its name.

| File | What |
|---|---|
| `occa-v2-device.jpg` | Version 2 on the wall (hero and product section) |
| `liveview-empty.jpg` | Live view, room empty, AC off |
| `liveview-2.jpg` | Live view, 2 people |
| `liveview-3.jpg` | Live view, 3 people |

Crop the phone status bar and the IP address bar off the live-view screenshots first. Faces must stay blurred.

## Hosting

Not live yet. The repo is private, and GitHub Pages needs a public repo on the free plan, so Cloudflare Pages is the plan. It is free and works with a private repo (500 builds a month, custom domains included).

Steps (about 5 minutes, needs Armaan's Cloudflare account):
1. Sign in at dash.cloudflare.com (free account).
2. Workers & Pages > Create > Pages > Connect to Git, and pick `ArmaanMurthy/conradocca-claude-`.
3. Framework preset **Astro**. Build command `npm run build`. Output directory `dist`. Add the variable `NODE_VERSION` = `22`.
4. Save and deploy. The site appears at `<project-name>.pages.dev`, and every push to `main` redeploys it.

The page carries `noindex`, so search engines won't list it until that line is removed from `src/layouts/Base.astro`.

Netlify also works with a private repo, but its free plan is now credit-based (about 20 deploys a month).
