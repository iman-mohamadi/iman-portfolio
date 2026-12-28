// One tick: read every station box, work out where the dot is, then write.
import { gsap } from 'gsap'
import { dotAt, hopsFrom } from './dotAt.js'
import { stations } from './stations.js'
import { attachThrow } from './attachThrow.js'
import { areas, inside } from './fields.js'

export const BASE = 100 // px size of the dot element before scaling
const MAX_STRETCH = 0.25 // scale up to 1.25 / 0.8
const STRETCH_PER_PX = 0.006 // per pixel moved in one 60fps frame

export function startEngine(dot, { zone, debug } = {}) {
  let resting = null // the station showing its own element
  let last = null
  let squash = 0
  const hand = attachThrow(zone)

  // The small viewport's height: it holds still while a phone's address bar comes and goes,
  // so the hops do not move under the thumb.
  const ruler = document.body.appendChild(document.createElement('div'))
  ruler.setAttribute('aria-hidden', 'true')
  ruler.style.cssText = 'position:fixed;top:0;left:0;width:0;height:100vh;height:100svh;visibility:hidden;pointer-events:none'

  function read() {
    const height = ruler.offsetHeight || window.innerHeight
    const view = {
      scrollY: window.scrollY,
      width: document.documentElement.clientWidth,
      height,
      maxScroll: document.documentElement.scrollHeight - window.innerHeight,
    }
    const rects = {}
    for (const { id, el } of stations) {
      const box = el.getBoundingClientRect()
      if (box.width) rects[id] = { x: box.left + box.width / 2, y: box.top + box.height / 2, size: box.width }
    }
    return { view, rects, dark: areas('ink') }
  }

  function tick() {
    const { view, rects, dark } = read()
    const list = [...stations]
    const hops = hopsFrom(list, rects, view)
    // A page with a single station has no hops: the dot simply stays there.
    const only = list.find((s) => rects[s.id])
    const state = hops.length ? dotAt(hops, view.scrollY, rects) : only ? { at: only.id } : null

    write(list, state, rects, view, dark)
    debug?.draw({ hops, rects, state, view })
  }

  function write(list, state, rects, view, dark) {
    const path = state && (state.at ? rects[state.at] : state) // where the scroll wants the dot
    const frames = gsap.ticker.deltaRatio()
    const home = list.find((s) => s.id === state?.at)
    // While thrown, the travelling dot is out and no station shows its own element.
    // `grab` and `ink` may depend on what the station is doing at the moment.
    const is = (value) => (typeof value === 'function' ? value() : Boolean(value))
    const grabbable = is(home?.grab)
    const thrown = hand.step(frames, path, view, grabbable)
    const at = thrown ? null : (state?.at ?? null)

    // Hand-over: in this one frame the dot hides and the station's element shows, or back.
    for (const station of list) {
      const hidden = state && station.id !== at ? 'hidden' : ''
      if (station.el.style.visibility !== hidden) station.el.style.visibility = hidden
    }
    // Arriving and leaving follow the scroll: a thrown dot has not left its station.
    // Compared by station, not id: the next page may use the same id for a new one.
    const rest = list.find((s) => s.id === state?.at) ?? null
    if (rest !== resting) {
      if (resting && stations.has(resting)) resting.onLeave?.()
      rest?.onArrive?.()
      resting = rest
    }
    // On an orange field the dot is ink.
    dot.classList.toggle('is-ink', Boolean(thrown) && is(home?.ink))

    hand.place(thrown || grabbable ? (thrown ? { x: thrown.x, y: thrown.y, size: path.size } : path) : null)

    if (!state) {
      dot.style.visibility = 'hidden'
      last = null
      return
    }

    const place = thrown ? { x: thrown.x, y: thrown.y, size: path.size } : path
    const dx = last ? place.x - last.x : 0
    const dy = last ? place.y - last.y : 0
    // No stretch at either end of a hop, so the hand-over is always circle to circle.
    const near = at ? 0 : thrown ? 1 : Math.min(1, 4 * state.p * (1 - state.p))
    const target = Math.min(MAX_STRETCH, (Math.hypot(dx, dy) / frames) * STRETCH_PER_PX) * near
    squash += (target - squash) * Math.min(1, 0.25 * frames)
    if (at || squash < 0.002) squash = 0
    last = place
    // The dot passes behind words: it only ever darkens paper and lightens ink, so letters stay on top.
    dot.classList.toggle('is-over-ink', inside(dark, place.x, place.y))

    let transform = `translate3d(${place.x - BASE / 2}px, ${place.y - BASE / 2}px, 0)`
    if (squash) {
      // Turn to the direction of travel, stretch, turn back.
      const angle = Math.atan2(dy, dx)
      transform += ` rotate(${angle}rad) scale(${1 + squash}, ${1 / (1 + squash)}) rotate(${-angle}rad)`
    }
    dot.style.transform = `${transform} scale(${place.size / BASE})`
    dot.style.visibility = at ? 'hidden' : 'visible'
  }

  gsap.ticker.add(tick)

  return () => {
    gsap.ticker.remove(tick)
    hand.destroy()
    ruler.remove()
    for (const { el } of stations) el.style.visibility = ''
    dot.style.visibility = 'hidden'
    debug?.destroy()
  }
}
