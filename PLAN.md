# Build plan: portfolio for Claude Code

Twenty-two prompts, in order. Each one gives you something you can see and test before you move on.

## How to use this

1. Unzip the kit, open a terminal in `iman-portfolio`, run `git init`, then start `claude`.
2. Paste **one prompt at a time**. Do not combine them.
3. Look at the result in your own browser before continuing. You are the art director. Claude cannot feel motion.
4. If it is good, ask Claude to commit. Then run `/clear` and paste the next prompt. `CLAUDE.md` and `docs/spec.md` carry the knowledge between sessions.
5. If it is wrong, say what you see and what you expected: "the dot jumps 20px when it lands on the i". After two failed corrections, use `/rewind` and try a better prompt.
6. To review edits before they happen, press `Shift+Tab` to change the permission mode.

**What is in the kit**

| File | Purpose |
|---|---|
| `CLAUDE.md` | Short rules Claude reads in every session |
| `docs/spec.md` | The idea, look, motion values, storyboard and budgets |
| `src/content/site.js` | Every word on the site, taken from your CV |
| `src/assets/illustrations/` | Your nine drawings, with the orange part tagged for animation |
| `reference/` | Your CV pages, as the visual target |

**Rough order of work:** prompts 1 to 4 are the base, 5 to 7 are the signature, 8 to 13 are the five big scenes, 14 to 17 finish the pages, 18 to 22 are what separates a nice site from a winner. Do not skip the last group.

---

## Part 1. Base

### Prompt 1: Understand and challenge
```text
Read CLAUDE.md, docs/spec.md, src/content/site.js, every SVG in src/assets/illustrations and the three images in reference/.

Do not write code yet. Tell me:
1. The idea of the site in two sentences, in your own words.
2. The three riskiest parts technically, and how you will reduce each risk.
3. Anything in the spec that conflicts, is unclear, or will not work, with your recommended fix.
4. The file structure you propose: components, composables, 3D code, styles.

Keep it to one page. Wait for my approval.
```
**Check:** it should name the dot engine and the hand-over between DOM and 3D as risks. If it does not, ask why.

### Prompt 2: Project setup
```text
Set up the project with the structure we agreed.

- Vue 3, Vite, vite-ssg, vue-router, @unhead/vue, GSAP, Lenis, Three.js, @fontsource-variable/inter-tight. Dev: @vitejs/plugin-vue, @playwright/test, @axe-core/playwright, vitest. Use current versions.
- JavaScript only.
- Routes: / and /work/:slug for the five projects with chapter: true, plus a 404 page. Prerender all of them. Set ssgOptions.dirStyle to 'nested' so clean URLs work on any host.
- Load only the latin file of the variable font, preload it, and use a fallback font with size-adjust so nothing shifts when it loads.
- Put the tokens from spec section 2 in src/styles/tokens.css. Add a small reset and base styles.
- Scripts from CLAUDE.md: dev, build, check, shots.
  - check runs the build, vitest, Playwright tests, and fails if the first JavaScript is over the budget in spec section 9 or if Three.js is in the first bundle.
  - shots takes full-page screenshots of every route at 390, 834 and 1440 px.
- Playwright tests for now: every route loads with no console errors, has one h1, has a title, and passes axe.

Run npm run check and show me the output.
```
**Done when:** `check` passes and `view-source:` on the home page shows real text.

### Prompt 3: The whole site, with no motion
```text
Build every section of the home page and the case pages as a finished static site, following spec sections 2, 5 and 8. No animation at all.

- Semantic HTML: header, nav, main, sections with headings in order, footer. A skip link. Visible focus styles.
- All copy from src/content/site.js.
- Hero: "Iman" and "Mohammadi" on two lines, with "Mohammadi" filling the page width exactly at every size. Write the i as a dotless ı (U+0131) with the dot as its own element. Hide the visual version from screen readers and give the h1 the real name. Match the dot's position and size to a normal i in the same font by comparing screenshots, not by guessing.
- Projects use the SVG drawings inline, large, one per screen on desktop.
- Experience, AI, skills and contact in the order of the storyboard.
- Layout must hold from 320px to 2560px wide.

This static version is also what people with reduced motion will see, so it must look complete and beautiful by itself.

Run npm run shots, open the images next to reference/cv-page-1.png and cv-page-2.png, and list what does not yet match in quality. Fix those things, then show me.
```
**Check:** this is the most important review of the project. If the still page is not beautiful, motion will not save it. Spend time here.

