import { describe, expect, it } from 'vitest'
import { floodAt, GROW, partAt, SEED, SHRINK } from '../../src/scenes/raya.js'

const seed = { x: 500, y: 400 }
const knob = { x: 420, y: 140, size: 90 }
const box = { width: 1440, height: 900 }
const at = (p) => floodAt(p, seed, knob, box)
// Is every corner of the screen under the orange?
const full = ({ x, y, radius }) => [[0, 0], [1440, 0], [0, 900], [1440, 900]].every(([a, b]) => Math.hypot(a - x, b - y) <= radius)

describe('the orange flood', () => {
  it('starts as the dot in the middle and ends as the knob', () => {
    expect(at(0)).toEqual({ dot: { ...seed, size: SEED }, flood: null })
    expect(at(1)).toEqual({ dot: knob, flood: null })
  })

  it('leaves no gap at either hand-over', () => {
    const first = at(GROW[0] + 1e-6).flood
    expect(first.radius).toBeCloseTo(SEED / 2, 2)
    const last = at(SHRINK[1] - 1e-6).flood
    expect([last.x, last.y, last.radius * 2].map(Math.round)).toEqual([knob.x, knob.y, knob.size])
  })

  it('covers the whole screen in between, without a jump', () => {
    for (let p = GROW[1]; p <= SHRINK[0]; p += 0.01) expect(full(at(p).flood)).toBe(true)
    let previous = at(GROW[0] + 0.001).flood.radius
    for (let p = GROW[0] + 0.001; p < SHRINK[1]; p += 0.001) {
      const { radius } = at(p).flood
      expect(Math.abs(radius - previous)).toBeLessThan(20)
      previous = radius
    }
  })

  it('brings the parts in one after another, all of them before the orange leaves', () => {
    for (let p = 0; p <= 1; p += 0.01) {
      for (let i = 1; i < 7; i++) expect(partAt(p, i, 7)).toBeLessThanOrEqual(partAt(p, i - 1, 7))
    }
    expect(partAt(SHRINK[0], 6, 7)).toBe(1)
  })
})
