# Spec: One Dot

## 1. The idea
"Mohammadi" ends in an i. Its dot is orange. When you scroll, the dot leaves the name and travels through the whole site, becoming the key part of every project: a drag handle, a booking, a switch, a T-shirt, a car. At the end it lands back on an i, in the words "Say hi".

One idea, told once, with no extra effects around it. If an animation does not involve the dot or help reading, cut it.

## 2. Look
| Token | Value |
|---|---|
| `--ink` | `#161616` |
| `--paper` | `#ffffff` |
| `--field` | `#efefef` |
| `--mute` | `#686868` (text on white), `#a3a3a3` (text on ink) |
| `--accent` | `#ff4b12` (shapes and fields only) |
| Text on accent | `--ink`, never white for body text |
| Font | Inter Tight Variable. 600 for display, 400 for text, 500 for links |
| Display tracking | `-0.055em` for the name, `-0.045em` for headings |
| Display line height | 0.86 name, 0.95 headings, 1.4 text |
| Body size | `clamp(1rem, 0.95rem + 0.25vw, 1.25rem)` |
| Heading size | `clamp(2.75rem, 8vw, 9rem)` |
| Page margin | `clamp(20px, 4vw, 64px)` |
| Section gap | `clamp(120px, 22vh, 260px)` |
| Radius | 12px on small tiles, 0 on full-screen scenes |

Reference: `reference/cv-page-1.png` to `cv-page-3.png`. The site must look like the same person made it.
Never use: gradients, glass, glow, grain, drop shadows, numbered section labels, small all-caps labels above headings, icon rows, skill bars, marquees, fake terminals.

## 3. Motion
| Name | Duration | Ease | Used for |
|---|---|---|---|
| `quick` | 0.25s | `power2.out` | hover, press, focus |
| `move` | 0.8s | `expo.out` | text and tiles entering |
| `scene` | 1.2s | `expo.inOut` | page transitions, accent flood |
| `spring` | 0.9s | `elastic.out(1, 0.45)` | the dot landing, handle release |
| scrub | linked to scroll | `none`, scrub `true` | everything tied to scroll |

- Text enters by line, sliding up from a mask, 0.07s apart. Headings only. Body text never animates per letter.
- Lenis: `lerp: 0.1`, `autoRaf: false`, touch left native. Because Lenis already smooths, scrub is `true`, not a number.
- The dot squashes along its direction of travel: scale up to 1.25 / 0.8, from its speed. It must settle to a perfect circle at rest.
- At most one pinned scene at a time. Pins last 100 to 160vh each, and under 800vh in total.
- Nothing blocks reading or clicking for more than 1.2s, including the intro.

## 4. The dot engine
A single fixed `<div class="dot" aria-hidden="true">`, `pointer-events: none` except in the hero.

**Stations.** A component registers one with `useDotStation({ id, el, order, onArrive, onLeave })`. `el` is the real element the dot becomes.

**Hops.** Between station A and B there is a scroll range from `leaveA` to `arriveB`. On each tick:
1. Read phase: read the live bounding boxes of A and B, once.
2. Work out progress `p` from the scroll position, then `x`, `y` and size as a blend of the two boxes. Add an arc: `y -= sin(p * PI) * arc`.
3. Write phase: one `transform` on the dot.

Live boxes make it correct after a resize, a font load or a pin, with nothing to recalculate.

**Handing over.** At `p >= 1` the dot hides and B's own orange element shows, in the same frame, at the same place and size. Scrolling back does the reverse. The element does any shape change itself, so the travelling dot is always a circle.

The maths lives in a pure function, `dotAt(hops, scrollY, rects)`, with unit tests: ends match exactly, no jumps between frames, scrolling back mirrors scrolling down.

## 5. Storyboard, home page
Desktop. Section 7 covers phones.

| # | Section | Dot | What happens | Visitor can |
|---|---|---|---|---|
| 0 | Intro, 1.2s max | Drops into the empty page and bounces once | The letters of the name rise around it and it becomes the dot of the i | Skip by scrolling |
| 1 | Hero, 100vh | On the i | "Iman / Mohammadi" fills the width. Role, focus, place and links below | Grab the dot and throw it. It springs home |
| 2 | Statement, 120vh | Falls, lands as the full stop of the statement | Words go from grey to ink as you scroll | |
| 3 | Woodcoder, pin 150vh | Becomes the drag handle | A 3D drawer unit draws itself, then stretches from three drawers to six | Drag the handle to resize it |
| 4 | Hotelyar, pin 120vh | Becomes the first booked night | Page turns ink. Windows light up in rows and the booking stretches over four | Drag across windows to choose nights |
| 5 | Raya UI, pin 140vh | Grows until it floods the screen, then shrinks into a switch | Real interface parts assemble on the orange field | Use every control |
| 6 | 3D Store, pin 120vh | Morphs into the T-shirt | Clothes slide in on a rail and swing with scroll speed | Drag along the rail |
| 7 | 3D City, pin 160vh | Becomes the car | A small 3D city rises block by block while the car drives through it | Click "Drive the full city" |
| 8 | More work | Rests in the first tile, then visits the tile being hovered | Four tiles, each with one small loop on hover or focus | |
| 9 | Experience | Rolls along a line from 2017 to now | Three jobs, large type, one line each | |
| 10 | AI and skills | Becomes the full stop of the AI title | Plain lists | |
| 11 | Contact, 100vh | Floods the page orange, then lands as the dot of the i in "Say hi" | Dot turns ink, because the field is now orange | Copy or send the email |

On orange fields the dot turns `--ink`, so it is always visible.

## 6. Illustrations and 3D
`src/assets/illustrations/*.svg` are the CV drawings. `data-dot` marks the element the dot becomes. `data-field` marks a full-tile accent field (Raya UI, Tricup).

3D is used only for Woodcoder and the city:
- One renderer and one canvas for the page, moved between scenes. Orthographic camera at the same isometric angle as the drawings.
- Flat unlit faces in white, `#efefef` and `#dcdcdc`, with ink edges. It should look like the drawing came alive, not like a 3D render.
- Render only when a scene is on screen and something changed. Pixel ratio capped at 2, or 1.5 on phones.
- If WebGL fails, the SVG stays and the page still works.

## 7. Phones and reduced motion
**Under 834px:** no pinned scenes. Each project is a normal section whose animation plays once as it enters. The dot still travels between them. Drag targets at least 48px, and sideways drags must not block vertical scrolling (`touch-action: pan-y`).

**`prefers-reduced-motion`:** no Lenis, pins, intro or travelling dot. Each orange element is already in its final place. Only short fades. All content is present.

## 8. Case pages
`/work/:slug` for the five chapters. Order: name, one line, role, stack, link, the interactive scene, two or three real details, next project. Clicking a project keeps its scene on screen while the text changes, using GSAP Flip. Back returns to the same scroll position.

## 9. Budgets
| Item | Limit |
|---|---|
| First JavaScript, gzipped | 130 KB |
| Three.js chunk, gzipped, lazy | 220 KB |
| Font | one variable file, latin subset, preloaded |
| Largest Contentful Paint, mobile | 2.0s |
| Cumulative Layout Shift | 0.02 |
| Interaction to Next Paint | 200ms |
| Lighthouse mobile | Performance 90+, Accessibility 100, SEO 100 |
| Scroll frame time, real mid-range phone | 16.7ms, no long tasks over 50ms |
