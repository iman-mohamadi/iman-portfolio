import { describe, expect, it } from 'vitest'
import { BUILDINGS, GROUND, LENGTH, litAt, PASSED, poseAt, riseAt, sceneAt, WINDOWS } from '../../src/scenes/city.js'

const steps = Array.from({ length: 401 }, (_, i) => (LENGTH * i) / 400)

describe('the drive', () => {
  it('faces where it is going and turns without jumping', () => {
    for (let i = 1; i < steps.length - 1; i++) {
      const [a, pose, b] = [poseAt(steps[i - 1]), poseAt(steps[i]), poseAt(steps[i + 1])]
      const going = Math.atan2(-(b.z - a.z), b.x - a.x)
      const off = Math.atan2(Math.sin(going - pose.heading), Math.cos(going - pose.heading))
      expect(Math.abs(off)).toBeLessThan(0.4)
      const turned = Math.atan2(Math.sin(pose.heading - a.heading), Math.cos(pose.heading - a.heading))
      expect(Math.abs(turned)).toBeLessThan(0.2)
    }
  })

  it('leans only in corners, and only a little', () => {
    const leans = steps.map((s) => Math.abs(poseAt(s).lean))
    expect(Math.max(...leans)).toBeGreaterThan(0.04)
    expect(Math.max(...leans)).toBeLessThanOrEqual(0.1)
    expect(leans[0]).toBe(0)
  })

  it('never passes through a block, and ends off the edge', () => {
    for (const s of steps) {
      const { x, z } = poseAt(s)
      expect(BUILDINGS.some((b) => x > b.x && x < b.x + b.width && z > b.z && z < b.z + b.depth)).toBe(false)
    }
    expect(poseAt(LENGTH).x).toBeGreaterThan(GROUND.x[1])
  })
})

describe('the city', () => {
  it('rises in the order the car passes, overshoots a little and settles', () => {
    const byPass = [...PASSED.keys()].sort((a, b) => PASSED[a] - PASSED[b])
    const heights = byPass.map((i) => riseAt(i, 0.3))
    expect(heights[0]).toBeGreaterThan(0.9)
    expect(heights.at(-1)).toBe(0)
    const all = Array.from({ length: 101 }, (_, i) => riseAt(byPass[0], i / 100))
    expect(Math.max(...all)).toBeGreaterThan(1.03)
    expect(Math.max(...all)).toBeLessThan(1.15)
    BUILDINGS.forEach((_, i) => {
      expect(riseAt(i, 0)).toBe(0)
      expect(riseAt(i, 1)).toBeCloseTo(1)
    })
  })

  it('lights windows as the car gets to them, all of them by the end', () => {
    const count = (s) => WINDOWS.filter((_, i) => litAt(i, s)).length
    expect(count(0)).toBeLessThan(WINDOWS.length / 4)
    expect(count(LENGTH / 2)).toBeGreaterThan(count(0))
    expect(count(LENGTH)).toBe(WINDOWS.length)
  })

  it('has the car only between the two dots', () => {
    expect(sceneAt(0).car).toBe(false)
    expect(sceneAt(0.5).car).toBe(true)
    expect(sceneAt(1)).toMatchObject({ car: false, gone: true, drive: LENGTH })
  })
})
