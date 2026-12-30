// Skills as a motion graphic: one full screen for each group, the words themselves built into what
// the group does, with the orange dot as the actor. Between screens the dot floods the whole view.
// The words are the section's own elements, so picking a skill or a project still works.
// Everything is drawn from the scroll position: transform, opacity and clip-path only.
import { gsap } from './index.js'

const clamp = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v))
const mix = (a, b, k) => a + (b - a) * k
const span = (v, from, to) => clamp((v - from) / (to - from))
const smooth = (k) => k * k * (3 - 2 * k)
const snap = (k) => (k < 0.5 ? 8 * k ** 4 : 1 - (-2 * k + 2) ** 4 / 2) // slow, very fast, slow
const back = (k) => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2 // overshoots, then settles
const TAU = Math.PI * 2
const DEPTH = 1600 // the perspective of every act, as in the stylesheet

// Bars and blocks, made as they are first asked for and reused.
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
    line(key, x1, y1, x2, y2, k = 1, opacity = 1, thick = 2) {
      const length = Math.hypot(x2 - x1, y2 - y1) * k
      put(get('line', key), `translate(${x1}px, ${y1 - 1}px) rotate(${Math.atan2(y2 - y1, x2 - x1)}rad) scale(${length / 100}, ${thick / 2})`, k ? opacity : 0)
    },
    square(key, x, y, size, opacity = 1, turn = 0) {
      put(get('square', key), `translate(${x - 4}px, ${y - 4}px) rotate(${turn}rad) scale(${size / 8})`, opacity)
    },
    // A flat face with its middle at x, y; `then` turns it in space.
    face(kind, key, x, y, w, h, then = '', opacity = 1) {
      const el = get(`face ${kind}`, key)
      // The size changes only with the screen, so this is not an animation of it.
      const size = `${Math.round(w)}x${Math.round(h)}`
      if (el.dataset.size !== size) {
        el.dataset.size = size
        el.style.width = `${Math.round(w)}px`
        el.style.height = `${Math.round(h)}px`
      }
      put(el, `translate3d(${x - w / 2}px, ${y - h / 2}px, 0) ${then}`, opacity)
    },
  }
}

// Puts a word with its middle at x, y, z.
function word(item, x, y, { z = 0, scale = 1, opacity = 1, turn = '' } = {}) {
  item.el.style.transform = `translate3d(${x - item.w / 2}px, ${y - item.h / 2}px, ${z}px) ${turn} scale(${scale})`
  item.el.style.opacity = opacity
}

// Gives a word's tile a set size; it changes only with the screen.
function size(item, w, h) {
  const key = `${Math.round(w)}x${Math.round(h)}`
  if (item.size !== key) {
    item.size = key
    item.pick.style.width = `${Math.round(w)}px`
    item.pick.style.height = `${Math.round(h)}px`
  }
  item.w = Math.round(w)
  item.h = Math.round(h)
}

const fit = (item, width, most = 1) => Math.min(most, width / item.w)

// Where a point ends up on the screen once the camera has turned.
function project(area, x, y, z, rx, ry) {
  const ox = area.W / 2
  const oy = area.H / 2
  const a = (ry * Math.PI) / 180
  const b = (rx * Math.PI) / 180
  const x1 = (x - ox) * Math.cos(a) + z * Math.sin(a)
  const z1 = z * Math.cos(a) - (x - ox) * Math.sin(a)
  const y2 = (y - oy) * Math.cos(b) - z1 * Math.sin(b)
  const z2 = (y - oy) * Math.sin(b) + z1 * Math.cos(b)
  const s = DEPTH / (DEPTH - z2)
  return { x: ox + x1 * s, y: oy + y2 * s }
}

