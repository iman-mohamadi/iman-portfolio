# Iman Mohammadi, portfolio

One-page portfolio plus five case pages. Goal: Awwwards Site of the Day quality.
Read `docs/spec.md` before any design, motion or 3D work. It wins over your own taste.

## Stack
Vue 3 (`<script setup>`), Vite, vite-ssg, vue-router, GSAP, Lenis, Three.js. Plain CSS with custom properties.
JavaScript only. No TypeScript, Tailwind, UI kits or new dependencies without asking.

## Rules
- All copy comes from `src/content/site.js`. Never invent numbers, clients, awards, quotes or dates.
- The site must be complete and readable with JavaScript motion turned off. Motion is added on top.
- Animate only `transform`, `opacity` and `clip-path`. Never top, left, width, height, filter or box-shadow.
- One clock: `gsap.ticker` drives Lenis, the dot and the 3D stage. No other requestAnimationFrame loops.
- Create GSAP work inside `gsap.context()` or `gsap.matchMedia()` and revert it on unmount.
- `window`, GSAP plugins, Lenis and Three.js are touched only in `onMounted`, because pages are prerendered.
- Import Three.js dynamically. It must never be in the first bundle.
- Scrolling stays native in feel: no snapping, no wheel hijacking, no hidden cursor.
- Only one orange thing at a time: the dot, or whatever the dot has become.

## Working style
- Find the root cause before fixing. Prefer the smallest change. Do not refactor working code.
- For anything visual, run `npm run shots`, open the images and judge them against `docs/spec.md` before saying it is done.

## Commands
- `npm run dev`, `npm run build`
- `npm run check`: build, Playwright tests, bundle budget. Must pass before a commit.
- `npm run shots`: screenshots at 390, 834 and 1440 px wide, saved to `.shots/`