### Prompt 4: Motion foundation
```text
Add the motion foundation from spec section 3. No visible effects yet except heading reveals.

- src/motion/index.js: registers GSAP plugins once, defines the named eases and durations, exports them.
- useSmoothScroll: Lenis with autoRaf false, driven by gsap.ticker, with ScrollTrigger.update on scroll and lagSmoothing(0). Native touch scrolling. Fully destroyed on unmount.
- useMotion(callback): runs inside gsap.matchMedia with three cases, desktop, phone (under 834px) and reduced motion. Reverts on unmount.
- A Reveal component for headings: SplitText by line with masks, starting after document.fonts.ready, re-splitting on resize.
- Text must never be hidden if JavaScript fails or is slow.
- Anchor links and keyboard scrolling must work with Lenis.

Tests: visiting a case page and coming back five times leaves the same number of ScrollTriggers and ticker listeners as the first visit. With reduced motion, Lenis is not created and every heading is visible.
```
**Feel test:** scroll with a trackpad, a mouse wheel and the arrow keys. All three should feel natural, with no lag behind your hand.

---

## Part 2. The signature

### Prompt 5: The dot engine
```text
Build the dot engine exactly as described in spec section 4.

Start with the pure function dotAt(hops, scrollY, rects) and its unit tests: start and end match the stations exactly, movement has no jumps, scrolling back mirrors scrolling down, a missing station is skipped safely.

Then the fixed dot element, useDotStation, one gsap.ticker callback with a clear read phase and write phase, squash from speed, and the same-frame hand-over.

Add a debug mode with ?debug=dot that outlines every station, draws the path, and shows the current hop and progress.

Test it with three plain temporary stations on the home page. Write a Playwright test that scrolls slowly from top to bottom in 40px steps and fails if, at the moment of any hand-over, the dot and the station element differ by more than 1px in position or size.

Then resize the window in the middle of a hop and prove the dot is still in the right place.
```
**Done when:** you cannot see the hand-over, even when scrolling very slowly in both directions.

### Prompt 6: Intro and hero
```text
Build storyboard rows 0 and 1.

Intro: the dot drops into an empty page, bounces once with squash, and the letters of the name rise from behind a mask around it, so it ends as the dot of the i. 1.2 seconds in total. Scrolling, clicking or pressing a key finishes it at once. Play it once per session. It must not delay the largest contentful paint or hide the text from search engines.

Hero: the dot can be grabbed and thrown with mouse or touch. It follows the pointer directly, keeps its speed when released, bounces off the edges of the screen, and springs home after a moment. The cursor changes to grab. If the visitor scrolls while it is away, it joins the scroll path smoothly from where it is.

No hint text and no scroll icon. The first time the pointer comes near the dot, it leans slightly towards it.
```
**Feel test:** throw the dot ten times. If you stop smiling, tune the spring and friction with Claude until you do.

### Prompt 7: Statement
```text
Build storyboard row 2. The dot falls from the i with a natural arc and lands as the full stop of the statement, pushing the last word a few pixels when it lands. The words go from --mute to --ink with the scroll, by word, with no gaps in reading order. Contrast must be at least 4.5:1 even before a word is lit.

Replace the temporary stations with these real ones: hero i, then statement full stop.
Record the scroll from the hero to the statement as 12 screenshots and check the arc looks natural.
```

---

## Part 3. The five scenes

