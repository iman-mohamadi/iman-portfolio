// The hotel's windows as numbers, from the Hotelyar drawing: 8 nights across, 4 floors.
export const COLS = 8
export const ROWS = 4
export const WINDOW = { width: 20, height: 26 }
const PITCH = { x: 34, y: 40 }
const FIRST = { x: 92, y: 50 }
const PAD = 6
export const PILL = { height: 38, radius: 10 }
export const CIRCLE = 26 // the travelling dot lands at this size

// The booking already in the drawing.
export const DRAWN = { row: 1, from: 2, to: 5 }

const clamp = (value, min, max) => Math.min(Math.max(value, min), max)
const mix = (a, b, p) => a + (b - a) * p

export const windowX = (col) => FIRST.x + col * PITCH.x
export const windowY = (row) => FIRST.y + row * PITCH.y
export const centre = (row, col) => ({ x: windowX(col) + WINDOW.width / 2, y: windowY(row) + WINDOW.height / 2 })

export const colAt = (x) => clamp(Math.round((x - centre(0, 0).x) / PITCH.x), 0, COLS - 1)
export const rowAt = (y) => clamp(Math.round((y - centre(0, 0).y) / PITCH.y), 0, ROWS - 1)
// Is the point on the grid at all, counting the gaps between windows?
export const onGrid = (x, y) =>
  x >= FIRST.x - 8 && x <= windowX(COLS - 1) + WINDOW.width + 8 && y >= FIRST.y - 8 && y <= windowY(ROWS - 1) + WINDOW.height + 8

// Left and right edges of the orange range for a booking.
export function edges({ from, to }) {
  return { left: windowX(Math.min(from, to)) - PAD, right: windowX(Math.max(from, to)) + WINDOW.width + PAD }
}

// While dragging, the edges follow the pointer from the night it started on.
export function dragEdges(anchor, x) {
  const start = edges({ from: anchor, to: anchor })
  const limit = edges({ from: 0, to: COLS - 1 })
  const reach = clamp(x, limit.left + PAD, limit.right - PAD)
  return { left: Math.min(start.left, reach - PAD), right: Math.max(start.right, reach + PAD) }
}

// The orange shape: a circle on the first night at m = 0, the whole range at m = 1.
export function shape({ left, right, y }, firstNight, m) {
  const x = firstNight - CIRCLE / 2
  const l = mix(x, left, m)
  const height = mix(CIRCLE, PILL.height, m)
  return { x: l, y: y - height / 2, width: mix(x + CIRCLE, right, m) - l, height, rx: mix(CIRCLE / 2, PILL.radius, m) }
}

// Share of the arrival a window appears at: uneven, lower floors first, lit ones last.
export function lightsAt(row, col, lit) {
  const noise = Math.abs(Math.sin((row + 1) * 12.9898 + (col + 1) * 78.233) * 43758.5453) % 1
  return lit ? 0.6 + noise * 0.3 : (ROWS - 1 - row) * 0.09 + noise * 0.25
}
