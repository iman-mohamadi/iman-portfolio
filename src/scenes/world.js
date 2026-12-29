// The AI section's 3D world as numbers: "I plan. Agents build. Tests decide." A grid is
// drawn, towers go up on it, a test sweeps across, and what passes spells a tick.
// No DOM and no Three.js.

const clamp = (value) => Math.min(1, Math.max(0, value))
const smooth = (k) => k * k * (3 - 2 * k)
export const span = (p, a, b) => smooth(clamp((p - a) / (b - a)))
export const mix = (a, b, k) => a + (b - a) * k

export const CELL = 4
export const HALF = (CELL * 9) / 2 // nine cells across

// The cells that pass, as column, row: seen from above they make a tick.
const PASS = new Set(['1,4', '2,5', '3,6', '4,5', '5,4', '6,3', '7,2', '1,5', '2,6', '3,7', '4,6', '5,5', '6,4', '7,3'])

// Seeded, so every visit builds the same city.
function random(seed) {
  return () => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
}

const heights = random(11)
export const TOWERS = Array.from({ length: 81 }, (_, i) => {
  const column = i % 9
  const row = Math.floor(i / 9)
  return {
    x: (column - 4) * CELL,
    z: (row - 4) * CELL,
    side: 2.6,
    height: 1.2 + heights() ** 2 * 7.5,
    passes: PASS.has(`${column},${row}`),
    order: (Math.hypot(column - 4, row - 4) / 5.7) * 0.75 + heights() * 0.25, // middle first
  }
})

// One scroll value, 0 to 1, turned into what is happening.
export function actsAt(p) {
  return {
    open: Math.min(span(p, 0.02, 0.13), 1 - span(p, 0.93, 0.995)), // the world opens out of the dot
    gather: span(p, 0.12, 0.28),
    lines: span(p, 0.14, 0.32),
    route: span(p, 0.18, 0.36),
    build: clamp((p - 0.36) / 0.22),
    climb: span(p, 0.38, 0.6),
    // Where the test is, from one side of the city to the other.
    scan: mix(-HALF - 2, HALF + 6, clamp((p - 0.63) / 0.18)),
    reveal: span(p, 0.8, 0.88),
    sentence: p < 0.08 || p > 0.92 ? -1 : p < 0.36 ? 0 : p < 0.62 ? 1 : 2,
  }
}

// How tall tower `t` stands, and whether the test has passed it.
export function towerAt(t, acts) {
  const up = clamp((acts.build - t.order * 0.6) / 0.4)
  const risen = up === 0 ? 0 : 1 + 2.7 * (up - 1) ** 3 + 1.7 * (up - 1) ** 2 // a small overshoot
  const tested = clamp((acts.scan - t.x) / 3)
  const height = t.passes ? mix(t.height * risen, 3, acts.reveal) : t.height * risen * (1 - smooth(tested))
  return { height, passed: t.passes && acts.scan > t.x }
}

// The camera: [when, where it is, what it looks at].
const SHOTS = [
  [0, [0, 92, 8], [0, 0, 0]],
  [0.14, [0, 62, 8], [0, 0, 0]],
  [0.3, [-22, 34, 32], [0, 0, 0]],
  [0.44, [-24, 8, 26], [0, 2, 0]],
  [0.57, [20, 10, 28], [0, 2, 0]],
  [0.68, [8, 26, 40], [0, 0, 0]],
  [0.79, [0, 36, 32], [0, 0, 0]],
  [0.88, [0, 56, 8], [0, 0, 0]],
  [1, [0, 50, 8], [0, 0, 0]],
]

// A smooth path through the shots (Catmull-Rom), so the flight never stops at one.
export function cameraAt(p) {
  let i = 0
  while (i < SHOTS.length - 2 && p > SHOTS[i + 1][0]) i++
  const t = clamp((p - SHOTS[i][0]) / (SHOTS[i + 1][0] - SHOTS[i][0]))
  const curve = (part) =>
    [0, 1, 2].map((axis) => {
      const [a, b, c, d] = [i - 1, i, i + 1, i + 2].map((n) => SHOTS[Math.min(SHOTS.length - 1, Math.max(0, n))][part][axis])
      return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t)
    })
  return { at: curve(1), look: curve(2) }
}

// The orange point's way across the plan, over the floor.
export const ROUTE = [[-16, 14], [-16, 2], [-2, 2], [-2, -10], [10, -10], [10, -2], [16, -2]]
export const TICK = [[-12, 2], [-4, 10], [12, -6]]

export function along(points, t) {
  const lengths = points.slice(1).map((b, i) => Math.hypot(b[0] - points[i][0], b[1] - points[i][1]))
  let left = clamp(t) * lengths.reduce((sum, l) => sum + l, 0)
  let i = 0
  while (i < lengths.length - 1 && left > lengths[i]) left -= lengths[i++]
  const k = lengths[i] ? Math.min(1, left / lengths[i]) : 0
  return [mix(points[i][0], points[i + 1][0], k), mix(points[i][1], points[i + 1][1], k)]
}

// The grid between the towers, drawn outward from the middle: x1, y1, z1, x2, y2, z2.
export const LINES = Array.from({ length: 10 }, (_, i) => i * CELL - HALF)
  .sort((a, b) => Math.abs(a) - Math.abs(b))
  .flatMap((v) => [[v, 0, -HALF, v, 0, HALF], [-HALF, 0, v, HALF, 0, v]])

// The swarm: where each point drifts, lies on the plan, and stands once built.
export function swarm(count) {
  const next = random(7)
  const drift = new Float32Array(count * 3)
  const floor = new Float32Array(count * 3)
  const built = new Float32Array(count * 3)
  const seed = new Float32Array(count)
  const loose = new Float32Array(count)

  for (let i = 0; i < count; i++) {
    seed[i] = next()
    drift.set([(next() - 0.5) * 120, next() * 50 - 10, (next() - 0.5) * 120], i * 3)
    const line = LINES[Math.floor(next() * LINES.length)]
    const k = next()
    floor.set([mix(line[0], line[3], k), 0, mix(line[2], line[5], k)], i * 3)
    const tower = TOWERS[i % TOWERS.length]
    const edge = () => (next() < 0.5 ? -0.5 : 0.5) * tower.side
    built.set([tower.x + edge(), next() * (tower.height + 1.5), tower.z + edge()], i * 3)
    loose[i] = tower.passes ? 0 : 1
  }
  return { drift, floor, built, seed, loose }
}