### Prompt 8: The 3D stage
```text
Build the shared 3D stage from spec section 6, with no project in it yet.

- One WebGLRenderer and one canvas, created only when the first 3D scene is about one screen away, with Three.js loaded by dynamic import.
- Isometric orthographic camera. A helper that makes "drawn" boxes: unlit faces in our three greys, ink edges with a constant pixel width.
- project(object) returns the screen box of a 3D object, so the dot can hand over to it.
- Renders on demand from gsap.ticker: only if visible and dirty. Pixel ratio capped as in the spec. Pauses in a hidden tab.
- Frees every geometry, material and texture on dispose. Recovers from a lost WebGL context, or falls back to the SVG.

Prove it with one test box next to the woodcoder SVG: same angle, same line weight, same greys. Show me both in one screenshot. Then remove the test box.
```
**Done when:** you struggle to tell which one is the drawing.

### Prompt 9: Woodcoder
```text
Build storyboard row 3. This is my strongest work, so it gets the most care.

- As the section pins, the SVG drawing draws itself line by line, then becomes the 3D version with no visible change.
- The dot arrives as the drag handle on the dimension line.
- Scrolling stretches the unit from three drawers to six. The frame stretches; the drawers keep sensible proportions and new ones slide in. Never just scale the mesh.
- The visitor can drag the handle at any time. While dragging, scrolling does not change the size. When released, it settles on the nearest valid size with the spring.
- Hovering or tapping a drawer slides it open.
- Keyboard: the handle is a real slider input with arrow keys, a label and a visible focus ring.
- No fake measurements or prices.

Heading, one line of text, role and link sit beside it and never overlap at any width.
```

### Prompt 10: Hotelyar
```text
Build storyboard row 4, using the hotelyar SVG in the DOM, not 3D.

- The page field turns from paper to ink using a clip-path that opens from the ground line of the hotel.
- Windows light in a natural, uneven order. The dot flies in as the first booked night, then the booking stretches across four windows with the scroll.
- The visitor can drag across any windows to choose a range, on any row. The orange range follows the pointer and snaps with the spring.
- Keyboard: windows are a grid. Arrow keys move, Shift and arrow keys select.
- When the section leaves, the range shrinks back to a circle and hands over to the travelling dot.

Text colours must follow the field with no flash at the change.
```

### Prompt 11: Raya UI
```text
Build storyboard row 5. This is the biggest visual moment in the middle of the page.

- The dot stops in the centre and grows until orange covers the whole screen. Use clip-path or a scaled circle and keep it sharp at the end.
- On the orange field, the parts from the raya-ui SVG assemble one after another, as real HTML controls: button, switch, checkbox, slider, input, tabs, radio group. All of them work and are accessible.
- The orange then shrinks from the screen into the knob of the switch, on a white field.
- Flipping the switch inverts the section between white and ink.
- Show the real library facts from site.js and a link. Do not invent an install command. Ask me for the exact one.

Check there is no flash or dropped frame at the moment the screen is fully orange.
```

### Prompt 12: 3D store
```text
Build storyboard row 6 with the 3d-store SVG and GSAP MorphSVG.

- The rail draws across the full width. Clothes slide in on hangers and swing like pendulums. The swing comes from scroll speed and drag speed, with a different length and damping for each.
- The dot rises to the middle hanger and morphs from a circle into the T-shirt. Check there is no twisting in the morph and set the starting point if needed.
- The visitor can drag along the rail. The garment nearest the centre turns orange and the previous one returns to an outline.
- Last beat: one "sold" moment that explains the real feature. Two pointers reach for the same last item, one gets it, the other sees it is gone. Keep it under two seconds and readable without text.
```

