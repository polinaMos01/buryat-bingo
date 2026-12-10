# BRIEF — Buryat Bingo landing site

## Goal
A one-page product promo site (landing) with interactive elements and a cart for the board game **Buryat Bingo (Buryat & English Edition)**. All site copy is in English.

Prototype (structure and copy reference ONLY, not visual design): https://buryat-bingo-prototype.sugarylemon6.chatgpt.site/

## Design direction — redesign, do not copy the prototype
The prototype is a rough sketch. Fix its problems:

| Prototype problem | What to do instead |
| --- | --- |
| AI-generated photos (esp. the family photo) look fake and culturally off | Don't use them. Use only the real box cover art (download from the prototype). Draw cards, boards and tokens as clean SVG illustrations. Keep all images in one folder so real photos can replace them later. |
| Too loud: saturated blue + yellow + red, all-caps condensed headlines everywhere | Warm and premium: felt-cream background, steppe sky blue, red as the only accent (from Buryat ornament). One characterful display font in sentence case + a soft text font (Google Fonts). Thin Buryat ornament line as section divider. |
| Cluttered hero (grass island, clouds, flags), no price above the fold | Box large on a clean background; headline, short text, price and "Get the game →" all on the first screen. |
| Nav doesn't match the structure ("Why Bingo", "Family moments") | Nav exactly: Inside the box, How to play, Get the game, Cart. Remove extra sections. |
| Fake unboxing: a flat raster image tilted | Real 3D box in Three.js with the cover art as texture. |
| Buryat culture is only skin-deep | Tap a picture card to hear the Buryat word (see How to play). |

## Page structure

### 1. Header
- Sticky top bar.
- Logo + "Buryat Bingo".
- Anchor links with smooth scroll: Inside the box, How to play, Get the game.
- Cart button with a live item counter.

### 2. Hero
- Eyebrow: BURYAT & ENGLISH PICTURE BINGO
- Headline: Little words. Big moments.
- Short game description.
- CTAs: primary "Get the game →" (to purchase), secondary "Unbox it ↓" (to Inside the box).
- Product visual: the box.

### 3. Stats strip
Icons + 4 facts: 2–12 players · Ages 3+ · 10–20 minutes · 5 ways to play.

### 4. Inside the box (interactive)
- Contrasting deep navy background. Headline: Lift the lid. Let's play.
- Contents list: 64 picture cards, 12 bingo boards, 100 tokens, 5 game instructions.
- Stage indicator: Turn · Open · Explore, "↓ Scroll to unbox".
- Scroll animation (Three.js + GSAP ScrollTrigger): box turns, lid lifts, cards, boards and tokens come out. 60fps; static end state for prefers-reduced-motion.

### 5. How to play
- Visual of the board, cards and tokens.
- Headline: Four in a row. That's Bingo.
- 3 steps: Flip a picture card · Say the Buryat word · Call "Bingo!"
- "Try a turn →": click to see a demo turn on the board.
- Tapping a picture card plays the Buryat word and shows Buryat + English. Audio placeholders in /public/audio/ with a TODO for the client's native-speaker recordings.

### 6. Get the game
- Box visual with cards and tokens.
- Buryat Bingo · Buryat & English Edition · description · $29.00 (price in config, TODO: confirm with client).
- "Add to cart" (updates counter).
- "Find on Amazon ↗" (URL in config, TODO: client's link).
- Age label: Ages 3+. Contains small parts.

### 7. Cart drawer and order
- Side drawer opened from Cart in the header.
- Empty state: "Your cart is empty." + "See the game →".
- Item with thumbnail, − / + quantity, Remove, auto Subtotal. Stored in localStorage.
- Order summary screen: quantity and total, "Back to cart", "Find on Amazon ↗".

### 8. Footer
- Logo, "Created by Vlad Balburov · Published by AltanWay LLC".
- "Back to top ↑".

## Tech
- Astro + TypeScript + Three.js + GSAP ScrollTrigger. Static output.
- All content (texts, price, Amazon URL, product data) in src/content/ as JSON/Markdown. Product = content entry + reusable page template, so new product pages can be added without rewriting code.
- Meta: title, description, favicon, Open Graph.
- No console errors, Lighthouse 90+, correct on desktop and mobile.

## Process
1. Design-system page first (colours, type, buttons, card, ornament). Show it and wait for approval.
2. Then build section by section; after each, screenshot at 1440 and 390 px and fix issues.
3. Push to a private GitHub repo.

## Deliverables (README.md)
- How to build and deploy to any static hosting (client provides domain and hosting).
- How to change content, price and links.
- List of libraries and their licences.
- Editable source files for graphics and animations created for the project.
