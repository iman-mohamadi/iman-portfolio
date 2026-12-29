// Skills as a motion graphic: one full screen for each group, each acting out what the group does,
// with the orange dot as the actor. A screen grows out of the dot over the one before it.
// The words are the section's own elements, so picking a skill or a project still works.
// Everything is drawn from the scroll position: transform, opacity and clip-path only.
import { gsap } from './index.js'

const clamp = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v))
const mix = (a, b, k) => a + (b - a) * k
const span = (v, from, to) => clamp((v - from) / (to - from))
const smooth = (k) => k * k * (3 - 2 * k)
const back = (k) => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2 // overshoots, then settles
const TAU = Math.PI * 2

// Lines, ellipses and squares, made as they are first asked for and reused.
function pen(art) {
  const made = new Map()
  const get = (kind, key) => {
    let el = made.get(kind + key)
    if (!el) {
      el = art.appendChild(document.createElement('i'))
      el.className = kind
      made.set(kind + key, el)
    }
    return el
  }
  const put = (el, transform, opacity) => {
    el.style.transform = transform
    el.style.opacity = opacity
  }
  return {
    // From one point towards another, drawn as far as k.
    line(key, x1, y1, x2, y2, k = 1, opacity = 1) {
      const length = Math.hypot(x2 - x1, y2 - y1) * k
      put(get('line', key), `translate(${x1}px, ${y1 - 1}px) rotate(${Math.atan2(y2 - y1, x2 - x1)}rad) scaleX(${length / 100})`, k ? opacity : 0)
    },
    oval(key, x, y, w, h, turn = 0, opacity = 1) {
      const el = get('oval', key)
      // The size changes only with the screen, so this is not an animation of it.
      const size = `${Math.round(w)}px`
      if (el.style.width !== size) el.style.width = el.style.height = size
      put(el, `translate(${x - w / 2}px, ${y - w / 2}px) rotate(${turn}rad) scale(1, ${h / w})`, opacity)
    },
    square(key, x, y, size, opacity = 1) {
      put(get('square', key), `translate(${x - 4}px, ${y - 4}px) scale(${size / 8})`, opacity)
    },
  }
}

// Puts a word with its middle at x, y.
function word(item, x, y, scale = 1, opacity = 1, turn = 0) {
  item.el.style.transform = `translate(${x - item.w / 2}px, ${y - item.h / 2}px) rotate(${turn}rad) scale(${scale})`
  item.el.style.opacity = opacity
}

