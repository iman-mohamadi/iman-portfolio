// Clicking a project keeps its scene on screen (spec section 8). A copy of the section stays
// over the page while the route changes underneath, then GSAP Flip moves its drawing to where
// the case page has the real one. Without motion, or if anything is missing, the page just changes.
import { gsap } from 'gsap'
import { duration, ease } from './index.js'

let flight = null
let Flip = null
let loading = null

// Fetched once a project is on the page, so it is there by the time of a click.
export function preload() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  loading ??= import('gsap/Flip').then((module) => {
    Flip = module.Flip
    gsap.registerPlugin(Flip)
  })
  loading.catch(() => (loading = null)) // a failed download only costs the transition
}

export function cancel() {
  if (!flight) return
  const { context, layer, timeout, hidden } = flight
  flight = null
  timeout.kill()
  context.revert()
  layer.remove()
  if (hidden) hidden.style.opacity = ''
}

// A navigation somewhere else drops the copy.
export function redirect(path) {
  if (flight && flight.path !== path) cancel()
}

const art = (root) => root?.querySelector('[data-flip-art]')
// The part of a scene that must line up: the drawing, or Raya's board of real controls.
const core = (element) => element?.querySelector('.drawing > svg, .board') ?? null

// Where the drawing really is. An SVG's box can be larger than its picture.
function boxOf(element) {
  const view = element.viewBox?.baseVal
  const matrix = view && element.getScreenCTM()
  if (!matrix) return element.getBoundingClientRect()
  return { left: view.x * matrix.a + matrix.e, top: view.y * matrix.d + matrix.f, width: view.width * matrix.a, height: view.height * matrix.d }
}

function fix(element, box) {
  Object.assign(element.style, {
    position: 'fixed', margin: '0', left: `${box.left}px`, top: `${box.top}px`, width: `${box.width}px`, height: `${box.height}px`,
  })
}

const div = (name, parent) => {
  const element = parent.appendChild(document.createElement('div'))
  element.className = name
  return element
}

// On click of a project link. `source` is the section holding the drawing and the link.
export function depart(event, source) {
  // Anything but a plain click opens elsewhere and leaves this page as it is.
  if (event.button > 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
  cancel()
  if (!Flip || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const inner = core(art(source))
  if (!inner) return
  const from = boxOf(inner)
  // With less than half the drawing on screen there is nothing to keep, only an empty field to show.
  const seen = Math.min(window.innerHeight, from.top + from.height) - Math.max(0, from.top)
  if (seen < from.height / 2) return

  const area = source.getBoundingClientRect()
  const layer = div('flight', document.body)
  layer.setAttribute('aria-hidden', 'true')
  layer.inert = true
  const backdrop = div('flight__backdrop', layer)
  const plate = div('flight__plate', layer)
  fix(plate, area)
  plate.style.background = source.classList.contains('is-turning') ? 'var(--ink)' : getComputedStyle(source).backgroundColor

  // Raya's flood is not part of the box that travels: it fades where it is.
  const wash = source.querySelector('.raya__flood')
  const flooded = wash?.style.visibility === 'visible'
  const stain = flooded ? div('flight__stain', plate) : null

  const copy = source.cloneNode(true)
  copy.querySelector('.raya__flood')?.remove()
  copy.querySelector('.raya__anchor')?.remove()
  // The copy shows the finished scene, however far the scroll had built it.
  for (const part of copy.querySelectorAll('.part')) part.style.removeProperty('--in')
  // The canvas copies empty, so the drawing it stands on shows instead.
  for (const canvas of copy.querySelectorAll('canvas')) canvas.remove()
  for (const element of [copy, ...copy.querySelectorAll('*')]) {
    element.classList.remove('is-3d', 'is-ready', 'is-live', 'is-turning', 'is-covered', 'is-waiting')
    if (element.hasAttribute('data-station') || element.hasAttribute('data-dot')) element.style.visibility = ''
  }
  fix(copy, area)
  Object.assign(copy.style, { minHeight: '0', overflow: 'visible', background: 'transparent', transform: 'none' })
  layer.append(copy)

  flight = {
    path: new URL(event.currentTarget.href).pathname,
    layer, backdrop, plate, stain, copy, from,
    context: gsap.context(() => {}),
    hidden: null,
    timeout: gsap.delayedCall(4, cancel), // never leave a copy over the page
  }
}

// Called by the case page once it is on screen, with its root element.
export function arrive(page) {
  if (!flight || flight.arriving) return
  const { backdrop, plate, stain, copy, from, context } = flight
  const stage = page.querySelector('[data-scene]')
  const target = art(page)
  const inner = core(target)
  const moving = art(copy)
  if (!inner || !moving) return cancel()
  flight.arriving = true
  flight.hidden = target
  target.style.opacity = '0'

  context.add(() => {
    const to = boxOf(inner)
    // Flip fits one box to another; this is the box that puts drawing on drawing.
    const frame = moving.getBoundingClientRect()
    const scale = to.width / from.width
    const landing = div('flight__landing', flight.layer)
    fix(landing, {
      left: to.left - (from.left - frame.left) * scale,
      top: to.top - (from.top - frame.top) * scale,
      width: frame.width * scale,
      height: frame.height * scale,
    })
    const floor = div('flight__landing', flight.layer)
    fix(floor, stage.getBoundingClientRect())

    const how = { duration: duration.scene, ease: ease.scene, scale: true }
    const rest = [...copy.children].filter((child) => !child.contains(moving))
    // Taking the drawing out of the flow must not pull the words into its place.
    for (const [child, box] of rest.map((child) => [child, child.getBoundingClientRect()])) fix(child, box)
    fix(moving, frame)
    const words = page.querySelectorAll('[data-arrive]')

    if (stain) gsap.to(stain, { opacity: 0, duration: duration.move, ease: ease.quick })
    gsap
      .timeline({ onComplete: cancel })
      // The old words last until the drawing starts to move, so no frame is ever empty.
      .to(rest, { opacity: 0, y: -24, duration: duration.quick * 1.5, ease: ease.scrub }, duration.quick / 2)
      .add(Flip.fit(moving, landing, how), 0)
      .add(Flip.fit(plate, floor, how), 0)
      .to(backdrop, { opacity: 0, duration: duration.move, ease: ease.quick }, duration.quick)
      .from(words, { y: 48, duration: duration.move, ease: ease.move }, duration.quick)
  })
}
