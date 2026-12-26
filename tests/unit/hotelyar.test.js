import { describe, expect, it } from 'vitest'
import { centre, CIRCLE, colAt, COLS, dragEdges, DRAWN, edges, lightsAt, rowAt, ROWS, shape } from '../../src/scenes/hotelyar.js'

describe('the hotel booking', () => {
  it('matches the range in the drawing', () => {
    const { left, right } = edges(DRAWN)
    expect([left, right - left]).toEqual([154, 134]) // the data-dot rect
  })

  it('reads the same whichever way it was selected', () => {
    expect(edges({ from: 5, to: 2 })).toEqual(edges(DRAWN))
  })

  it('is a circle on the first night, and the whole range when stretched', () => {
    const view = { ...edges(DRAWN), y: centre(1, 0).y }
    const night = centre(1, 2)
    expect(shape(view, night.x, 0)).toEqual({ x: night.x - 13, y: night.y - 13, width: CIRCLE, height: CIRCLE, rx: 13 })
    expect(shape(view, night.x, 1)).toEqual({ x: 154, y: night.y - 19, width: 134, height: 38, rx: 10 })
  })

  it('follows a drag either way and stops at the walls', () => {
    expect(dragEdges(3, centre(0, 6).x).right).toBeGreaterThan(dragEdges(3, centre(0, 3).x).right)
    expect(dragEdges(3, -500).left).toBe(edges({ from: 0, to: 0 }).left)
    expect(dragEdges(3, 900).right).toBe(edges({ from: 0, to: COLS - 1 }).right)
  })

  it('finds the nearest window', () => {
    expect([colAt(centre(2, 5).x + 9), rowAt(centre(2, 5).y - 15)]).toEqual([5, 2])
    expect([colAt(-100), rowAt(900)]).toEqual([0, ROWS - 1])
  })

  it('lights every window before the arrival ends, unevenly', () => {
    const times = []
    for (let row = 0; row < ROWS; row++) for (let col = 0; col < COLS; col++) times.push(lightsAt(row, col, false), lightsAt(row, col, true))
    expect(Math.max(...times)).toBeLessThanOrEqual(0.9)
    expect(new Set(times.map((t) => t.toFixed(3))).size).toBeGreaterThan(40)
  })
})