// Each act draws itself for a build of 0 to 1 and says where the dot is.
const acts = [
  // Frontend: components float apart in space, lock into a page, and the page is narrowed.
  function responsive({ words, draw, camera }, area, b) {
    const phone = area.w < 600
    const flat = snap(span(b, 0.4, 0.62))
    const narrow = snap(span(b, 0.74, 0.9))
    const float = 1 - flat
    camera(`rotateX(${52 * float}deg) rotateZ(${(-38 + b * 16) * float}deg) scale(${mix(1, 0.8, float)})`)

    // A phone on its side: more columns, so the blocks keep their height.
    const short = area.h < 240
    const bar = short ? 20 : 36
    const gap = short ? 4 : 8
    const full = area.w
    const slim = area.w * (short ? 0.7 : phone ? 0.76 : 0.4)
    const across = short ? [6, 4] : [phone ? 3 : 4, 2]
    const width = mix(full, slim, narrow)
    const left = area.x + (area.w - width) / 2
    const top = area.y + bar + gap
    const tallness = area.h - bar - gap
    // One block more than there are words, to leave no hole in the page.
    const count = words.length + 1
    const layout = (i, columns, w) => {
      const rows = Math.ceil(count / columns)
      const cw = (w - gap * (columns - 1)) / columns
      const ch = (tallness - gap * (rows - 1)) / rows
      return { x: area.x + (area.w - w) / 2 + (i % columns) * (cw + gap) + cw / 2, y: top + Math.floor(i / columns) * (ch + gap) + ch / 2, w: cw, h: ch }
    }
    const open = smooth(span(b, 0.44, 0.62))
    draw.line('top', left, area.y, left + width, area.y, open)
    draw.line('bar', left, area.y + bar - 2, left + width, area.y + bar - 2, open)
    for (let i = 0; i < 3; i++) draw.square(`key${i}`, left + 14 + i * 18, area.y + bar / 2, 9, open)

    for (let i = 0; i < count; i++) {
      const wide = layout(i, across[0], full)
      const thin = layout(i, across[1], slim)
      const at = { x: mix(wide.x, thin.x, narrow), y: mix(wide.y, thin.y, narrow), w: mix(wide.w, thin.w, narrow), h: mix(wide.h, thin.h, narrow) }
      const k = span(b, 0.19 + i * 0.014, 0.4 + i * 0.014)
      const z = float * (((i * 7) % 4) * 70 - 60) + (1 - back(k)) * 900
      const item = words[i]
      if (!item) {
        draw.face('spare', 'spare', at.x, at.y, wide.w, wide.h, `translateZ(${z}px) scale(${at.w / wide.w}, ${at.h / wide.h})`, clamp(k * 3))
        continue
      }
      // Like any page, it changes size at a breakpoint; in between it only shrinks to stay in its cell.
      const cell = narrow > 0.5 ? thin : wide
      size(item, cell.w, cell.h)
      word(item, at.x, at.y, { z, scale: Math.min(1, at.w / item.w, at.h / item.h) * (1 - 0.45 * Math.sin(narrow * Math.PI)), opacity: clamp(k * 3) })
    }
    const handle = { x: left + width + 16, y: top + tallness / 2 }
    return flat < 1 ? { x: mix(area.x + area.w * 0.9, handle.x, flat), y: mix(area.y, handle.y, flat) } : handle
  },

  // Backend: a flight through the layers a request passes, which then close up into a rack.
  function request({ words, draw, camera }, area, b, time) {
    camera('')
    const phone = area.w < 600
    const columns = phone ? 2 : 3
    const rows = Math.ceil(words.length / columns)
    const n = words.length
    const cx = area.x + area.w / 2
    const cy = area.y + area.h / 2
    const D = 560
    const flown = span(b, 0.16, 0.72) * (n + 0.6) - 1.2
    const rack = snap(span(b, 0.72, 0.94))
    const cw = area.w / columns
    const ch = Math.min(area.h / rows, Math.max(130, area.H * 0.14))
    const head = (area.h - ch * rows) / 2
    words.forEach((item, i) => {
      const z = (flown - i) * D
      const side = i % 2 ? 1 : -1
      const fx = cx + side * area.w * (phone ? 0.16 : 0.2)
      const fy = cy + (((i * 5) % 3) - 1) * area.h * 0.22
      const grid = { x: area.x + ((i % columns) + 0.5) * cw, y: area.y + head + (Math.floor(i / columns) + 0.5) * ch }
      // Faint far off, gone once it is past the camera.
      const seen = span(z, -D * 3.5, -D * 1.5) * (1 - span(z, 260, 520)) * span(b, 0.18, 0.28)
      word(item, mix(fx, grid.x, rack), mix(fy, grid.y, rack), {
        z: mix(Math.min(z, 600), 0, rack),
        scale: mix(phone ? 1.2 : 1.7, Math.min(fit(item, cw - 10, phone ? 1 : 1.15), (ch - 16) / item.h), rack),
        opacity: mix(seen, 1, rack),
      })
      // Each layer is a frame flown through, then the slot it sits in. It is drawn as four lines,
      // placed in perspective by hand: a box that size would be repainted all the way in.
      const s = DEPTH / (DEPTH - mix(Math.min(z, 600), 0, rack))
      const gx = cx + (mix(cx, grid.x, rack) - cx) * s
      const gy = cy + (mix(cy, grid.y, rack) - cy) * s
      const turn = ((1 - rack) * side * (4 + i) * Math.PI) / 180
      const hw = (mix(area.w * 0.92, cw - 8, rack) / 2) * s
      const hh = (mix(area.h * 0.96, ch - 10, rack) / 2) * s
      const corner = (u, v) => [gx + u * hw * Math.cos(turn) - v * hh * Math.sin(turn), gy + u * hw * Math.sin(turn) + v * hh * Math.cos(turn)]
      const points = [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)]
      points.forEach((from, j) => draw.line(`gate${i}-${j}`, ...from, ...points[(j + 1) % 4], 1, mix(seen * 0.7, 0.45, rack)))
    })
    // Speed, streaking out from the middle.
    for (let i = 0; i < 18; i++) {
      const angle = (i / 18) * TAU + 0.3
      const go = (b * 5 + time * 0.35 + i * 0.37) % 1
      const from = go * go * area.w * 0.6 + 30
      const to = from + go * 120
      draw.line(`rush${i}`, cx + Math.cos(angle) * from, cy + Math.sin(angle) * from * 0.6, cx + Math.cos(angle) * to, cy + Math.sin(angle) * to * 0.6,
        (1 - rack) * span(b, 0.1, 0.2), 0.45)
    }
    const last = { x: area.x + (((n - 1) % columns) + 0.5) * cw, y: area.y + head + (rows - 0.5) * ch - ch * 0.5 }
    return { x: mix(cx + Math.sin(b * 14) * 24, last.x, rack), y: mix(cy + Math.cos(b * 11) * 16, last.y, rack) }
  },

  // Databases: solid blocks of storage drop onto one another as the camera comes round.
  function records({ words, draw, camera }, area, b, time) {
    const n = words.length
    const cx = area.x + area.w / 2
    // Where four will not stack, they make two stacks of two.
    const stacks = area.h < 260 ? 2 : 1
    const rows = Math.ceil(n / stacks)
    const w = Math.min(area.w * (stacks > 1 ? 0.34 : 0.68), Math.max(620, area.h * 0.9))
    const d = w * (stacks > 1 ? 0.22 : 0.34)
    const gap = stacks > 1 ? 6 : 14
    const h = Math.min((area.h - d * 0.45 - gap * rows) / (rows + (area.H < 700 ? 0.8 : 0.4)), Math.max(96, area.H * 0.09))
    const floor = area.y + (area.h + (h + gap) * rows) / 2
    const column = (i) => cx + ((i % stacks) - (stacks - 1) / 2) * w * 1.3
    const rx = -20
    const ry = mix(-52, -22, smooth(span(b, 0.05, 0.95))) + Math.sin(time * 0.5) * 2
    camera(`rotateX(${rx}deg) rotateY(${ry}deg)`)
    let top = floor
    let under = column(0)
    words.forEach((item, i) => {
      const k = span(b, 0.16 + i * 0.17, 0.34 + i * 0.17)
      const rest = floor - (h + gap) * Math.floor(i / stacks) - h / 2
      const x = column(i)
      const y = rest - (1 - k * k) * (area.H * 0.8)
      const squash = Math.sin(span(k, 0.82, 1) * Math.PI) * 0.08
      const shown = clamp(k * 4)
      size(item, w, h)
      word(item, x, y, { z: d / 2, scale: 1 + squash, opacity: shown })
      draw.face('lid', `lid${i}`, x, y - h / 2, w, d, 'rotateX(90deg)', shown)
      draw.face('side', `side${i}`, x + w / 2, y, d, h, 'rotateY(90deg)', shown)
      if (k > 0.8) {
        top = rest - h / 2
        under = x
      }
    })
    // The ground it is stacked on.
    for (let i = 0; i < 4; i++) draw.face('frame', `ring${i}`, cx, floor + 2, w * stacks * (1.15 + i * 0.18), d * (1.3 + i * 0.3), 'rotateX(90deg)', 0.35 - i * 0.07)
    const spot = project(area, under - w * 0.36, top, 0, rx, ry)
    return { x: spot.x, y: spot.y - 16 }
  },

  // 3D & Creative: a solid turning in a wire cage, with the tools in orbit around them.
  function orbit({ words, draw, camera }, area, b, time) {
    camera('')
    const phone = area.w < 600
    const cx = area.x + area.w / 2
    const cy = area.y + area.h / 2
    const side = Math.min(area.h * 0.34, area.w * (phone ? 0.34 : 0.22))
    const grow = back(span(b, 0.08, 0.34))
    const rx = -24 + b * 200 + time * 14
    const ry = b * 320 + time * 20
    const faces = ['', 'rotateY(180deg)', 'rotateY(90deg)', 'rotateY(-90deg)', 'rotateX(90deg)', 'rotateX(-90deg)']
    faces.forEach((turn, i) => {
      draw.face(['cube', 'cube', 'side', 'side', 'lid', 'lid'][i], `core${i}`, cx, cy, side, side, `rotateX(${rx}deg) rotateY(${ry}deg) ${turn} translateZ(${side / 2}px) scale(${grow})`, clamp(grow))
      draw.face('frame', `cage${i}`, cx, cy, side, side, `rotateX(${-ry * 0.5}deg) rotateZ(${rx * 0.4}deg) ${turn} translateZ(${side * 0.85}px) scale(${grow * 1.7})`, clamp(grow) * 0.45)
    })
    words.forEach((item, i) => {
      const k = back(span(b, 0.18 + i * 0.05, 0.5 + i * 0.05))
      if (phone) {
        // No room to go round: they swing into two columns on either side of the solid.
        const y = area.y + ((i + 0.5) * area.h) / words.length
        const x = cx + (i % 2 ? 1 : -1) * area.w * (0.25 + Math.sin(b * 3 + i) * 0.02)
        word(item, x, y, { z: (1 - k) * -700, opacity: clamp(k), turn: `rotateY(${(1 - k) * 90}deg)` })
        return
      }
      const angle = (i / words.length) * TAU + b * 4 + time * 0.12
      const near = Math.sin(angle)
      // Room left for how much nearer makes things wider.
      const R = Math.max(0, (area.w / 2 - item.w * 0.75) / 1.3) * k
      word(item, cx + Math.cos(angle) * R, cy + near * area.h * 0.28 * k, {
        z: near * 320 - (1 - k) * 900,
        opacity: clamp(k) * mix(0.3, 1, smooth((near + 1) / 2)),
      })
      item.el.style.zIndex = near > 0 ? 2 : 1
    })
    return { x: cx, y: cy }
  },

  // AI Engineering: one prompt, three agents, each splitting again and again.
  function fanOut({ words, draw, camera }, area, b, time) {
    const tall = area.w < 600
    camera(tall ? '' : `rotateY(${mix(-24, 0, smooth(span(b, 0, 0.85)))}deg) scale(${mix(1.12, 1, smooth(span(b, 0, 0.85)))})`)
    const root = tall ? { x: area.x + 10, y: area.y + 14 } : { x: area.x + 16, y: area.y + area.h / 2 }
    const band = area.h / words.length
    words.forEach((item, i) => {
      const node = tall
        ? { x: area.x + area.w / 2 + 14, y: area.y + band * i + 32 }
        : { x: area.x + area.w * 0.3, y: area.y + band * (i + 0.5) }
      const grown = snap(span(b, 0.08 + i * 0.08, 0.3 + i * 0.08))
      const entry = { x: node.x - item.w / 2, y: node.y }
      if (tall) {
        draw.line(`trunk${i}`, root.x, root.y, root.x, node.y, span(grown, 0, 0.6), 1, 3)
        draw.line(`arm${i}`, root.x, node.y, entry.x, entry.y, span(grown, 0.6, 1), 1, 3)
      } else draw.line(`trunk${i}`, root.x, root.y, entry.x, entry.y, grown, 1, 4)
      word(item, node.x, node.y, { scale: back(span(grown, 0.65, 1)) * fit(item, area.w - 40), opacity: span(grown, 0.65, 0.85) })

      // Split in three, three times over: 27 ends for each agent.
      const start = tall ? { x: node.x, y: node.y + item.h / 2 } : { x: node.x + item.w / 2, y: node.y }
      const reach = tall ? band - item.h - 26 : area.x + area.w - 8 - start.x
      const spread = tall ? area.w - 20 : band * 0.94
      const tip = (level, j) => {
        if (!level) return start
        const share = (j + 0.5) / 3 ** level - 0.5
        const far = reach * [0, 0.34, 0.66, 1][level]
        return tall ? { x: mix(start.x, area.x + area.w / 2, level / 3) + share * spread, y: start.y + far } : { x: start.x + far, y: start.y + share * spread }
      }
      for (let level = 1; level <= 3; level++) {
        const from = 0.3 + i * 0.08 + (level - 1) * 0.13
        for (let j = 0; j < 3 ** level; j++) {
          const k = snap(span(b, from + j * 0.002, from + 0.16 + j * 0.002))
          const a = tip(level - 1, Math.floor(j / 3))
          const z = tip(level, j)
          draw.line(`twig${i}-${level}-${j}`, a.x, a.y, z.x, z.y, k, level === 1 ? 0.9 : 0.45, 4 - level)
          if (level === 3 && j % 3 === 1) {
            const pulse = Math.max(0, Math.sin(time * 4 + j * 0.9 + i * 2))
            draw.square(`leaf${i}-${j}`, z.x, z.y, Math.min(tall ? 6 : 10, spread / 14) * back(span(k, 0.7, 1)) * (1 + pulse * 0.8), span(k, 0.7, 0.9))
          }
        }
      }
    })
    return root
  },

  // Quality & Delivery: each check flips down like a departure board and is stamped as passed.
  function checks({ words, draw, camera }, area, b) {
    const n = words.length
    // Two boards side by side where one would be too tall for the screen.
    const boards = area.h / n < 32 ? 2 : 1
    const rows = Math.ceil(n / boards)
    const tall = Math.min(area.h / rows, Math.max(92, area.H * 0.09))
    const all = Math.min(area.w, Math.max(900, area.H * 1.1))
    const width = (all - 12 * (boards - 1)) / boards
    const top = area.y + (area.h - tall * rows) / 2
    let shake = 0
    let y = top
    let x = area.x
    words.forEach((item, i) => {
      const flip = span(b, 0.1 + i * 0.045, 0.28 + i * 0.045)
      const passed = span(b, 0.42 + i * 0.065, 0.52 + i * 0.065)
      const line = top + ((i % rows) + 0.5) * tall
      const left = area.x + (area.w - all) / 2 + Math.floor(i / rows) * (width + 12)
      const down = back(flip)
      const turn = `rotateX(${(1 - down) * -100}deg)`
      // The stamp: it lands from above the page and the board takes the knock.
      shake += Math.sin(span(passed, 0.6, 1) * Math.PI) * 6 * (i % 2 ? 1 : -1)
      draw.face('frame', `board${i}`, left + width / 2, line, width, tall - 8, turn, clamp(flip * 2) * 0.55)
      word(item, left + 12 + (item.w * fit(item, width * 0.7)) / 2, line, { scale: fit(item, width * 0.7), opacity: clamp(flip * 2), turn })
      const at = left + width - Math.min(tall, 56)
      const k = tall / 60
      const drop = 1 + (1 - snap(passed)) * 4
      draw.line(`tickA${i}`, at - 14 * k * drop, line, at - 2 * k, line + 12 * k * drop, passed ? 1 : 0, clamp(passed * 2), 6)
      draw.line(`tickB${i}`, at - 2 * k, line + 12 * k * drop, at + 22 * k * drop, line - 14 * k * drop, passed ? 1 : 0, clamp(passed * 2), 6)
      if (passed) {
        y = line
        x = left
      }
    })
    camera(`translate3d(${shake * 0.4}px, ${shake}px, 0)`)
    return { x: Math.max(x, area.x + (area.w - all) / 2) - 2, y }
  },
]

