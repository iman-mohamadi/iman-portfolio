<script setup>
// Storyboard row 6: a rail of clothes that swing, the dot turning into the T-shirt, and one
// last item that only one of two shoppers can have.
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { ui } from '../../content/site.js'
import { useLive } from '../ui/useLive.js'
import { useDotStation } from '../../dot/useDotStation.js'
import { duration, ease, gsap, ScrollTrigger, visit } from '../../motion/index.js'
import { useMotion } from '../../motion/useMotion.js'
import {
  CENTRE, CIRCLE, COUNT, GARMENTS, garmentOf, hangAt, HOOK, nearest, PIVOT_Y, SEED, snapped, SPACING, still, swing, TOP,
} from '../../scenes/store.js'

const root = ref(null)
const svg = ref(null)
const live = useLive()

const props = defineProps({ settled: Boolean })

// The rail's state. `rail.offset` is what the visitor drags; `rail.enter` slides the clothes in.
const rail = reactive({ offset: 0, enter: 0 })
const view = reactive({ landed: true, morph: 1, sold: false })
const current = computed(() => nearest(rail.offset))
const type = computed(() => current.value % GARMENTS.length)

let pin = null
let reduced = false
let dragging = null
let fromScroll = 0
let morphs = []
let hangers = []
let orange = null
let fills = []
let sale = null
let soon = null // the sale that follows the shirt
let ticking = false
let sight
const pendulums = Array.from({ length: COUNT }, () => ({ angle: 0, velocity: 0 }))
let lastShift = 0
let lastScroll = 0

// Writes where everything hangs. The orange copy goes exactly where its garment is, swing and all.
function place() {
  const at = (i) =>
    `translate(${hangAt(i, rail.offset + rail.enter)} ${PIVOT_Y}) rotate(${pendulums[i].angle}) translate(0 ${-PIVOT_Y})`
  hangers.forEach((hanger, i) => hanger.setAttribute('transform', at(i)))
  orange?.setAttribute('transform', `${at(current.value)} translate(0 ${TOP})`)
}

// One clock: the swing runs on the GSAP ticker, only while the rail is on screen.
function tick(time, delta) {
  const seconds = delta / 1000
  if (!seconds) return
  const shift = rail.offset + rail.enter
  const scrolled = window.scrollY
  const speed = (shift - lastShift + (scrolled - lastScroll) * 0.25) / seconds
  lastShift = shift
  lastScroll = scrolled
  pendulums.forEach((pendulum, i) => {
    if (speed || !still(pendulum)) swing(pendulum, garmentOf(i), speed, seconds)
  })
  place()
}
function run(on) {
  if (on === ticking || reduced) return
  ticking = on
  lastShift = rail.offset + rail.enter
  lastScroll = window.scrollY
  gsap.ticker[on ? 'add' : 'remove'](tick)
}

const slide = (offset, how = { duration: duration.move, ease: ease.move }) =>
  gsap.to(rail, { offset, ...how, duration: reduced ? 0 : how.duration, overwrite: true, onUpdate: place, onComplete: place })

function down(event) {
  if (event.button > 0) return
  restock()
  gsap.killTweensOf(rail)
  event.currentTarget.setPointerCapture(event.pointerId)
  dragging = { x: event.clientX, offset: rail.offset, scale: svg.value.getScreenCTM().a, moves: [] }
}
function move(event) {
  if (!dragging) return
  rail.offset = dragging.offset + (event.clientX - dragging.x) / dragging.scale
  dragging.moves.push([event.timeStamp, rail.offset])
  if (dragging.moves.length > 5) dragging.moves.shift()
  place()
}
function up(event) {
  if (!dragging) return
  const [first] = dragging.moves
  const elapsed = first ? event.timeStamp - first[0] : 0
  // A flick carries on a little before it settles on a garment.
  const carry = elapsed > 0 && elapsed < 120 ? ((rail.offset - first[1]) / elapsed) * 180 : 0
  dragging = null
  slide(snapped(rail.offset + carry))
}
// The slider's value is the garment: step from the one in the middle to the one asked for.
function browse(event) {
  restock()
  slide(snapped(rail.offset) - SPACING * (Number(event.target.value) - type.value))
}