### Prompt 13: 3D city
```text
Build storyboard row 7 on the shared 3D stage, following the 3d-city SVG.

- The city rises block by block from flat ground, with a small overshoot, in the order the car will pass them.
- The dot lands on the road and becomes the car. Scrolling drives it along a smooth path with real turning: it faces its direction and leans slightly in corners.
- Windows light as it passes. The camera follows gently and never spins.
- Moving the pointer shifts the camera angle by at most 3 degrees.
- A clear link, "Drive the full city", to the address I will give you. The full city must not load on this page.
- At the end the car drives off the edge and becomes the dot again.

Use instancing for the buildings and windows. Show me the number of draw calls.
```

---

## Part 4. Finish the pages

### Prompt 14: More work
```text
Build storyboard row 8: four tiles, two by two on desktop, using the remaining SVGs.

Each has one short loop that plays on hover, on focus, and once when it enters on phones:
- Football bot: the ball travels its dotted path and the alert pops.
- URL shortener: the long wave is pulled through the circle and comes out short.
- Rizo tools: the 43 keys ripple out from the orange one.
- Tricup: winners move through the bracket to the trophy.

The dot rests in the first tile and jumps to whichever tile is hovered or focused. Moving fast between tiles must never leave it stuck or doubled. The whole tile is one link with a clear name.
```

### Prompt 15: Experience, AI and skills
```text
Build storyboard rows 9 and 10.

- Experience: a line runs from 2017 to now. The dot rolls along it with the scroll, turning at the correct rate for the distance. Each job comes to full ink as the dot reaches it.
- AI: the title from site.js, with the dot as its last full stop. The three points below. Calm, no effects.
- Skills: plain grouped text in large type. Hovering a skill lights the projects that use it by name, and hovering a project does the reverse. Use only the stack data in site.js.

Keep this part quiet. The page needs to breathe before the ending.
```

### Prompt 16: Contact
```text
Build storyboard row 11, the ending.

- The dot grows and floods the page orange. It turns ink, falls, bounces once and lands as the dot of the i in "Say hi", set as large as the name in the hero. Use the same dotless ı method.
- The email is a real mailto link, very large, with a copy button next to it that confirms in words.
- GitHub, LinkedIn and CV links from site.js. Do not show my phone number.
- When the visitor has reached the end, the dot can be thrown again, as in the hero.
- A "back to top" link sends the dot home through the whole page in about 1.5 seconds. With reduced motion it simply jumps.
```

### Prompt 17: Case pages and transitions
```text
Finish the five case pages from spec section 8 and the transitions.

- Clicking a project keeps its scene on screen and moves it into place with GSAP Flip while the other content leaves. No white flash and no reload feeling.
- The scene stays interactive on the case page.
- The next project link at the bottom previews its drawing, and the dot moves into it.
- Browser back returns to the exact scroll position with the scene in the right state.
- Direct visits, refresh and opening in a new tab work without the transition.
- Move focus to the new h1 and announce the page change to screen readers.
- Fast clicking during a transition must not break anything. Write a test for it.
- The 404 page uses the dot in one small, funny way.
```

---

## Part 5. From good to award

### Prompt 18: Phones
```text
Go through the whole site at 390x844 and 360x740, following spec section 7. Do not shrink the desktop version. Recompose each section for a tall screen and a thumb.

- No pinned scenes. Each project plays once on entering, and its interaction works with touch.
- Drag never blocks vertical scrolling.
- Handle the browser bar appearing and disappearing with svh and dvh, with no jumps.
- Hover-only features need a touch version.
- Test landscape too.

Take screenshots of every section at both sizes, look at each one, and list what is weaker than desktop. Fix the list.
```
**Then test on your own phone.** Run `npm run dev -- --host` and open the network address. This step finds more than any automated test.

### Prompt 19: Accessibility and usability
```text
Usability is 30% of the Awwwards score. Audit the site as a strict accessibility reviewer.

- Complete the whole site with the keyboard only, including every interaction. Describe each step you tested.
- Check the page with reduced motion, 200% zoom, 400% zoom, forced colours, and JavaScript turned off.
- Check contrast on paper, ink and orange fields.
- Headings, landmarks, link names, alt text, focus order, focus return after transitions.
- A small fixed header with name, Work, About and Contact that never covers content or the dot, and stays readable on all three fields.

Fix everything, add axe tests for each state, and give me a short table of what you found.
```

