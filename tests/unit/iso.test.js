import { describe, expect, it } from 'vitest'
import { FORESHORTENING, frame, fromDrawing, toDrawing } from '../../src/three/iso.js'

describe('isometric drawing space', () => {
  it('round trips at any height', () => {
    for (const [sx, sy, y] of [[142.8, 56.6, 82.5], [265.4, 230.6, 0]]) {
      const world = fromDrawing(sx, sy, y)
      const drawn = toDrawing(world.x, world.y, world.z)
      expect([drawn.x, drawn.y]).toEqual([expect.closeTo(sx), expect.closeTo(sy)])
    }
  })

  it('draws axes at full length, 30 degrees from level', () => {
    const along = toDrawing(100, 0, 0)
    expect(Math.hypot(along.x, along.y)).toBeCloseTo(100)
    expect((Math.atan2(along.y, along.x) * 180) / Math.PI).toBeCloseTo(30)
    expect(toDrawing(0, 50, 0)).toEqual({ x: 0, y: -50 })
  })

  it('frames a viewBox the way the SVG fits it: scaled to fit and centred', () => {
    const wide = frame({ x: 100, y: 20, width: 250, height: 224 }, 1000, 448)
    expect(wide.scale).toBe(2)
    expect((wide.left + wide.right) / 2 / FORESHORTENING).toBeCloseTo(225)
    expect(-(wide.top + wide.bottom) / 2 / FORESHORTENING).toBeCloseTo(132)
    expect((wide.right - wide.left) / FORESHORTENING).toBeCloseTo(500)
  })
})
