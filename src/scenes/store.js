// The clothes rail: garments from the 3D store drawing, where they hang, and how they swing.
// No DOM and no GSAP.

export const PIVOT_Y = 52 // the rail
export const TOP = 82 // where a garment's own coordinates start
export const CENTRE = 220
export const SPACING = 130
export const COUNT = 12 // a multiple of the three garments, so the rail can wrap
export const HOOK = 'M-6-22a6 6 0 1 1 8 5.5v7'

// The circle the dot lands as, in a garment's coordinates, and where it starts drawing: the
// upper left, clockwise, like the garments, so the morph does not twist.
export const SEED = { y: 60, radius: 18 }
export const CIRCLE = 'M-12.73 47.27A18 18 0 0 1 12.73 72.73A18 18 0 0 1-12.73 47.27Z'

const STRIPES = [56, 70, 84, 98, 112].map((y) => `M-34 ${y}C-14 ${y + 7} 14 ${y + 7} 34 ${y}`)

// In the drawing's order. `length` and `damping` make each one swing differently.
export const GARMENTS = [
  {
    outline: 'M-22 0C-14 12 14 12 22 0L58 18L46 54L34 48V128H-34V48L-46 54L-58 18Z',
    lines: [],
    faint: [...STRIPES, 'M-20 5V130', 'M-7 8V130', 'M7 8V130', 'M20 5V130'],
    length: 1,
    damping: 2.2,
  },
  {
    outline: 'M-22 0C-14 12 14 12 22 0L58 18L46 54L34 48V128H-34V48L-46 54L-58 18Z',
    lines: [],
    faint: [],
    length: 0.82,
    damping: 1.7,
  },
  {
    outline: 'M-20 2C-24-22 24-22 20 2L56 20L62 104H44L36 56V128H-36V56L-44 104H-62L-56 20Z',
    lines: ['M-20 2C-10 16 10 16 20 2', 'M-20 88H20L26 116H-26Z', 'M-6 13V38', 'M6 13V38'],
    faint: [],
    length: 1.25,
    damping: 1.4,
  },
]

const mod = (n, m) => ((n % m) + m) % m

export const garmentOf = (index) => GARMENTS[index % GARMENTS.length]

// Where item `index` hangs when the rail has moved by `offset`. The T-shirt, item 1, starts in the middle.
export function hangAt(index, offset) {
  const total = COUNT * SPACING
  return CENTRE + mod((index - 1) * SPACING + offset + total / 2, total) - total / 2
}

export const nearest = (offset) => mod(1 - Math.round(offset / SPACING), COUNT)
export const snapped = (offset) => Math.round(offset / SPACING) * SPACING

// One step of a pendulum. `speed` is how fast the hanger moves along the rail, in units a second.
// Angles are in degrees; a hanger moving right leaves its garment trailing to the left.
export function swing(state, { length, damping }, speed, seconds) {
  const rest = Math.max(-14, Math.min(14, speed * 0.025))
  const stiffness = 34 / length
  // Small steps keep it stable through a slow frame.
  for (let left = Math.min(seconds, 0.1); left > 0; left -= 1 / 120) {
    const dt = Math.min(left, 1 / 120)
    state.velocity += (stiffness * (rest - state.angle) - damping * state.velocity) * dt
    state.angle += state.velocity * dt
  }
  return state
}

export const still = ({ angle, velocity }) => Math.abs(angle) < 0.02 && Math.abs(velocity) < 0.1
