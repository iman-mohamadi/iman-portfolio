// Motion values from spec section 3, and the one place GSAP plugins are registered.
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SplitText } from 'gsap/SplitText'

export const ease = {
  quick: 'power2.out',
  move: 'expo.out',
  scene: 'expo.inOut',
  spring: 'elastic.out(1, 0.45)',
  scrub: 'none',
}

export const duration = { quick: 0.25, move: 0.8, scene: 1.2, spring: 0.9 }

export const stagger = 0.07

export const media = {
  desktop: '(min-width: 834px) and (prefers-reduced-motion: no-preference)',
  phone: '(max-width: 833.98px) and (prefers-reduced-motion: no-preference)',
  reduced: '(prefers-reduced-motion: reduce)',
  // Scenes pin only with room for them: a phone held sideways is wide but far too short.
  pinned: '(min-width: 834px) and (min-height: 600px) and (orientation: landscape) and (prefers-reduced-motion: no-preference)',
}

// True for a moment after Back or Forward: what has been seen does not play its entrance again.
export const visit = { returning: false }

// The running Lenis instance, or null when motion is reduced.
export const scroll = { lenis: null }

// An in-page link travels to its section instead of jumping. A wheel or a swipe takes over.
export function glide(target) {
  scroll.lenis.scrollTo(target, {
    duration: duration.scene,
    easing: (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2),
  })
}

let ready = false

// Call from onMounted only: pages are prerendered without a window.
export function setupMotion() {
  if (ready) return
  ready = true
  if (new URLSearchParams(window.location.search).get('debug') === 'motion') countListeners()
  gsap.registerPlugin(ScrollTrigger, SplitText)
  // A phone's address bar coming and going must not move the pins under the thumb.
  ScrollTrigger.config({ ignoreMobileResize: true })
}

// ?debug=motion exposes what is running, so tests can catch leaks.
function countListeners() {
  const ticks = new Set()
  const { add, remove } = gsap.ticker
  gsap.ticker.add = (fn, ...rest) => {
    const added = add.call(gsap.ticker, fn, ...rest) // add() removes first, so record afterwards
    ticks.add(fn)
    return added
  }
  gsap.ticker.remove = (fn) => {
    ticks.delete(fn)
    remove.call(gsap.ticker, fn)
  }
  window.__motion = () => ({
    triggers: ScrollTrigger.getAll().length,
    ticks: ticks.size,
    lenis: Boolean(scroll.lenis),
  })
}

export { gsap, ScrollTrigger, SplitText }
