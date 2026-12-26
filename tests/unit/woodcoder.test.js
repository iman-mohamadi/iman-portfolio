import { describe, expect, it } from 'vitest'
import { toDrawing } from '../../src/three/iso.js'
import { CORNER, DRAWER, drawerAt, drawersAt, drawersFor, GAP, NARROW, stepFor, STEPS, WIDE, widthFor } from '../../src/scenes/woodcoder.js'

const shown = (width) => drawersAt(width).filter((d) => d.shown)

describe('the drawer unit', () => {
  it('starts exactly on the drawing', () => {
    const [bottom] = drawersAt(NARROW)
    const drawn = toDrawing(bottom.x, bottom.y + DRAWER, CORNER.z)
    // Top left of the lowest drawer in woodcoder.svg.
    expect(drawn.x).toBeCloseTo(146.1, 0)
    expect(drawn.y).toBeCloseTo(114.7, 0)
    expect(bottom.width).toBeCloseTo(107.7, 0)
  })

  it('has four sizes: three drawers, then six', () => {
    const sizes = Array.from({ length: STEPS }, (_, step) => shown(widthFor(step)).length)
    expect(sizes).toEqual([3, 3, 6, 6])
    expect(sizes).toEqual(sizes.map((_, step) => drawersFor(step)))
    expect(widthFor(0)).toBe(NARROW)
    expect(widthFor(STEPS - 1)).toBeCloseTo(WIDE)
  })

  it('snaps to the nearest size, also from past the ends', () => {
    expect(stepFor(NARROW - 10)).toBe(0)
    expect(stepFor(widthFor(2) - 3)).toBe(2)
    expect(stepFor(WIDE + 10)).toBe(STEPS - 1)
  })

  it('never lets resting drawers overlap or leave the frame', () => {
    for (let width = NARROW; width <= WIDE; width += 0.25) {
      const resting = shown(width).filter((d) => d.out === 0)
      for (const d of resting) expect(d.x + d.width).toBeLessThanOrEqual(CORNER.x + width - GAP + 0.01)
      for (const a of resting) {
        for (const b of resting) {
          if (a !== b && a.y === b.y && a.x < b.x) expect(a.x + a.width).toBeLessThanOrEqual(b.x + 0.01)
        }
      }
    }
  })

  it('keeps drawers a sensible width', () => {
    for (let step = 0; step < STEPS; step++) {
      for (const d of shown(widthFor(step))) expect(d.width / DRAWER).toBeGreaterThan(2.5)
    }
  })

  it('finds the drawer under a point of the drawing', () => {
    const drawers = drawersAt(WIDE)
    drawers.forEach((d, i) => {
      const { x, y } = toDrawing(d.x + d.width / 2, d.y + DRAWER / 2, CORNER.z)
      expect(drawerAt(drawers, x, y)).toBe(i)
    })
    expect(drawerAt(drawers, 110, 40)).toBe(-1)
  })
})
