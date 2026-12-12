# What the winning sites do (studied 12 December 2026)

Each site was opened in a browser and screenshotted at 1440 px wide. Notes are about structure and style.

| Site | Award | Build | Look | What we took |
|---|---|---|---|---|
| Aphelion | 2026 winner | Custom | Navy-to-black gradient, one orange accent, Nasalization display + Poppins | Main model: thin top strip, giant wordmark with the product over it, short tagline, spec cards with a glow border, big % stat row, centred team cards, slim footer |
| SensAir | 2025 winner | Tailwind | Near-black, one neon green, Michroma + DM Sans | Stat band (4 numbers), small uppercase eyebrows over headings, numbered "how it works", prototype spec list, "What's next" cards |
| WiFind | 2025 winner | Custom | White, coral accent | Clean pricing cards (hardware one-off + subscription) |
| SoberAI | 2025 Power Pitch | Wix | Black and gold | Statistics with source links under each number |
| ExFire | 2026 E&E finalist (India) | WordPress | Maroon and orange, condensed type | Problem stats with sources, "Built. Tested. Working." proof section |
| ReefSound | 2024 E&E winner | Wix | Light sea gradient | Very short. Shows a short site can win if the product is strong |
| BeeGuard | 2026 E&E winner | WordPress.com | Yellow and grey | Accuracy stats, plans with prices, team bios |
| BlueFlow | 2026 Power Pitch | Canva | Navy, glowing wordmark | Anchor nav to Team, Problem, Innovation, Impact, Timeline, Story |
| ChitoCleer | 2025 Power Pitch | Wix | Blue and white | Separate "Our model" page walking through each stage with renders; values cards; award photo |
| mO=On | 2025 entrepreneurship | GitHub Pages | Dark navy | "For investors" page with finances and phases. Two nav links point to `file:///Users/...` and are broken |
| OncoMap | 2026 winner | Next.js | Light teal | Logo, name, one-line mission, single CTA |

## Patterns most winners share
- Dark hero with the product name very large.
- Numbers set large in the accent colour, usually with a source.
- A numbered or staged "how it works".
- Team cards with role and a short bio.
- Awards near the top as proof.

## Where OCCA goes further
None of these sites shows measured test data with its method and its limits. OCCA's results section has both tests charted on one scale, the test set-up, a modelled comparison, and a plainly worded limits box.

## Mistakes to avoid
- Broken links to local files (mO=On). We run `npm run check-links` on every build.
- Claims with no source (several). Every number here comes from `src/data/content.ts` and the sources list in the footer.
