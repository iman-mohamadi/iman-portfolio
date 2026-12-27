import { describe, expect, it } from 'vitest'
import { CENTRE, COUNT, GARMENTS, garmentOf, hangAt, nearest, snapped, SPACING, still, swing } from '../../src/scenes/store.js'

describe('the clothes rail', () => {
  it('starts with the T-shirt in the middle, between the other two', () => {
    expect(nearest(0)).toBe(1)
    expect([0, 1, 2].map((i) => hangAt(i, 0))).toEqual([CENTRE - SPACING, CENTRE, CENTRE + SPACING])
  })

  it('wraps in both directions, always with one garment in the middle', () => {
    expect(COUNT % GARMENTS.length).toBe(0)
    for (let step = -30; step <= 30; step++) {
      const offset = step * SPACING
      expect(hangAt(nearest(offset), offset)).toBe(CENTRE)
      const places = new Set(Array.from({ length: COUNT }, (_, i) => hangAt(i, offset)))
      expect(places.size).toBe(COUNT)
    }
    expect(snapped(SPACING * 2.4)).toBe(SPACING * 2)
  })

  const settle = (garment, seconds) => {
    const state = { angle: 0, velocity: 0 }
    for (let t = 0; t < 0.3; t += 1 / 60) swing(state, garment, 600, 1 / 60)
    const pushed = state.angle
    let crossings = 0
    for (let t = 0, last = state.angle; t < seconds; t += 1 / 60) {
      swing(state, garment, 0, 1 / 60)
      if (Math.sign(state.angle) !== Math.sign(last)) crossings++
      last = state.angle
    }
    return { pushed, crossings, state }
  }

  it('trails behind a moving hanger, swings, and comes to rest', () => {
    const { pushed, crossings, state } = settle(garmentOf(1), 12)
    expect(pushed).toBeGreaterThan(3)
    expect(crossings).toBeGreaterThan(2)
    expect(still(state)).toBe(true)
  })

  it('swings each garment differently, and the longer one more slowly', () => {
    const [, tee, hoodie] = GARMENTS
    expect(new Set(GARMENTS.map((g) => g.length)).size).toBe(GARMENTS.length)
    expect(new Set(GARMENTS.map((g) => g.damping)).size).toBe(GARMENTS.length)
    expect(settle(hoodie, 3).crossings).toBeLessThan(settle(tee, 3).crossings)
  })

  it('stays stable through a very slow frame', () => {
    const state = swing({ angle: 0, velocity: 0 }, GARMENTS[1], 5000, 4)
    expect(Math.abs(state.angle)).toBeLessThan(30)
  })
})
