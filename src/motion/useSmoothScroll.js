import { onBeforeUnmount, onMounted } from 'vue'
import Lenis from 'lenis'
import 'lenis/dist/lenis.css'
import { gsap, ScrollTrigger, scroll, setupMotion } from './index.js'

// Wheel scrolling is smoothed. Touch, keyboard and anchor links stay native.
export function useSmoothScroll() {
  let matchMedia

  onMounted(() => {
    setupMotion()
    matchMedia = gsap.matchMedia()
    matchMedia.add('(prefers-reduced-motion: no-preference)', start)
  })

  onBeforeUnmount(() => matchMedia?.revert())
}

function start() {
  const lenis = new Lenis({ autoRaf: false, lerp: 0.1 })
  const tick = (seconds) => lenis.raf(seconds * 1000)

  // A key press or an in-page link scrolls natively, so drop any wheel momentum first.
  const settle = () => lenis.isScrolling === 'smooth' && lenis.reset()
  const onClick = (event) => event.target.closest?.('a[href*="#"]') && settle()

  lenis.on('scroll', ScrollTrigger.update)
  gsap.ticker.add(tick, false, true) // first in the queue: scroll, then read
  gsap.ticker.lagSmoothing(0)
  window.addEventListener('keydown', settle, true)
  window.addEventListener('click', onClick, true)
  scroll.lenis = lenis

  return () => {
    window.removeEventListener('keydown', settle, true)
    window.removeEventListener('click', onClick, true)
    gsap.ticker.remove(tick)
    gsap.ticker.lagSmoothing(500, 33) // GSAP's defaults
    lenis.destroy()
    scroll.lenis = null
  }
}
