// The dot on the timeline, as numbers. No DOM.

const clamp = (value) => Math.min(1, Math.max(0, value))

// `length` is the line, `radius` the dot: it turns once for every 2πr it travels.
export function rollAt(p, length, radius) {
  const distance = clamp(p) * length
  return { distance, turn: (distance / radius) * (180 / Math.PI) }
}

// The spoke that shows the turning fades out at both ends, so the dot arrives and leaves plain.
export const spokeAt = (p) => clamp(Math.min(p, 1 - p) * 10)
