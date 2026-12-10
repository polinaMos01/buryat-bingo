# Buryat Bingo — Product Landing Site

Static product landing site for **Buryat Bingo (Buryat & English Edition)** built with **Astro**, **TypeScript**, **Three.js**, and **GSAP ScrollTrigger**.

## Quick Start

```bash
npm install
npm run dev      # Local dev server at http://localhost:4321
npm run build    # Builds static site to ./dist/
npm run preview  # Previews the built ./dist/ output locally
```

- **Landing page:** `/`
- **Design system reference:** `/design-system`

---

## Deploying to Static Hosting

`npm run build` generates a pure static site in `./dist/` with zero server runtime required. You can deploy `./dist/` to any static host:

- **Netlify / Cloudflare Pages / Vercel:** Connect the repository, set build command to `npm run build` and publish directory to `dist`.
- **Traditional cPanel / S3 / Nginx:** Run `npm run build` locally and upload the contents of `dist/` to your web root.

---

## Editing Content, Price, Links & Audio

All copy, product metadata, price, Amazon URL, and card data live in **one structured JSON file** so you never need to edit page code for routine updates:

- **Product data:** [`src/content/products/buryat-bingo.json`](src/content/products/buryat-bingo.json)
  - **Price (`TODO`):** Update `price` (number used by the Cart subtotal) and `priceFormatted` (display string, e.g. `"$29.00"`).
  - **Amazon URL (`TODO`):** Update `amazonUrl` with the live Amazon product listing URL.
  - **Adding another game/product:** Duplicate `src/content/products/buryat-bingo.json`, update the fields, and pass the new entry to [`src/components/ProductLanding.astro`](src/components/ProductLanding.astro).
- **Native-speaker Buryat audio (`TODO`):** Drop `.mp3` recordings into [`public/audio/`](public/audio/README.md) matching each card's `id` (e.g., `morin.mp3`, `ger.mp3`, `khada.mp3`). The interactive **How to play** board automatically plays real recordings once present and uses a gentle Web Audio chime placeholder until then.
- **Images:** All game artwork lives under `public/images/` (`box/`, `cards/`, `boards/`, `tokens/`) so studio photographs can replace extracted print assets anytime with matching filenames.

---

## Libraries & Licences

| Library | Purpose | Licence |
| --- | --- | --- |
| [Astro](https://astro.build) (`^5.7.0`) | Static site generator & component architecture | MIT |
| [Three.js](https://threejs.org) (`^0.175.0`) | Interactive 3D box unboxing scene (`src/scripts/unbox3d.ts`) | MIT |
| [GSAP + ScrollTrigger](https://gsap.com) (`^3.12.7`) | Scroll-linked 3D unboxing choreography | Standard "No Charge" GSAP License (commercial websites allowed; check [gsap.com/licensing](https://gsap.com/licensing/)) |
| [TypeScript](https://www.typescriptlang.org) (`^5.8.2`) | Static typing & content schema validation | Apache-2.0 |
| Google Fonts (`Bricolage Grotesque`, `Nunito`) | Sentence-case display & Cyrillic-Extended body typography | SIL Open Font License (OFL) |

---

## Editable Source Files

- **Design tokens & global styles:** `src/styles/tokens.css`, `src/styles/global.css`
- **Buryat ornament SVG divider:** `src/components/BuryatOrnament.astro`
- **3D Unboxing scene & animation:** `src/scripts/unbox3d.ts`, `src/components/InsideTheBox.astro`
- **Interactive 4×4 Bingo board & audio player:** `src/components/HowToPlay.astro`, `src/scripts/audio.ts`
- **Cart drawer & localStorage state:** `src/components/CartDrawer.astro`, `src/scripts/cart.ts`
- **Reusable product landing template:** `src/components/ProductLanding.astro`
- **Original print assets:** `ALL DOCUMENTS PDF合并.pdf` (extracted web assets in `public/images/`)