// Each act draws itself for a build of 0 to 1 and says where the dot is.
const acts = [
  // Frontend: a browser window is narrowed, and the layout follows it.
  function responsive(words, draw, box, b) {
    const phone = box.w < 600
    const inside = 16
    const narrow = smooth(span(b, 0.55, 0.9))
    const width = mix(box.w, box.w * (phone ? 0.74 : 0.42), narrow)
    const left = box.x + (box.w - width) / 2
    const right = left + width
    const bar = 34
    const open = smooth(span(b, 0, 0.3))
    draw.line('top', left, box.y, right, box.y, open)
    draw.line('bar', left, box.y + bar, right, box.y + bar, open)
    draw.line('bottom', right, box.y + box.h, left, box.y + box.h, open)
    draw.line('left', left, box.y + box.h, left, box.y, open)
    draw.line('right', right, box.y, right, box.y + box.h, open)
    for (let i = 0; i < 3; i++) draw.square(`key${i}`, left + 18 + i * 14, box.y + bar / 2, 7, open)

    const place = (i, columns, w) => {
      const rows = Math.ceil(words.length / columns)
      const cell = (w - inside * 2) / columns
      const tall = Math.min((box.h - bar - inside * 2) / rows, 110)
      const lead = (box.h - bar - tall * rows) / 2
      return { x: (i % columns) * cell + cell / 2 + inside - w / 2, y: box.y + bar + lead + (Math.floor(i / columns) + 0.5) * tall }
    }
    words.forEach((item, i) => {
      const from = place(i, phone ? 2 : 4, box.w)
      const to = place(i, 2, box.w * (phone ? 0.74 : 0.42))
      const k = back(span(b, 0.1 + i * 0.028, 0.34 + i * 0.028))
      const x = box.x + box.w / 2 + mix(from.x, to.x, narrow)
      const y = mix(from.y, to.y, narrow)
      word(item, x, y + (1 - k) * box.h * 0.6, 1, clamp(k * 2))
    })
    return { x: right, y: box.y + box.h / 2 }
  },

  // Backend: a request travels the pipe, and each stop answers as it gets there.
  function request(words, draw, box, b) {
    const columns = box.w < 600 ? 2 : 3
    const rows = Math.ceil(words.length / columns)
    const at = words.map((_, i) => {
      const row = Math.floor(i / columns)
      const c = row % 2 ? columns - 1 - (i % columns) : i % columns
      return { x: box.x + ((c + 0.5) * box.w) / columns, y: box.y + ((row + 0.5) * box.h) / rows }
    })
    const d = smooth(span(b, 0.06, 0.94)) * (words.length - 1)
    at.slice(1).forEach((to, i) => {
      const from = at[i]
      draw.line(`rail${i}`, from.x, from.y, to.x, to.y, 1, 0.2)
      draw.line(`run${i}`, from.x, from.y, to.x, to.y, clamp(d - i))
    })
    words.forEach((item, i) => {
      const reached = span(d - i, -0.35, 0.15)
      const hit = Math.sin(clamp((d - i + 0.35) / 0.9) * Math.PI)
      word(item, at[i].x, at[i].y, 1 + hit * 0.25, mix(0.28, 1, reached))
    })
    const i = Math.min(words.length - 2, Math.floor(d))
    const k = d - i
    // Above the pipe, hopping from stop to stop, so it never covers a word.
    const lift = words[0].h / 2 + 18
    return { x: mix(at[i].x, at[i + 1].x, k), y: mix(at[i].y, at[i + 1].y, k) - lift - Math.sin(k * Math.PI) * 22 }
  },

  // Databases: records drop into the store one on top of the other.
  function records(words, draw, box, b) {
    const n = words.length
    const cx = box.x + box.w / 2
    const width = Math.min(box.w * 0.82, 720)
    const tall = Math.min(box.h / (n + 1), 110)
    const floor = box.y + box.h - tall * 0.4
    const open = smooth(span(b, 0, 0.2))
    const lid = floor - tall * n
    for (let i = 0; i <= n; i++) draw.oval(`disc${i}`, cx, floor - tall * i * open, width, width * 0.2, 0, open * (i === 0 || i === n ? 1 : 0.35))
    draw.line('wall0', cx - width / 2, floor, cx - width / 2, lid, open)
    draw.line('wall1', cx + width / 2 - 2, floor, cx + width / 2 - 2, lid, open)
    let cursor = { x: cx - width / 2 - 30, y: lid - tall * 0.5 }
    words.forEach((item, i) => {
      const k = span(b, 0.18 + i * 0.17, 0.36 + i * 0.17)
      const y = floor - tall * (i + 0.5) + width * 0.05
      const fall = (1 - k * k) * (y - box.y + 60)
      const squash = Math.sin(span(k, 0.85, 1) * Math.PI) * 0.12
      word(item, cx, y - fall, 1 + squash, clamp(k * 3))
      if (k > 0) cursor = { x: mix(cursor.x, cx - width / 2 - 30, k), y: mix(cursor.y, y, k) }
    })
    return cursor
  },

  // 3D & Creative: a turning globe of wire, with the tools in orbit round it.
  function orbit(words, draw, box, b, time) {
    const cx = box.x + box.w / 2
    const cy = box.y + box.h / 2
    const R = Math.min(box.w * 0.4, box.h * 0.85, 680)
    const globe = Math.min(box.w * 0.5, box.h * 0.78) * back(span(b, 0, 0.35))
    const spin = b * 5 + time * 0.25
    for (let i = 0; i < 5; i++) draw.oval(`long${i}`, cx, cy, globe * Math.max(0.02, Math.abs(Math.cos(spin + (i * Math.PI) / 5))), globe, 0, 0.55)
    for (let i = 1; i < 4; i++) {
      const wide = globe * Math.sin((i * Math.PI) / 4)
      draw.oval(`lat${i}`, cx, cy - (globe / 2) * Math.cos((i * Math.PI) / 4), wide, wide * 0.2, 0, 0.55)
    }
    draw.oval('rim', cx, cy, globe, globe)
    const tilt = box.w < 600 ? 1.05 : 0.5
    draw.oval('path', cx, cy, R * 2, R * 2 * tilt, 0, 0.3 * span(b, 0.1, 0.4))
    words.forEach((item, i) => {
      const angle = (i / words.length) * TAU + b * 3.4 + time * 0.12
      const near = Math.sin(angle)
      const k = back(span(b, 0.1 + i * 0.05, 0.45 + i * 0.05))
      // Never wider than the screen, however near.
      const scale = Math.min(mix(0.7, 1.3, (near + 1) / 2), box.w / 2.6 / item.w + 0.35)
      const reach = Math.min(R * k, (box.w - item.w * scale) / 2)
      word(item, cx + Math.cos(angle) * reach, cy + near * R * tilt * k, scale, clamp(k) * mix(0.45, 1, (near + 1) / 2))
      item.el.style.zIndex = near > 0 ? 2 : 1
    })
    return { x: cx, y: cy }
  },

  // AI Engineering: one prompt, several agents, each sending out more.
  function fanOut(words, draw, box, b, time) {
    const tall = box.w < 600
    const root = tall ? { x: box.x + 10, y: box.y + 16 } : { x: box.x + 30, y: box.y + box.h / 2 }
    words.forEach((item, i) => {
      const share = (i + 0.5) / words.length
      const node = tall ? { x: box.x + box.w * 0.5, y: box.y + box.h * mix(0.16, 1, share) - box.h * 0.1 } : { x: box.x + box.w * 0.47, y: box.y + box.h * share }
      const grown = smooth(span(b, 0.06 + i * 0.12, 0.34 + i * 0.12))
      const entry = { x: node.x - item.w / 2, y: node.y }
      if (tall) {
        draw.line(`trunk${i}`, root.x, root.y, root.x, node.y, span(grown, 0, 0.6))
        draw.line(`arm${i}`, root.x, node.y, entry.x, entry.y, span(grown, 0.6, 1))
      } else draw.line(`trunk${i}`, root.x, root.y, entry.x, entry.y, grown)
      word(item, node.x, node.y, back(span(grown, 0.7, 1)), span(grown, 0.7, 0.9))
      // Its own agents.
      for (let j = 0; j < 5; j++) {
        const k = smooth(span(b, 0.36 + i * 0.1 + j * 0.035, 0.6 + i * 0.1 + j * 0.035))
        const from = tall ? { x: node.x, y: node.y + item.h / 2 } : { x: node.x + item.w / 2, y: node.y }
        const to = tall
          ? { x: box.x + box.w * mix(0.08, 0.92, j / 4), y: from.y + box.h * 0.09 }
          : { x: box.x + box.w * (0.9 + (j % 2) * 0.08), y: node.y + (j - 2) * (box.h / words.length / 5.5) }
        draw.line(`twig${i}${j}`, from.x, from.y, to.x, to.y, k, 0.5)
        draw.square(`leaf${i}${j}`, to.x, to.y, 12, span(k, 0.9, 1))
        const beat = (time * 0.6 + j * 0.21 + i * 0.37) % 1
        draw.square(`beat${i}${j}`, mix(from.x, to.x, beat), mix(from.y, to.y, beat), 6, k === 1 ? 1 : 0)
      }
    })
    return root
  },

  // Quality & Delivery: a check runs down the list, and everything it passes gets its tick.
  function checks(words, draw, box, b) {
    const n = words.length
    const tall = Math.min(box.h / n, 90)
    const top = box.y + (box.h - tall * n) / 2
    const width = Math.min(box.w - 40, 760)
    const left = box.x + (box.w - width) / 2 + 20
    const sweep = span(b, 0.22, 0.86) * n
    const y = top + clamp(sweep, 0, n) * tall
    draw.line('sweep', left - 8, y, left + width, y, sweep > 0 && sweep < n ? 1 : 0)
    words.forEach((item, i) => {
      const k = smooth(span(b, 0.02 + i * 0.025, 0.18 + i * 0.025))
      const passed = span(sweep - i, 0.6, 1.1)
      const line = top + (i + 0.5) * tall
      const x = left + 44 + item.w / 2 + (1 - k) * box.w
      word(item, x, line, 1 + Math.sin(passed * Math.PI) * 0.15, k * mix(0.35, 1, passed))
      draw.line(`tickA${i}`, left, line, left + 8, line + 8, span(passed, 0, 0.4))
      draw.line(`tickB${i}`, left + 8, line + 8, left + 24, line - 10, span(passed, 0.4, 1))
      draw.line(`rule${i}`, left, line + tall / 2, left + width, line + tall / 2, k, 0.2)
    })
    return { x: left + width, y }
  },
]

