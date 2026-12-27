// The city from the 3D City drawing as numbers: blocks, windows, the road the car takes.
// World units are the drawing's. No DOM and no Three.js.
import { fromDrawing } from '../three/iso.js'

export const GROUND = { x: [187, 364.3], z: [-79.6, 126.4] }
export const CENTRE = { x: 275.6, z: 23.4 }
const SIDE = 37.1 // every block's footprint

// Each block by the corner nearest the viewer, as drawn, and its height.
const BLOCKS = [
  [231, 101.1, 45.3], [179.3, 130.9, 24.7], [282.7, 130.9, 30.9], [127.5, 160.8, 39.1],
  [334.5, 160.8, 14.4], [179.3, 190.7, 16.5], [282.7, 190.7, 22.7], [231, 220.6, 10.3],
]
export const BUILDINGS = BLOCKS.map(([sx, sy, height]) => {
  const corner = fromDrawing(sx, sy)
  return { x: corner.x - SIDE, z: corner.z - SIDE, width: SIDE, depth: SIDE, height }
})

export const PARK = { x: 265.3, z: -1.2, width: 28.9, depth: 28.9, height: 2.5 }
export const WINDOW = { width: 6.2, height: 5.8 }

// Windows sit on the dark face, three across, a floor every 11.35 units.
export const WINDOWS = BUILDINGS.flatMap((b, building) => {
  const floors = Math.max(0, Math.floor((b.height - 11) / 11.35) + 1)
  return Array.from({ length: floors * 3 }, (_, i) => ({
    building,
    x: b.x + 5.1 + (i % 3) * 10.35,
    y: 4.4 + Math.floor(i / 3) * 11.35,
    z: b.z + b.depth,
  }))
})

// The dashed roads of the drawing, as [x1, z1, x2, z2].
export const ROADS = [
  [195.3, 106.7, 355.9, 106.7],
  [245.8, -73, 245.8, 98],
  [305.5, -73, 305.5, 98],
  [196, -20.9, 355, -20.9],
  [196, 38.8, 355, 38.8],
]

export const CAR = { scale: 0.85 }
// The front streets, where no block or tree can hide the car. It starts where the drawing has it.
const ROUTE = [[205, 106.7], [245.8, 106.7], [245.8, 38.8], [305.5, 38.8], [305.5, 106.7], [380, 106.7]]
const TURN = 11 // how far before a corner the car starts to turn

// The route with its corners rounded, as closely spaced points with the distance to each.
function sample() {
  const points = []
  const towards = (from, to, distance) => {
    const length = Math.hypot(to[0] - from[0], to[1] - from[1])
    return [from[0] + ((to[0] - from[0]) * distance) / length, from[1] + ((to[1] - from[1]) * distance) / length]
  }
  const line = (a, b) => {
    const steps = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]))
    for (let i = 0; i < steps; i++) points.push([a[0] + ((b[0] - a[0]) * i) / steps, a[1] + ((b[1] - a[1]) * i) / steps])
  }
  let from = ROUTE[0]
  for (let i = 1; i < ROUTE.length - 1; i++) {
    const corner = ROUTE[i]
    const enter = towards(corner, ROUTE[i - 1], TURN)
    const leave = towards(corner, ROUTE[i + 1], TURN)
    line(from, enter)
    for (let step = 0; step < 24; step++) {
      const t = step / 24
      points.push([0, 1].map((k) => (1 - t) ** 2 * enter[k] + 2 * (1 - t) * t * corner[k] + t ** 2 * leave[k]))
    }
    from = leave
  }
  line(from, ROUTE.at(-1))
  points.push(ROUTE.at(-1))

  let distance = 0
  return points.map((p, i) => {
    if (i) distance += Math.hypot(p[0] - points[i - 1][0], p[1] - points[i - 1][1])
    return { x: p[0], z: p[1], distance }
  })
}

const PATH = sample()
export const LENGTH = PATH.at(-1).distance

const clamp = (value, min = 0, max = 1) => Math.min(Math.max(value, min), max)

function pointAt(s) {
  const at = clamp(s, 0, LENGTH)
  let low = 0
  let high = PATH.length - 1
  while (high - low > 1) {
    const middle = (low + high) >> 1
    if (PATH[middle].distance <= at) low = middle
    else high = middle
  }
  const a = PATH[low]
  const b = PATH[high]
  const k = (at - a.distance) / (b.distance - a.distance || 1)
  return { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k }
}

// Heading is measured over a car's length, so it turns smoothly and faces where it goes.
function headingAt(s) {
  const at = clamp(s, 4, LENGTH - 4)
  const back = pointAt(at - 4)
  const ahead = pointAt(at + 4)
  return Math.atan2(-(ahead.z - back.z), ahead.x - back.x) // turn about the vertical axis
}

// Where the car is `s` along its route, which way it faces, and how far it leans into the bend.
export function poseAt(s) {
  const turn = headingAt(s + 7) - headingAt(s - 7)
  const bend = Math.atan2(Math.sin(turn), Math.cos(turn))
  return { ...pointAt(s), heading: headingAt(s), lean: clamp(bend * 0.09, -0.1, 0.1) }
}

// The distance at which the car is closest to each block: the order they rise and light in.
export const PASSED = BUILDINGS.map((b) => {
  const x = b.x + b.width / 2
  const z = b.z + b.depth / 2
  return PATH.reduce((best, p) => (Math.hypot(p.x - x, p.z - z) < Math.hypot(best.x - x, best.z - z) ? p : best)).distance
})
const ORDER = [...PASSED.keys()].sort((a, b) => PASSED[a] - PASSED[b])

// Past the edge a little, then up to the small overshoot, then settled.
const overshoot = (t) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2

// Height of block `i`, as a share of its own, while the city comes up (`p` from 0 to 1).
export function riseAt(i, p) {
  const k = clamp((p - ORDER.indexOf(i) * 0.09) / 0.3)
  return k <= 0 ? 0 : overshoot(k)
}

export const litAt = (window, s) => s >= PASSED[WINDOWS[window].building] - 12

// The scene's one progress value, turned into what happens: `drive` is the distance covered.
export function sceneAt(p) {
  const drive = clamp((p - 0.16) / 0.74) * LENGTH
  return { car: p >= 0.12 && p < 0.92, drive, gone: p >= 0.92 }
}
