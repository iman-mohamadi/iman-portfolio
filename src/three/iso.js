// The drawings are true isometric: every axis is drawn at full length, 30 degrees from level.
// World units are SVG viewBox units, with the world origin at the SVG's (0, 0).

const COS = Math.cos(Math.PI / 6)
const SIN = 0.5
// An orthographic camera looking down the diagonal shows each axis this much shorter.
export const FORESHORTENING = Math.sqrt(2 / 3)

// Where a world point lands in the drawing.
export const toDrawing = (x, y, z) => ({ x: (x - z) * COS, y: (x + z) * SIN - y })

// The world point at height `y` that is drawn at (sx, sy).
export function fromDrawing(sx, sy, y = 0) {
  const across = sx / COS
  const down = (sy + y) / SIN
  return { x: (down + across) / 2, y, z: (down - across) / 2 }
}

// Camera edges that show `viewBox` in a width x height element the way the SVG shows it
// (centred, scaled to fit), and the resulting pixels per drawing unit.
export function frame(viewBox, width, height) {
  const scale = Math.min(width / viewBox.width, height / viewBox.height)
  const cx = viewBox.x + viewBox.width / 2
  const cy = viewBox.y + viewBox.height / 2
  const halfW = width / scale / 2
  const halfH = height / scale / 2
  return {
    scale,
    left: (cx - halfW) * FORESHORTENING,
    right: (cx + halfW) * FORESHORTENING,
    top: -(cy - halfH) * FORESHORTENING,
    bottom: -(cy + halfH) * FORESHORTENING,
  }
}
