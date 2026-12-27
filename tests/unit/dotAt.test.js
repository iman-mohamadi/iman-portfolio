import { describe, expect, it } from 'vitest'
import { dotAt, hopsFrom } from '../../src/dot/dotAt.js'

const height = 900
const maxScroll = 3000
const stations = [
  { id: 'c', order: 3 },
  { id: 'a', order: 1 },
  { id: 'b', order: 2 },
]
const page = { a: { x: 100, y: 400, size: 24 }, b: { x: 900, y: 1500, size: 72 }, c: { x: 200, y: 2800, size: 16 } }

// Station boxes on screen at a scroll position.
const rectsAt = (scrollY, only = ['a', 'b', 'c']) =>
  Object.fromEntries(only.map((id) => [id, { ...page[id], y: page[id].y - scrollY }]))

function frame(scrollY, only) {
  const rects = rectsAt(scrollY, only)
  const hops = hopsFrom(stations, rects, { scrollY, height, maxScroll })
  const dot = dotAt(hops, scrollY, rects)
  return { rects, hops, dot, place: dot && (dot.at ? rects[dot.at] : dot) }
}

const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)

describe('dotAt', () => {
  it('starts on the first station and ends on the last', () => {
    expect(frame(0).dot).toEqual({ at: 'a' })
    expect(frame(maxScroll).dot).toEqual({ at: 'c' })
  })

  it('matches both stations exactly at the ends of a hop', () => {
    const { hops } = frame(0)
    for (const hop of hops) {
      for (const [scrollY, id] of [[hop.start, hop.from], [hop.end, hop.to]]) {
        expect(frame(scrollY).dot).toEqual({ at: id })
      }
      for (const [scrollY, id] of [[hop.start + 1e-6, hop.from], [hop.end - 1e-6, hop.to]]) {
        const { place, rects } = frame(scrollY)
        expect(distance(place, rects[id])).toBeLessThan(0.001)
        expect(place.size).toBeCloseTo(rects[id].size, 4)
      }
    }
  })

  it('moves without jumps', () => {
    let last = frame(0).place
    for (let y = 1; y <= maxScroll; y++) {
      const next = frame(y).place
      expect(distance(next, last), `at ${y}`).toBeLessThan(4)
      expect(Math.abs(next.size - last.size)).toBeLessThan(1)
      last = next
    }
  })

  it('mirrors itself when scrolling back', () => {
    const ys = Array.from({ length: 61 }, (_, i) => i * 50)
    const down = ys.map((y) => frame(y).place)
    const up = [...ys].reverse().map((y) => frame(y).place)
    expect(up.reverse()).toEqual(down)
  })

  it('skips a missing station', () => {
    const { hops, dot } = frame(1000, ['a', 'c'])
    expect(hops.map((h) => [h.from, h.to])).toEqual([['a', 'c']])
    expect(dot).toMatchObject({ from: 'a', to: 'c' })
    // A hop that names a station with no box is ignored, not fatal.
    expect(dotAt([{ from: 'a', to: 'gone', start: 0, end: 10, arc: 0 }], 5, rectsAt(5))).toBeNull()
    expect(frame(0, ['a']).dot).toBeNull()
  })

  it('keeps hops in order and inside the page', () => {
    const close = { a: page.a, b: { ...page.a, y: 420 }, c: { ...page.a, y: 9999 } }
    const hops = hopsFrom(stations, close, { scrollY: 0, height, maxScroll })
    expect(hops[0].end).toBeGreaterThan(hops[0].start)
    expect(hops[1].start).toBeGreaterThanOrEqual(hops[0].end)
    expect(hops[1].end).toBeLessThanOrEqual(maxScroll)
  })

  it('takes a scroll position from a function, for pinned scenes', () => {
    const pinned = [{ id: 'a', order: 1, leave: () => 100 }, { id: 'b', order: 2, arrive: () => 700 }]
    const [hop] = hopsFrom(pinned, rectsAt(0), { scrollY: 0, height, maxScroll })
    expect([hop.start, hop.end]).toEqual([100, 700])
  })
})

describe('bow', () => {
  it('swings out early and is back by the end', () => {
    const rects = { a: { x: 500, y: 100, size: 10 }, b: { x: 500, y: 600, size: 10 } }
    const hop = { from: 'a', to: 'b', start: 0, end: 100, arc: 0, bow: -80 }
    expect(dotAt([hop], 25, rects).x).toBeLessThan(425) // nearly all the way out
    expect(dotAt([hop], 0.001, rects).x).toBeGreaterThan(499)
    expect(dotAt([hop], 99.999, rects).x).toBeCloseTo(500, 1)
  })

  it('on a phone held sideways, lands near the bottom edge and leaves near the top', () => {
    const two = stations.filter((station) => station.id !== 'c')
    const [hop] = hopsFrom(two, rectsAt(0), { scrollY: 0, width: 800, height: 360, maxScroll })
    expect(hop.start).toBeCloseTo(page.a.y - 0.08 * 360)
    expect(hop.end).toBeCloseTo(page.b.y - 0.9 * 360)
  })
})