### Prompt 20: Performance
```text
Measure first, then fix. Use the budgets in spec section 9.

1. Build and run Lighthouse on mobile settings three times. Report the median.
2. Record a performance trace while scrolling the whole page at 4x CPU slowdown. List every task over 50ms and every forced layout, with the function that caused it.
3. Check memory after going through all case pages ten times.
4. Find the largest cause for each problem before changing code. Fix one thing at a time and show the number before and after.

Look first at: layout reads outside the read phase, SVG elements animated without need, 3D rendering while off screen, too many ScrollTriggers, font loading, and work done before first paint.

Do not remove visual quality without asking me.
```
**Remember:** a computer with no graphics card cannot judge 3D smoothness. Trust your phone and a cheap Android more than a score.

### Prompt 21: The critique loop. Run this three times
```text
Act as an Awwwards jury member who has seen 40 portfolios today and is bored. Judge this site with their weights: Design 40%, Usability 30%, Creativity 20%, Content 10%.

Run npm run shots and also capture frames through every transition at 1440x900 and 390x844. Open and study them.

Give a score out of 10 for each area with specific reasons tied to a screenshot. Then list the ten weakest moments on the site, worst first: awkward spacing, a line break with one word alone, an ease that feels generic, a dead moment while scrolling, anything that looks like a template.

Do not be kind. Do not fix anything until I choose from the list.
```
Then: `Fix numbers 1, 2, 4 and 7. Smallest change for each. Show before and after.`

Run `/clear` between rounds so each critique is fresh.

### Prompt 22: Launch
```text
Prepare the site for launch on https://iman-mhmdi.ir.

- Titles, descriptions, canonical URLs, Open Graph and Twitter images for every page. Make the share image from the hero, 1200x630.
- Person and CreativeWork structured data using only facts from site.js.
- sitemap.xml, robots.txt, favicon (the orange dot), web manifest.
- Vercel config: long cache for hashed assets, short for HTML, and basic security headers.
- Check every external link and report any that fail.
- A full test in Chromium, Firefox and WebKit.
- README with how to run, build and edit content.

Then use /code-review on the final diff and fix the important findings. Do not deploy. Give me the exact steps to do it myself.
```

---

## Before you launch: do these yourself

1. **Move the 3D city to its own address**, such as `city.iman-mhmdi.ir`, for the "Drive the full city" link. Today iman-mhmdi.ir shows "Slop New York", which links to another developer's repository. A jury would notice.
2. **Clean the city first.** Its `src/world/content.js` still says 1.2M queries/sec, 93 systems, 4 continents and 40 product teams. We removed those from the CV because nothing supports them. The new site links to the city, so they must match.
3. **Read `statement` and `contact` in `site.js`.** I wrote those lines. Change them until they sound like you.
4. **Ask Arnika Mehr Kish** if you may show Woodcoder and Hotelyar this way.
5. **Show it to five people** on their own phones and say nothing. Watch where they stop or get lost.

## Submitting to Awwwards

- Scoring: Design 40%, Usability 30%, Creativity 20%, Content 10%. At least 18 jury members vote over 5 days.
- 6.5 or higher earns an Honorable Mention. Site of the Day goes to the highest scores. Site of the Day winners are also judged for the Developer Award, which needs more than 7.
- A standard submission was listed at $65 when checked in December 2026.
- Main thumbnail: 1600 x 1200 px. Use the hero with the dot in mid-air.
- Also record a 20 to 30 second screen video: throw the dot, stretch the furniture, the orange flood, the city, "Say hi".
- Submit only after a week online with no bugs.

Sources: https://www.awwwards.com/about-evaluation/ , https://www.awwwards.com/submit/ , https://awwwards.com/faqs , https://code.claude.com/docs/en/best-practices