// Two pointers go for the same last item. One takes it; the other finds the hanger empty.
function sell() {
  if (sale || !view.landed || dragging || reduced) return
  const q = (selector) => svg.value.querySelector(selector)
  const [first, second, cross, ring] = ['.first', '.second', '.cross', '.ring'].map(q)
  const goods = q('.goods')
  slide(snapped(rail.offset), { duration: duration.quick, ease: ease.quick })
  sale = gsap
    .timeline()
    .set(goods, { x: 0, y: 0, scale: 1, opacity: 1 })
    .fromTo(first, { x: -150, y: 70, opacity: 0 }, { x: -6, y: 0, opacity: 1, duration: 0.55, ease: 'power2.inOut' }, 0)
    .fromTo(second, { x: 150, y: 90, opacity: 0 }, { x: 40, y: 34, opacity: 1, duration: 0.7, ease: ease.quick }, 0)
    .fromTo(ring, { scale: 0.4, opacity: 1 }, { scale: 1.8, opacity: 0, duration: 0.35, ease: ease.quick, transformOrigin: '50% 50%' }, 0.55)
    // The garment leaves with the first pointer, getting smaller as it goes.
    .to(goods, { x: -190, y: 70, scale: 0.25, opacity: 0, duration: 0.5, ease: 'power2.in', svgOrigin: `${CENTRE} ${TOP + SEED.y}` }, 0.62)
    .to(first, { x: -196, y: 70, duration: 0.5, ease: 'power2.in' }, 0.62)
    .call(() => (view.sold = true), null, 1.12)
    .to(second, { x: 4, y: 4, duration: 0.3, ease: ease.quick }, 0.9)
    .fromTo(cross, { scale: 0, opacity: 1 }, { scale: 1, opacity: 1, duration: 0.2, ease: 'back.out(3)', transformOrigin: '50% 50%' }, 1.2)
    .to(second, { keyframes: { x: [14, -6, 10, 4] }, duration: 0.35, ease: ease.scrub }, 1.25)
    .to([first, second, cross], { opacity: 0, duration: 0.25 }, 1.7)
  // Where no pin scrolls it back (phones, case pages), the item returns by itself.
  if (!pin) sale.eventCallback('onComplete', () => (soon = gsap.delayedCall(2.5, restock)))
}
// Back on the hanger: for another look, or before the orange turns back into the dot.
function restock() {
  if (!sale) return
  sale.revert()
  sale = null
  view.sold = false
}

function morphTo(value, how = { duration: duration.quick, ease: ease.quick }) {
  gsap.to(view, { morph: value, ...how, duration: reduced ? 0 : how.duration, overwrite: 'auto' })
}
watch(
  () => [view.morph, type.value],
  () => morphs[type.value]?.progress(view.morph),
)

useDotStation({
  id: 'store',
  el: () => root.value.querySelector('[data-station]'),
  order: 6,
  arrive: () => pin && pin.start + (pin.end - pin.start) * 0.06,
  leave: () => pin && pin.end,
  onArrive: () => {
    view.landed = true
    if (pin) return
    // Stacked layouts play it once: the shirt forms, then the sale.
    soon?.kill()
    if (visit.returning) return morphTo(1)
    morphTo(1, { duration: duration.scene, ease: ease.scene })
    soon = gsap.delayedCall(duration.scene + 0.6, sell)
  },
  onLeave: () => {
    restock()
    view.landed = false
    if (!pin) view.morph = 0
  },
})

onMounted(() => {
  hangers = [...svg.value.querySelectorAll('.hanger')]
  orange = svg.value.querySelector('.orange')
  fills = [...svg.value.querySelectorAll('.morph')]
  place()
  sight = new IntersectionObserver(
    ([entry]) => {
      if (entry.isIntersecting) loadMorph()
      run(entry.isIntersecting)
    },
    { rootMargin: '100% 0px' },
  )
  sight.observe(root.value)
})

let loading = null
let gone = false
function loadMorph() {
  if (reduced) return
  loading ??= import('gsap/MorphSVGPlugin').then(({ MorphSVGPlugin }) => {
    if (gone) return
    gsap.registerPlugin(MorphSVGPlugin)
    morphs = fills.map((path, i) => {
      path.setAttribute('d', CIRCLE)
      return gsap.to(path, { morphSVG: GARMENTS[i].outline, ease: ease.scrub, duration: 1, paused: true })
    })
    morphs[type.value].progress(view.morph)
  })
}