export default function mount(section) {
  const stage = section.querySelector('.stage')
  const actor = section.querySelector('.actor')
  const projects = section.querySelector('.projects')
  const rows = [...section.querySelectorAll('.row')].map((row, i) => {
    const art = document.createElement('div')
    art.className = 'art'
    art.setAttribute('aria-hidden', 'true')
    row.prepend(art)
    const words = [...row.querySelectorAll('.items li')].map((el) => ({ el, w: 0, h: 0 }))
    return { row, art, draw: pen(art), title: row.querySelector('h3'), words, act: acts[i % acts.length], on: null }
  })
  const margin = () => parseFloat(getComputedStyle(section).getPropertyValue('--margin')) || 24
  let last = ''

  // How far through the scene the page is, counted in screens: act number plus its progress.
  const where = () => {
    const box = section.getBoundingClientRect()
    return { box, t: clamp(-box.top / (box.height - stage.offsetHeight)) * rows.length }
  }

  // The scene's own clock: it stops while a word is pointed at or focused, so it can be read and hit.
  let clock = 0
  function render(_, passed = 0) {
    const { box, t } = where()
    if (box.bottom < 0 || box.top > window.innerHeight) return
    if (!stage.querySelector('.items li:hover, .items :focus-visible')) clock += passed / 1000
    const W = stage.clientWidth
    const H = stage.clientHeight
    const m = margin()
    const now = Math.min(rows.length - 1, Math.floor(t))
    const u = t - now
    const coming = span(window.innerHeight - box.top, 0, window.innerHeight)

    const frame = (i, local) => {
      const set = rows[i]
      const top = set.title.offsetTop + set.title.offsetHeight + 24
      const area = { x: m, y: top, w: W - m * 2, h: H - top - projects.offsetHeight - 32 }
      for (const item of set.words) {
        item.w = item.el.offsetWidth
        item.h = item.el.offsetHeight
      }
      // The first act builds as the section arrives.
      const b = i ? span(local, 0.08, 0.82) : clamp(coming * 0.45 + local * 0.75)
      const title = back(span(b, 0, 0.3))
      set.title.style.transform = `translate(${(1 - title) * -60}px, 0)`
      set.title.style.opacity = clamp(title * 2)
      return set.act(set.words, set.draw, area, b, clock)
    }

    const open = now ? smooth(span(u, 0, 0.16)) : 1
    const before = open < 1 ? frame(now - 1, 1) : null
    let dot = frame(now, u)
    // The new screen grows out of the dot, which then goes to its new place.
    if (before) dot = { x: mix(before.x, dot.x, open), y: mix(before.y, dot.y, open) }

    rows.forEach((set, i) => {
      const on = i === now || (before && i === now - 1)
      if (on !== set.on) {
        set.on = on
        set.row.classList.toggle('is-on', on)
      }
      const clip = i === now && before ? `circle(${open * Math.hypot(W, H)}px at ${before.x}px ${before.y}px)` : ''
      if (set.row.style.clipPath !== clip) set.row.style.clipPath = clip
      // Tells the header what it is over.
      set.row.classList.toggle('is-inverted', i === now && i % 2 === 1 && open > 0.9)
    })
    const tone = (open > 0.5 ? now : now - 1) % 2 ? 'ink' : 'paper'
    if (tone !== last) stage.dataset.field = last = tone
    actor.style.transform = `translate(${dot.x - 11}px, ${dot.y - 11}px)`
  }

  // A word or project reached from the keyboard brings its own screen with it.
  const focus = (event) => {
    if (!event.target.matches(':focus-visible')) return
    const i = rows.findIndex((set) => set.row.contains(event.target))
    const { box, t } = where()
    const inside = box.top <= 0 && box.bottom >= window.innerHeight
    if (i < 0 ? inside : inside && Math.floor(t) === i) return
    const act = i < 0 ? 0 : i
    window.scrollTo({ top: box.top + window.scrollY + ((act + 0.85) / rows.length) * (box.height - stage.offsetHeight), behavior: 'instant' })
    render()
  }

  section.addEventListener('focusin', focus)
  gsap.ticker.add(render)
  render()

  return () => {
    gsap.ticker.remove(render)
    section.removeEventListener('focusin', focus)
    delete stage.dataset.field
    actor.style.transform = ''
    for (const { row, art, title, words } of rows) {
      art.remove()
      row.classList.remove('is-on', 'is-inverted')
      row.style.clipPath = title.style.transform = title.style.opacity = ''
      for (const { el } of words) el.style.transform = el.style.opacity = el.style.zIndex = ''
    }
  }
}
