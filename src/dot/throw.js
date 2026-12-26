// The thrown dot. No DOM: positions are viewport pixels, speeds are pixels per 60fps frame.
const FRICTION = 0.985
const BOUNCE = 0.75
const STIFFNESS = 0.045
const DAMPING = 0.2
const MAX_SPEED = 55
const FLIGHT_FRAMES = 70 // "after a moment"
const SAMPLE_MS = 100

export function createThrow() {
  const body = { mode: null, x: 0, y: 0, vx: 0, vy: 0 }
  let grip = null // pointer offset from the dot's centre
  let samples = []
  let offset = { x: 0, y: 0 } // from the target, while going home
  let age = 0
  let scrolledFrom = null

  const clampSpeed = (vx, vy) => {
    const scale = Math.min(1, MAX_SPEED / (Math.hypot(vx, vy) || 1))
    return [vx * scale, vy * scale]
  }

  function goHome(target) {
    body.mode = 'homing'
    offset = { x: body.x - target.x, y: body.y - target.y }
  }

  return {
    body,

    grab(pointer, dot, time) {
      body.mode = 'held'
      grip = { x: dot.x - pointer.x, y: dot.y - pointer.y }
      Object.assign(body, { x: dot.x, y: dot.y, vx: 0, vy: 0 })
      samples = [{ ...pointer, time }]
    },

    move(pointer, time) {
      if (body.mode !== 'held') return
      samples.push({ ...pointer, time })
      samples = samples.filter((s) => time - s.time <= SAMPLE_MS)
      body.x = pointer.x + grip.x
      body.y = pointer.y + grip.y
    },

    // Keeps the speed the pointer had over its last moments. Holding still first means no throw.
    release(time) {
      if (body.mode !== 'held') return
      const recent = samples.filter((s) => time - s.time <= SAMPLE_MS)
      const first = recent[0]
      const last = recent.at(-1)
      const frames = recent.length > 1 ? (last.time - first.time) / (1000 / 60) : 0
      ;[body.vx, body.vy] = frames ? clampSpeed((last.x - first.x) / frames, (last.y - first.y) / frames) : [0, 0]
      body.mode = 'flying'
      age = 0
      scrolledFrom = null
    },

    // A small push away from the target that the spring takes back.
    nudge(vx, vy, target) {
      Object.assign(body, { x: target.x, y: target.y, vx, vy })
      goHome(target)
    },

    reset() {
      body.mode = null
    },

    // Advances by `frames`. Returns where the dot is, or null once it is back on the path.
    step(frames, target, view) {
      if (!body.mode) return null
      const radius = target.size / 2
      const clampX = (x) => Math.min(Math.max(x, radius), view.width - radius)
      const clampY = (y) => Math.min(Math.max(y, radius), view.height - radius)

      if (body.mode === 'held') {
        body.x = clampX(body.x)
        body.y = clampY(body.y)
        return body
      }

      if (body.mode === 'flying') {
        scrolledFrom ??= view.scrollY
        // Scrolling calls it back onto the path, from wherever it is.
        if (view.scrollY !== scrolledFrom) goHome(target)
      }

      // Small steps keep bounces and the spring stable after a slow frame.
      for (let left = Math.min(frames, 6); left > 0 && body.mode; left -= 1) {
        const h = Math.min(left, 1)

        if (body.mode === 'flying') {
          body.vx *= FRICTION ** h
          body.vy *= FRICTION ** h
          body.x += body.vx * h
          body.y += body.vy * h
          if (body.x !== clampX(body.x)) {
            body.x = clampX(body.x)
            body.vx *= -BOUNCE
          }
          if (body.y !== clampY(body.y)) {
            body.y = clampY(body.y)
            body.vy *= -BOUNCE
          }
          age += h
          if (age >= FLIGHT_FRAMES || Math.hypot(body.vx, body.vy) < 0.6) goHome(target)
        } else {
          body.vx += (-STIFFNESS * offset.x - DAMPING * body.vx) * h
          body.vy += (-STIFFNESS * offset.y - DAMPING * body.vy) * h
          offset.x += body.vx * h
          offset.y += body.vy * h
          if (Math.hypot(offset.x, offset.y) < 0.4 && Math.hypot(body.vx, body.vy) < 0.3) body.mode = null
        }
      }

      if (!body.mode) return null
      // Going home is measured from the target, so a target that scrolls is never chased.
      if (body.mode === 'homing') {
        body.x = target.x + offset.x
        body.y = target.y + offset.y
      }
      return body
    },
  }
}
