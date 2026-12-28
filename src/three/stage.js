// One renderer and one canvas for the whole page (spec section 6), moved to whichever
// drawing is on screen. Loaded with a dynamic import: see mountStage.js.
import { OrthographicCamera, Scene, Vector3, WebGLRenderer } from 'three'
import { gsap } from 'gsap'
import { dispose } from './drawn.js'
import { frame } from './iso.js'

const PHONE = '(max-width: 833.98px), (max-height: 599px)'
let shared

// Returns null when WebGL is not available: the SVG drawing simply stays.
export function getStage() {
  if (shared === undefined) {
    try {
      shared = createStage()
    } catch {
      shared = null
    }
  }
  return shared
}

function createStage() {
  const renderer = new WebGLRenderer({ alpha: true, antialias: true })
  const canvas = renderer.domElement
  canvas.className = 'stage'
  canvas.setAttribute('aria-hidden', 'true')

  const scene = new Scene()
  const camera = new OrthographicCamera(-1, 1, 1, -1, 1, 6000)
  camera.position.setScalar(2000 / Math.sqrt(3))
  camera.lookAt(0, 0, 0)

  const views = new Set()
  const point = new Vector3()
  let current = null
  let dirty = false
  let lost = false
  let frames = 0

  // The drawing is hidden only while the canvas really shows its replacement.
  const reveal = (view, on) => view.container.classList.toggle('is-3d', on)

  function fit() {
    if (!current) return
    const { clientWidth: width, clientHeight: height } = current.container
    if (!width || !height) return
    const { scale, ...edges } = frame(current.svg.viewBox.baseVal, width, height)
    Object.assign(camera, edges)
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, window.matchMedia(PHONE).matches ? 1.5 : 2))
    renderer.setSize(width, height, false)
    current.root.traverse((node) => {
      if (!node.material?.isLineMaterial) return
      node.material.linewidth = node.material.userData.units * scale
      node.material.resolution.set(width, height)
    })
    dirty = true
  }

  function show(view) {
    if (current === view) return
    if (current) {
      reveal(current, false)
      scene.remove(current.root)
    }
    current = view
    if (!view) return canvas.remove()
    scene.add(view.root)
    view.container.append(canvas)
    fit()
  }

  // If the shown drawing leaves the screen while another is still on it, the canvas goes there.
  function follow() {
    if (current?.visible) return
    const next = [...views].find((view) => view.visible)
    if (next) show(next)
    dirty = true
  }

  function tick() {
    if (!dirty || !current?.visible || !current.ready || lost || document.hidden) return
    renderer.render(scene, camera)
    current.container.dataset.drawCalls = renderer.info.render.calls
    frames++
    dirty = false
    reveal(current, true)
  }

  function onLost(event) {
    event.preventDefault() // asks the browser to give the context back
    lost = true
    current?.container.classList.add('is-lost')
    if (current) reveal(current, false)
  }
  function onRestored() {
    for (const view of views) view.container.classList.remove('is-lost')
    lost = false
    dirty = true
  }
  const redraw = () => (dirty = true)

  canvas.addEventListener('webglcontextlost', onLost)
  canvas.addEventListener('webglcontextrestored', onRestored)
  document.addEventListener('visibilitychange', redraw)
  gsap.ticker.add(tick)

  return {
    renderer,
    get frames() {
      return frames
    },

    // `root` is a THREE.Group drawn over the SVG inside `container`.
    attach(container, root) {
      const view = { container, root, svg: container.querySelector('svg'), visible: false, ready: false }
      // Shaders compile in the background, so the first frame does not stall the scroll.
      const compiled = renderer
        .compileAsync(root, camera, scene)
        .catch(() => {})
        .then(() => {
          view.ready = true
          dirty = true
        })
      const sizes = new ResizeObserver(() => current === view && fit())
      const sight = new IntersectionObserver(([entry]) => {
        view.visible = entry.isIntersecting
        if (view.visible) {
          show(view)
          dirty = true
        } else follow()
      })
      sizes.observe(container)
      sight.observe(container)
      views.add(view)

      return {
        root,
        invalidate: redraw,
        release() {
          sizes.disconnect()
          sight.disconnect()
          views.delete(view)
          if (current === view) show(null)
          follow()
          compiled.then(() => dispose(root)) // Three.js throws if a material goes mid-compile
        },
      }
    },

    // The box an object covers on screen, shaped like getBoundingClientRect(), so the dot
    // can hand over to it. Null if the object's drawing is not the one the canvas is on.
    project(object) {
      let owner = object
      while (owner && owner !== current?.root) owner = owner.parent
      if (!owner) return null
      camera.updateMatrixWorld()
      object.updateWorldMatrix(true, true)
      const area = canvas.getBoundingClientRect()
      let left = Infinity
      let top = Infinity
      let right = -Infinity
      let bottom = -Infinity

      object.traverse((node) => {
        if (!node.isMesh || node.isLineSegments2) return
        const corners = node.geometry.attributes.position
        for (let i = 0; i < corners.count; i++) {
          point.fromBufferAttribute(corners, i).applyMatrix4(node.matrixWorld).project(camera)
          const x = area.left + ((point.x + 1) / 2) * area.width
          const y = area.top + ((1 - point.y) / 2) * area.height
          left = Math.min(left, x)
          right = Math.max(right, x)
          top = Math.min(top, y)
          bottom = Math.max(bottom, y)
        }
      })
      return { left, top, width: right - left, height: bottom - top }
    },

    dispose() {
      gsap.ticker.remove(tick)
      document.removeEventListener('visibilitychange', redraw)
      canvas.removeEventListener('webglcontextlost', onLost)
      canvas.removeEventListener('webglcontextrestored', onRestored)
      show(null)
      for (const view of views) dispose(view.root)
      views.clear()
      renderer.dispose()
      shared = undefined
    },
  }
}