useMotion((conditions) => {
  reduced = conditions.reduced
  if (reduced || props.settled) return
  const scene = root.value.closest('[data-scene]')
  const clamp = (value) => Math.min(1, Math.max(0, value))
  view.landed = false
  view.morph = fromScroll = 0

  // The rail draws across, then the clothes slide in along it.
  const enter = (p) => {
    svg.value.style.setProperty('--rail', clamp(p / 0.6))
    rail.enter = (1 - gsap.parseEase('power3.out')(clamp((p - 0.3) / 0.7))) * 900
  }

  if (conditions.pinned) {
    enter(0)
    pin = ScrollTrigger.create({
      trigger: scene,
      pin: true,
      start: () => (scene.offsetHeight > window.innerHeight ? 'bottom bottom' : 'top top'),
      end: '+=120%',
      invalidateOnRefresh: true,
      onUpdate: ({ progress, direction }) => {
        // The dot becomes the shirt, stays, and turns back before the section leaves.
        const morph = clamp((progress - 0.1) / 0.22) * (1 - clamp((progress - 0.88) / 0.1))
        if (Math.abs(morph - fromScroll) > 0.001) {
          fromScroll = morph
          morphTo(morph)
        }
        if (progress > 0.58 && progress < 0.86 && direction > 0) sell()
        if (progress < 0.5 || progress >= 0.86) restock()
      },
    })
    ScrollTrigger.create({
      trigger: scene,
      start: 'top 80%',
      end: () => pin.start + 1,
      onUpdate: (self) => enter(self.progress),
      onRefresh: (self) => enter(self.progress),
    })
  } else {
    enter(0)
    const time = { p: 0 }
    const play = gsap.to(time, {
      p: 1,
      duration: duration.scene * 1.4,
      ease: ease.scrub,
      onUpdate: () => enter(time.p),
      scrollTrigger: { trigger: root.value, start: 'top 75%', once: true },
    })
    if (visit.returning) play.progress(1)
  }

  return () => {
    pin = null
    restock()
    run(false)
    pendulums.forEach((p) => Object.assign(p, { angle: 0, velocity: 0 }))
    svg.value.style.removeProperty('--rail')
    Object.assign(rail, { enter: 0 })
    Object.assign(view, { landed: true, morph: 1 })
    place()
  }
})

onBeforeUnmount(() => {
  soon?.kill()
  restock()
  gone = true
  restock()
  run(false)
  sight.disconnect()
  gsap.killTweensOf([rail, view])
  morphs.forEach((tween) => tween.kill())
})
</script>

<template>
  <div ref="root" class="drawing drawing--3d-store store" @pointerdown="down" @pointermove="move" @pointerup="up" @pointercancel="up">
    <svg ref="svg" viewBox="40 40 360 214" aria-hidden="true">
      <line class="bar" x1="0" y1="52" x2="440" y2="52" />
      <ellipse class="stand" :cx="CENTRE" cy="228" rx="66" ry="11" />

      <g v-for="(_, i) in COUNT" :key="i" class="hanger" :transform="`translate(${hangAt(i, 0)} 0)`" :data-item="i">
        <path class="line" :d="HOOK" :transform="`translate(0 ${TOP})`" />
        <g :transform="`translate(0 ${TOP})`" :visibility="view.sold && current === i ? 'hidden' : 'visible'">
          <path class="line" :d="garmentOf(i).outline" />
          <path v-for="d in garmentOf(i).lines" :key="d" class="line" :d="d" />
          <path v-for="d in garmentOf(i).faint" :key="d" class="faint" :d="d" />
        </g>
      </g>

      <!-- The one orange thing: the garment in the middle, or the dot it came from. -->
      <g class="goods">
        <g v-show="view.landed && !view.sold && view.morph > 0" class="orange" :transform="`translate(${hangAt(1, 0)} ${TOP})`">
          <path v-for="(_, i) in GARMENTS" v-show="type === i" :key="i" class="morph" :d="GARMENTS[i].outline" />
        </g>
      </g>
      <circle class="seed" data-station="store" :cx="CENTRE" :cy="TOP + SEED.y" :r="SEED.radius" :opacity="view.morph > 0 ? 0 : 1" />

      <g :transform="`translate(${CENTRE} ${TOP + SEED.y})`">
        <circle class="ring line" r="14" opacity="0" />
        <g class="cross" opacity="0"><path class="line bold" d="M30-12l18 18m0-18l-18 18" /></g>
        <path class="first pointer" d="M0 0l22 18h-13l-7 12z" opacity="0" />
        <path class="second pointer hollow" d="M0 0l22 18h-13l-7 12z" opacity="0" />
      </g>
    </svg>
    <input
      v-if="live"
      class="sr-only"
      type="range"
      min="0"
      :max="GARMENTS.length - 1"
      :value="type"
      :aria-label="ui.rail.label"
      :aria-valuetext="ui.rail.items[type]"
      @input="browse"
      @pointerdown.stop
    />
  </div>
</template>

<style scoped>
.store {
  touch-action: pan-y;
  cursor: grab;
  user-select: none;
}

.store:active {
  cursor: grabbing;
}

.store:focus-within {
  outline: 2px solid var(--paper);
  outline-offset: -2px;
}

svg {
  width: 100%;
  height: auto;
  overflow: visible;
}

.line,
.faint,
.bar,
.stand {
  fill: none;
  stroke: var(--paper);
  stroke-width: 2;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.faint {
  stroke: #6d6d6d;
  stroke-width: 1.4;
}

/* The rail runs the whole width of the page, whatever size the drawing is. */
.bar {
  transform: scaleX(calc(var(--rail, 1) * 12));
  transform-box: view-box;
  transform-origin: 50% 50%;
}

.morph,
.seed {
  fill: var(--accent);
}

.bold {
  stroke-width: 4;
}

.pointer {
  fill: var(--paper);
  stroke: var(--paper);
  stroke-width: 2;
  stroke-linejoin: round;
}

.hollow {
  fill: var(--ink);
}
</style>
