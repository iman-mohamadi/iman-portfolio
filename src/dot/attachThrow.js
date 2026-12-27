// Connects pointer input to the throw physics.
import { createThrow } from './throw.js'

const MIN_TARGET = 48
const LEAN_RADIUS = 140
let leaned = false // once per page load

export function attachThrow(zone) {
  const thrower = createThrow()
  let shown = null // where the dot was last placed, while it can be grabbed
  let near = null // latest mouse position, for the one-time lean
  let asked = false // the toss button was pressed

  const point = (event) => ({ x: event.clientX, y: event.clientY })

  function down(event) {
    if (!shown || event.button > 0) return
    event.preventDefault() // no text selection while dragging
    zone.setPointerCapture(event.pointerId)
    zone.dataset.held = ''
    leaned = true
    thrower.grab(point(event), shown, event.timeStamp)
  }
  const move = (event) => thrower.move(point(event), event.timeStamp)
  function up(event) {
    delete zone.dataset.held
    thrower.release(event.timeStamp)
  }
  const watch = (event) => {
    if (event.pointerType === 'mouse') near = point(event)
  }

  zone.addEventListener('pointerdown', down)
  zone.addEventListener('pointermove', move)
  zone.addEventListener('pointerup', up)
  zone.addEventListener('pointercancel', up)
  window.addEventListener('pointermove', watch)
  const ask = () => (asked = true)
  window.addEventListener('dot:toss', ask)

  return {
    // `grabbable`: the scroll position has the dot resting on a station that allows it.
    step(frames, path, view, grabbable) {
      if (!path) {
        thrower.reset()
        return null
      }
      const intro = document.documentElement.classList.contains('is-intro')
      if (!leaned && !intro && grabbable && near && !thrower.body.mode) {
        const distance = Math.hypot(near.x - path.x, near.y - path.y)
        if (distance < LEAN_RADIUS && distance > path.size) {
          leaned = true
          const push = path.size * 0.07
          thrower.nudge(((near.x - path.x) / distance) * push, ((near.y - path.y) / distance) * push, path)
        }
      }
      // Up and to the left, hard enough to see; the spring brings it home.
      if (asked && grabbable && !thrower.body.mode) {
        leaned = true
        thrower.nudge(-28, -32, path)
      }
      asked = false
      return thrower.step(frames, path, view)
    },

    place(at) {
      shown = at && { x: at.x, y: at.y }
      zone.style.visibility = at ? 'visible' : 'hidden'
      if (!at) return
      const size = Math.max(at.size, MIN_TARGET)
      zone.style.width = zone.style.height = `${size}px`
      zone.style.transform = `translate3d(${at.x - size / 2}px, ${at.y - size / 2}px, 0)`
    },

    destroy() {
      zone.removeEventListener('pointerdown', down)
      zone.removeEventListener('pointermove', move)
      zone.removeEventListener('pointerup', up)
      zone.removeEventListener('pointercancel', up)
      window.removeEventListener('pointermove', watch)
      window.removeEventListener('dot:toss', ask)
      zone.style.visibility = 'hidden'
    },
  }
}
