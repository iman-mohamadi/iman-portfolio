// The drawer unit as numbers, all taken from the Woodcoder drawing. No DOM and no Three.js.
import { fromDrawing } from '../three/iso.js'

export const HEIGHT = 82.5
export const DEPTH = 52.2
export const GAP = 3.8
export const DRAWER = 22.5
const PITCH = 26.2
export const HANDLE = 27.5
export const PULL = 20 // how far an opened drawer comes out

// The drawing's dimension line is as long as the widest unit. These are the sizes on sale.
export const NARROW = 115.47
export const WIDE = 162.27
export const STEPS = 4

// The front top left corner, drawn at (142.8, 56.6).
export const CORNER = fromDrawing(142.8, 56.6, HEIGHT)

const clamp = (value) => Math.min(Math.max(value, 0), 1)
const mix = (a, b, p) => a + (b - a) * p

export const widthFor = (step) => mix(NARROW, WIDE, step / (STEPS - 1))
export const stepFor = (width) => Math.round(clamp((width - NARROW) / (WIDE - NARROW)) * (STEPS - 1))
export const drawersFor = (step) => (step < STEPS / 2 ? 3 : 6)

// Every drawer front for a width: left edge and bottom (world units), size, and how far it
// still sticks out while sliding in. Between the second and third size the column splits:
// first the old drawers narrow, then the new ones push in from the front, bottom row first.
export function drawersAt(width) {
  const t = clamp((width - widthFor(1)) / (widthFor(2) - widthFor(1)))
  const shrink = clamp(t / 0.5)
  const half = (width - 3 * GAP) / 2
  const left = mix(width - 2 * GAP, half, shrink * shrink * (3 - 2 * shrink))
  const rows = [0, 1, 2]

  return [
    ...rows.map((row) => ({ x: CORNER.x + GAP, y: GAP + row * PITCH, width: left, out: 0, shown: true })),
    ...rows.map((row) => {
      const arrived = clamp((t - 0.5 - row * 0.08) / 0.34)
      return { x: CORNER.x + 2 * GAP + left, y: GAP + row * PITCH, width: half, out: (1 - arrived) ** 2 * 26, shown: arrived > 0 }
    }),
  ]
}

// Which drawer is drawn at (sx, sy) in the drawing, or -1. All fronts lie in one plane.
export function drawerAt(drawers, sx, sy) {
  const x = sx / Math.cos(Math.PI / 6) + CORNER.z
  const y = (x + CORNER.z) * 0.5 - sy
  return drawers.findIndex((d) => d.shown && x >= d.x && x <= d.x + d.width && y >= d.y && y <= d.y + DRAWER)
}
