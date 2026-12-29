// The skills arrive out of depth: each word flies in from somewhere in 3D and takes its place
// in its row, as far along as the row is up the screen. Scrolling back sends them out again.
// Only transform and opacity; loaded when the section is near.
import { gsap } from './index.js'

// Seeded by position, so every visit is the same flight.
const noise = (n) => {
  const v = Math.sin(n * 127.1) * 43758.5453
  return v - Math.floor(v)
}
const clamp = (value) => Math.min(1, Math.max(0, value))

export default function fly(section) {
  const rows = [...section.querySelectorAll('.row')].map((row, r) => ({
    row,
    at: -1,
    words: [row.querySelector('h3'), ...row.querySelectorAll('.items li')].map((el, i) => {
      const n = r * 31 + i
      return {
        el,
        x: noise(n) - 0.5,
        y: (noise(n + 0.3) - 0.3) * 1.6,
        // A few come from behind the viewer, huge; the rest from far off.
        z: noise(n + 0.6) < 0.35 ? 350 + noise(n + 0.7) * 300 : -600 - noise(n + 0.7) * 2000,
        turn: (noise(n + 0.9) - 0.5) * 140,
      }
    }),
  }))

  function tick() {
    const height = window.innerHeight
    const width = window.innerWidth
    for (const set of rows) {
      // A row being used from the keyboard holds its words in place.
      const held = set.row.contains(document.activeElement)
      const at = held ? 1 : clamp((height * 0.95 - set.row.getBoundingClientRect().top) / (height * 0.55))
      if (at === set.at) continue
      set.at = at
      set.words.forEach(({ el, x, y, z, turn }, i) => {
        const own = clamp(at * 1.5 - (i / set.words.length) * 0.5)
        const left = (1 - own) ** 2
        el.style.transform = left
          ? `perspective(900px) translate3d(${x * width * left}px, ${y * height * left}px, ${z * left}px) rotateY(${turn * left}deg)`
          : ''
        el.style.opacity = own < 1 ? Math.min(1, own * 2.5) : ''
      })
    }
  }

  // The browser scrolled to where the word was in flight, so put the row down now and look again.
  const land = (event) => {
    const set = rows.find((s) => s.row.contains(event.target))
    if (!set) return
    for (const { el } of set.words) el.style.transform = el.style.opacity = ''
    set.at = 1
    event.target.scrollIntoView({ block: 'nearest' })
  }
  section.addEventListener('focusin', land)
  gsap.ticker.add(tick)

  return () => {
    gsap.ticker.remove(tick)
    section.removeEventListener('focusin', land)
    for (const { words } of rows) for (const { el } of words) el.style.transform = el.style.opacity = ''
  }
}