export default function mount(section) {
  const stage = section.querySelector('.stage')
  const actor = section.querySelector('.actor')
  const projects = section.querySelector('.projects')
  const flood = stage.appendChild(document.createElement('i'))
  flood.className = 'flood'
  flood.setAttribute('aria-hidden', 'true')

  const rows = [...section.querySelectorAll('.row')].map((row, i) => {
    const make = (name) => {
      const el = document.createElement('div')
      el.className = name
      el.setAttribute('aria-hidden', 'true')
      return el
    }
    const art = make('art')
    row.prepend(art)
    // The group's name again, letter by letter, so it can fill the screen and then get out of the way.
    const title = row.querySelector('h3')
    const banner = row.appendChild(make('banner'))
    const letters = [...title.textContent].map((letter) => {
      const el = banner.appendChild(document.createElement('span'))
      el.textContent = letter === ' ' ? '\u00a0' : letter
      return el
    })
    const list = row.querySelector('.items')
    const words = [...list.children].map((el) => ({ el, pick: el.querySelector('.pick'), w: 0, h: 0, size: '' }))
    let view = null
    const camera = (transform) => {
      if (transform !== view) art.style.transform = list.style.transform = view = transform
    }
    return { row, art, banner, letters, title, list, words, draw: pen(art), camera, act: acts[i % acts.length], on: null }
  })
  const margin = () => parseFloat(getComputedStyle(section).getPropertyValue('--margin')) || 24
  let last = ''

  // How far through the scene the page is, counted in screens: act number plus its progress.
  const where = () => {
    const box = section.getBoundingClientRect()
    return { box, t: clamp(-box.top / (box.height - stage.offsetHeight)) * rows.length }
  }

  // The name arrives huge in the middle, then takes its place in the corner.
  function headline(set, b, W, H) {
    const { banner, title, letters } = set
    const small = parseFloat(getComputedStyle(title).fontSize) / parseFloat(getComputedStyle(banner).fontSize)
    const big = Math.min(1, (W * 0.9) / banner.offsetWidth)
    const move = snap(span(b, 0.15, 0.3))
    const x = mix((W - banner.offsetWidth * big) / 2, title.offsetLeft, move)
    const y = mix((H - banner.offsetHeight * big) / 2, title.offsetTop, move)
    banner.style.transform = `translate(${x}px, ${y}px) scale(${mix(big, small, move)})`
    letters.forEach((letter, i) => {
      const k = span(b, i * 0.004, 0.07 + i * 0.004)
      letter.style.transform = `translateY(${(1 - back(k)) * 0.9}em) rotate(${(1 - k) * 24}deg)`
      letter.style.opacity = clamp(k * 2)
    })
  }

  // The scene's own clock: it stops while a word is pointed at or focused, so it can be read and hit.
  let clock = 0
  // Each act's pieces are made one per tick while the section is still on its way, not as it arrives.
  let warm = 0
  function render(_, passed = 0) {
    const { box, t } = where()
    const away = box.bottom < 0 || box.top > window.innerHeight
    if (away && warm >= rows.length) return
    if (!stage.querySelector('.items li:hover, .items :focus-visible')) clock += passed / 1000
    const W = stage.clientWidth
    const H = stage.clientHeight
    const m = margin()
    const now = Math.min(rows.length - 1, Math.floor(t))
    const u = t - now
    const coming = span(window.innerHeight - box.top, 0, window.innerHeight)

    const frame = (i, local) => {
      const set = rows[i]
      const top = set.title.offsetTop + set.title.offsetHeight + 20
      const area = { x: m, y: top, w: W - m * 2, h: H - top - projects.offsetHeight - 36, W, H }
      for (const item of set.words) {
        if (item.size) continue
        item.w = item.el.offsetWidth
        item.h = item.el.offsetHeight
      }
      // The first act starts building while the section is still arriving.
      const b = i ? span(local, 0.14, 0.8) : clamp(coming * 0.08 + span(local, 0, 0.76))
      headline(set, i ? b : clamp(coming * 0.1 + local * 1.2), W, H)
      return set.act(set, area, b, clock)
    }
    if (warm < rows.length) frame(warm++, 1)
    if (away) return

    // Changing screens: the dot swells until it is all there is, and the next one opens inside it.
    const swell = now ? smooth(span(u, 0, 0.09)) : 1
    const open = now ? smooth(span(u, 0.08, 0.18)) : 1
    const changing = now && open < 1
    const before = changing ? frame(now - 1, 1) : null
    let dot = frame(now, u)
    const from = before ?? dot
    const reach = Math.hypot(W, H)
    flood.style.opacity = changing ? 1 : 0
    flood.style.transform = `translate(${from.x - 50}px, ${from.y - 50}px) scale(${changing ? mix(0.22, reach / 50, swell) : 0})`

    rows.forEach((set, i) => {
      const on = i === now || (changing && i === now - 1)
      if (on !== set.on) {
        set.on = on
        set.row.classList.toggle('is-on', on)
      }
      const coming = i === now && changing
      const clip = coming ? `circle(${open * reach}px at ${from.x}px ${from.y}px)` : ''
      if (set.row.style.clipPath !== clip) set.row.style.clipPath = clip
      set.row.style.zIndex = i === now ? 3 : 1
      // The screen being left is pushed into.
      set.row.style.transform = changing && i === now - 1 ? `scale(${1 + swell * 0.18})` : ''
      // Tells the header what it is over.
      set.row.classList.toggle('is-inverted', i === now && i % 2 === 1 && open > 0.9)
    })
    const tone = (open > 0.5 ? now : now - 1) % 2 ? 'ink' : 'paper'
    if (tone !== last) stage.dataset.field = last = tone
    // Gone while it is the flood, then it lands in the new screen.
    const landed = changing ? span(u, 0.13, 0.19) : 1
    actor.style.opacity = changing && !landed ? 0 : 1
    actor.style.transform = `translate(${dot.x - 11}px, ${dot.y - 11}px) scale(${changing ? mix(0.6, 1, back(landed)) : 1})`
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
    actor.style.transform = actor.style.opacity = ''
    flood.remove()
    for (const { row, art, banner, list, words } of rows) {
      art.remove()
      banner.remove()
      row.classList.remove('is-on', 'is-inverted')
      row.style.clipPath = row.style.transform = row.style.zIndex = list.style.transform = ''
      for (const { el, pick } of words) {
        el.style.transform = el.style.opacity = el.style.zIndex = ''
        pick.style.width = pick.style.height = ''
      }
    }
  }
}
