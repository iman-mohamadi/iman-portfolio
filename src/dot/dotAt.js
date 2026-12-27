// The maths of the travelling dot (spec section 4). No DOM and no state: the same
// scroll position and boxes always give the same answer, so scrolling back mirrors itself.
//
// A rect is { x, y, size }: centre and diameter in viewport pixels.
// A hop is { from, to, start, end, arc, bow }: station ids, scroll range, and how far the path
// bulges upward and sideways, in pixels.

// Where the station sits on screen when the dot arrives and leaves, as a share of its height.
export const ARRIVE_AT = 0.6
export const LEAVE_AT = 0.35
export const ARC = 0.12
// A phone held sideways: a section fills the screen, so its station can sit near either edge.
export const SHORT = { height: 600, arrive: 0.9, leave: 0.08 }

const clamp = (value, min, max) => Math.min(Math.max(value, min), max)
const mix = (a, b, p) => a + (b - a) * p

// Stations in page order become hops. A station with no rect is left out.
// `arrive` and `leave` are a screen share, or a function returning a scroll position (for pins)
// or nothing, which means the usual share.
export function hopsFrom(stations, rects, { scrollY, width = 0, height, maxScroll }) {
  const present = stations.filter((s) => rects[s.id]).sort((a, b) => a.order - b.order)
  const scrollFor = (value, id, fallback) => {
    if (typeof value === 'function') {
      const position = value()
      if (position != null) return position
      value = null
    }
    return rects[id].y + scrollY - (value ?? fallback) * height
  }
  let free = 0
  const short = height < SHORT.height && width > height
  const arriveAt = short ? SHORT.arrive : ARRIVE_AT
  const leaveAt = short ? SHORT.leave : LEAVE_AT

  return present.slice(1).map((to, i) => {
    const from = present[i]
    // Never before the previous landing, and always reachable on this page.
    const start = clamp(scrollFor(from.leave, from.id, leaveAt), free, Math.max(free, maxScroll - 1))
    const end = clamp(scrollFor(to.arrive, to.id, arriveAt), start + 1, Math.max(start + 1, maxScroll))
    free = end
    return { from: from.id, to: to.id, start, end, arc: (to.arc ?? ARC) * height, bow: (to.bow ?? 0) * width }
  })
}

// Returns { at: id } when the dot rests on a station, or its flight { x, y, size, p, from, to }.
export function dotAt(hops, scrollY, rects) {
  const path = hops.filter((hop) => rects[hop.from] && rects[hop.to])
  if (!path.length) return null

  const hop = path.find((h) => scrollY < h.end)
  if (!hop) return { at: path.at(-1).to }
  if (scrollY <= hop.start) return { at: hop.from }

  const p = (scrollY - hop.start) / (hop.end - hop.start)
  const a = rects[hop.from]
  const b = rects[hop.to]
  return {
    // Sideways leads and falling follows, like something tossed: out early, back late.
    x: mix(a.x, b.x, p) + Math.sin(Math.PI * p ** 0.55) * (hop.bow ?? 0),
    y: mix(a.y, b.y, p) - Math.sin(p * Math.PI) * hop.arc,
    size: mix(a.size, b.size, p),
    p,
    from: hop.from,
    to: hop.to,
  }
}
