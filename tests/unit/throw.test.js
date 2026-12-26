import { describe, expect, it } from 'vitest'
import { createThrow } from '../../src/dot/throw.js'

const view = { width: 1000, height: 800, scrollY: 0 }
const home = { x: 800, y: 300, size: 40 }

function thrown(speed = 30) {
  const dot = createThrow()
  dot.grab({ x: 800, y: 300 }, home, 0)
  for (let i = 1; i <= 5; i++) dot.move({ x: 800 - i * speed, y: 300 + i * speed }, i * (1000 / 60))
  dot.release(5 * (1000 / 60))
  return dot
}

const run = (dot, frames, target = home, at = view) => {
  const path = []
  for (let i = 0; i < frames; i++) {
    const place = dot.step(1, target, at)
    if (!place) break
    path.push({ x: place.x, y: place.y, mode: place.mode })
  }
  return path
}

describe('throw', () => {
  it('follows the pointer exactly while held, keeping the grip', () => {
    const dot = createThrow()
    dot.grab({ x: 790, y: 310 }, home, 0)
    dot.move({ x: 400, y: 500 }, 16)
    expect(dot.step(1, home, view)).toMatchObject({ x: 410, y: 490 })
  })

  it('keeps its speed when released', () => {
    const dot = thrown(20)
    expect(dot.body.vx).toBeCloseTo(-20)
    expect(dot.body.vy).toBeCloseTo(20)
  })

  it('does not fly off when held still before letting go', () => {
    const dot = createThrow()
    dot.grab({ x: 800, y: 300 }, home, 0)
    dot.move({ x: 500, y: 300 }, 16)
    dot.release(1000)
    expect(dot.body.vx).toBe(0)
  })

  it('bounces inside the screen, then comes home and finishes', () => {
    const path = run(thrown(80), 400)
    for (const { x, y, mode } of path) {
      if (mode !== 'flying') continue
      expect(x).toBeGreaterThanOrEqual(20)
      expect(x).toBeLessThanOrEqual(980)
      expect(y).toBeGreaterThanOrEqual(20)
      expect(y).toBeLessThanOrEqual(780)
    }
    expect(path.length).toBeLessThan(250) // about four seconds at most
    const last = path.at(-1)
    expect(Math.hypot(last.x - home.x, last.y - home.y)).toBeLessThan(1)
  })

  it('joins the path from where it is when the page scrolls, without a jump', () => {
    const dot = thrown()
    const before = run(dot, 10).at(-1)
    const moved = { ...home, y: 50 }
    const after = dot.step(1, moved, { ...view, scrollY: 250 })
    expect(after.mode).toBe('homing')
    expect(Math.hypot(after.x - before.x, after.y - before.y)).toBeLessThan(60)
  })

  it('leans toward a nudge and returns', () => {
    const dot = createThrow()
    dot.nudge(-4, 0, home)
    const path = run(dot, 200)
    const furthest = Math.min(...path.map((p) => p.x))
    expect(furthest).toBeLessThan(home.x - 5)
    expect(furthest).toBeGreaterThan(home.x - 25)
    expect(dot.body.mode).toBeNull()
  })
})
