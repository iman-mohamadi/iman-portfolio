// The Raya UI flood as numbers. `p` runs from 0 to 1 through the scene. No DOM.
export const GROW = [0.05, 0.28]
export const ASSEMBLE = [0.22, 0.62]
export const SHRINK = [0.68, 0.92]
export const SEED = 80 // the size the travelling dot lands at, in pixels

const clamp = (value) => Math.min(Math.max(value, 0), 1)
const mix = (a, b, k) => a + (b - a) * k
const span = (p, [from, to]) => clamp((p - from) / (to - from))
const inOut = (k) => (k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2)

// How far in part `i` of `count` is: one after another, overlapping a little.
export function partAt(p, i, count) {
  const k = span(p, ASSEMBLE)
  const each = 2 / (count + 1)
  return clamp((k - (i * (1 - each)) / (count - 1)) / each)
}

// The radius that covers a width x height box from (x, y).
const cover = (x, y, width, height) => Math.hypot(Math.max(x, width - x), Math.max(y, height - y)) + 1

// The orange: a dot in the middle, then a flood, then the switch's knob.
// `seed` is { x, y }, `knob` is { x, y, size }, `box` is { width, height }.
export function floodAt(p, seed, knob, box) {
  if (p <= GROW[0]) return { dot: { ...seed, size: SEED }, flood: null }
  if (p >= SHRINK[1]) return { dot: knob, flood: null }
  const full = cover(seed.x, seed.y, box.width, box.height)
  if (p < SHRINK[0]) {
    const k = inOut(span(p, GROW))
    return { dot: null, flood: { x: seed.x, y: seed.y, radius: mix(SEED / 2, full, k) } }
  }
  const k = inOut(span(p, SHRINK))
  return { dot: null, flood: { x: mix(seed.x, knob.x, k), y: mix(seed.y, knob.y, k), radius: mix(full, knob.size / 2, k) } }
}
