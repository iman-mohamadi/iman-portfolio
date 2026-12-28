<script setup>
// Storyboard row 3: the drawing draws itself, becomes 3D, and stretches. The orange dot is
// the handle on its dimension line.
import { onBeforeUnmount, onMounted, ref } from 'vue'
import Drawing from '../ui/Drawing.vue'
import { crops } from '../ui/crops.js'
import { ui } from '../../content/site.js'
import { useLive } from '../ui/useLive.js'
import { useDotStation } from '../../dot/useDotStation.js'
import { duration, ease, gsap, ScrollTrigger, visit } from '../../motion/index.js'
import { useMotion } from '../../motion/useMotion.js'
import { mountStage } from '../../three/mountStage.js'
import { drawerAt, drawersAt, drawersFor, NARROW, stepFor, STEPS, WIDE, widthFor } from '../../scenes/woodcoder.js'

const COS = Math.cos(Math.PI / 6)
const SIN = 0.5

const props = defineProps({ settled: Boolean })

const root = ref(null)
const grip = ref(null)
const slider = ref(null)
const live = useLive()
const flat = ref(false) // no 3D here, so there is nothing to resize
const state = { width: NARROW }
const open = [0, 0, 0, 0, 0, 0]

let svg, handle, view, model, unmountStage, resizes
let pin = null
let drawn = 1 // how much of the drawing is on the page, 0 to 1
let reduced = false
let dragging = null
let hovered = -1
let fromScroll = NARROW

// Before the 3D is there, the drawing stays exactly as it is.
function render() {
  // The slider answers even before the 3D arrives, so the keyboard never skips it.
  const step = stepFor(state.width)
  if (slider.value) {
    slider.value.value = step
    slider.value.setAttribute('aria-valuetext', `${drawersFor(step)} ${ui.resize.drawers}`)
  }
  if (!view) return
  const along = state.width - WIDE // the source handle sits at the far end of the line
  handle.style.transform = `translate(${along * COS}px, ${along * SIN}px)`
  model.update(state.width, drawersAt(state.width), open)
  view.invalidate()
  place()
}

// Puts the grab area and focus ring over the handle.
function place() {
  const matrix = svg.getScreenCTM()
  const box = root.value.getBoundingClientRect()
  if (!matrix) return
  const x = 224.9 + (state.width - NARROW) * COS
  const y = 207.2 + (state.width - NARROW) * SIN
  grip.value.style.transform = `translate(${x * matrix.a + matrix.e - box.left}px, ${y * matrix.d + matrix.f - box.top}px)`
}

function resizeTo(width, how = { duration: duration.quick, ease: ease.quick }) {
  gsap.to(state, { width, ...how, duration: reduced ? 0 : how.duration, overwrite: true, onUpdate: render, onComplete: render })
}
const settle = (step) => resizeTo(widthFor(step), { duration: duration.spring, ease: ease.spring })

// The scroll only takes over again once it asks for a different size than it did last.
function scrollTo(width) {
  if (Math.abs(width - fromScroll) < 0.01) return
  fromScroll = width
  if (!dragging) resizeTo(width)
}

function down(event) {
  if (event.button > 0) return
  event.preventDefault()
  event.currentTarget.setPointerCapture(event.pointerId)
  gsap.killTweensOf(state)
  dragging = { x: event.clientX, y: event.clientY, width: state.width, scale: svg.getScreenCTM().a }
}
function move(event) {
  if (!dragging) return
  const along = ((event.clientX - dragging.x) * COS + (event.clientY - dragging.y) * SIN) / dragging.scale
  state.width = Math.min(WIDE, Math.max(NARROW, dragging.width + along))
  render()
}
function up() {
  if (!dragging) return
  dragging = null
  settle(stepFor(state.width))
}

function drawerUnder(event) {
  if (!view || !root.value.classList.contains('is-live')) return -1
  const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(svg.getScreenCTM().inverse())
  return drawerAt(drawersAt(state.width), point.x, point.y)
}
function show(index) {
  if (index === hovered) return
  hovered = index
  open.forEach((_, i) =>
    gsap.to(open, { [i]: i === index ? 1 : 0, duration: reduced ? 0 : duration.quick, ease: ease.quick, overwrite: 'auto', onUpdate: render }),
  )
}
const hover = (event) => event.pointerType === 'mouse' && show(drawerUnder(event))
const leave = (event) => event.pointerType === 'mouse' && show(-1)
// The keyboard's way to the drawers: each press opens the next, then all are shut.
function openNext() {
  if (!view || !root.value.classList.contains('is-live')) return
  const next = hovered + 1
  show(next < drawersAt(state.width).length ? next : -1)
}
function tap(event) {
  if (event.pointerType === 'mouse') return
  const index = drawerUnder(event)
  show(index === hovered ? -1 : index)
}

// One <line> for every ink edge of the drawing, so each can grow from its start.
function sketch() {
  const edges = []
  for (const shape of svg.querySelectorAll('[stroke="#161616"]')) {
    if (shape.tagName === 'polygon') {
      const points = shape.getAttribute('points').trim().split(/\s+/).map((pair) => pair.split(',').map(Number))
      points.forEach((point, i) => edges.push([point, points[(i + 1) % points.length], 2]))
    } else if (shape.tagName === 'line') {
      const end = (n) => [Number(shape.getAttribute(`x${n}`)), Number(shape.getAttribute(`y${n}`))]
      edges.push([end(1), end(2), shape.getAttribute('stroke-width')])
    }
  }

  const NS = 'http://www.w3.org/2000/svg'
  const layer = svg.appendChild(document.createElementNS(NS, 'g'))
  layer.setAttribute('class', 'sketch')
  return edges.map(([[x1, y1], [x2, y2], stroke]) => {
    const group = layer.appendChild(document.createElementNS(NS, 'g'))
    group.setAttribute('transform', `translate(${x1} ${y1}) rotate(${(Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI})`)
    const line = group.appendChild(document.createElementNS(NS, 'line'))
    line.setAttribute('x2', Math.hypot(x2 - x1, y2 - y1))
    line.setAttribute('stroke-width', stroke)
    return line
  })
}

let lines = []
function draw(progress) {
  drawn = progress
  const each = 0.3 // share of the drawing time one line takes
  lines.forEach((line, i) => {
    const from = (i / lines.length) * (0.85 - each)
    const k = Math.min(1, Math.max(0, (progress - from) / each))
    line.style.transform = `scaleX(${k})`
    line.style.opacity = k ? 1 : 0
  })
  root.value.style.setProperty('--ink-in', Math.min(1, Math.max(0, (progress - 0.85) / 0.14)))
  root.value.classList.toggle('is-sketching', progress < 1)
  root.value.classList.toggle('is-live', progress >= 1)
}

useDotStation({
  id: 'woodcoder',
  el: () => root.value.querySelector('[data-dot]'),
  order: 3,
  arrive: () => pin && pin.start + (pin.end - pin.start) * 0.18,
  leave: () => pin && pin.end,
})

onMounted(() => {
  svg = root.value.querySelector('svg')
  handle = svg.querySelector('[data-dot]')
  handle.setAttribute('data-station', 'woodcoder')
  // The parts the 3D unit replaces.
  for (const part of svg.querySelectorAll('polygon[stroke="#161616"], line[stroke-width="4"]')) part.classList.add('cab')
  lines = sketch()
  draw(drawn)

  unmountStage = mountStage(
    root.value.querySelector('.drawing'),
    async () => {
      const { buildWoodcoder } = await import('../../three/woodcoder.js')
      model = buildWoodcoder()
      model.update(state.width, drawersAt(state.width), open)
      return model.group
    },
    (attached) => {
      view = attached
      root.value.classList.add('is-ready')
      render()
    },
    () => (flat.value = true),
  )
  resizes = new ResizeObserver(() => view && place())
  resizes.observe(root.value)
})

useMotion((conditions) => {
  reduced = conditions.reduced
  if (reduced || props.settled) return
  const scene = root.value.closest('[data-scene]')
  const stretch = (p) => NARROW + (WIDE - NARROW) * Math.min(1, Math.max(0, p))

  // Side by side: pinned, and the scroll drives everything. Stacked: it plays once.
  if (conditions.pinned) {
    draw(0)
    pin = ScrollTrigger.create({
      trigger: scene,
      pin: true,
      start: () => (scene.offsetHeight > window.innerHeight ? 'bottom bottom' : 'top top'),
      end: '+=150%',
      invalidateOnRefresh: true,
      onUpdate: (self) => scrollTo(stretch((self.progress - 0.3) / 0.55)),
    })
    ScrollTrigger.create({
      trigger: scene,
      start: 'top 70%',
      end: () => pin.start + (pin.end - pin.start) * 0.15,
      onUpdate: (self) => draw(self.progress),
      onRefresh: (self) => draw(self.progress),
    })
  } else {
    draw(0)
    const time = { drawn: 0, stretch: 0 }
    const play = gsap
      .timeline({ scrollTrigger: { trigger: root.value, start: 'top 75%', once: true } })
      .to(time, { drawn: 1, duration: duration.scene, ease: ease.scrub, onUpdate: () => draw(time.drawn) })
      .to(time, { stretch: 1, duration: duration.scene, ease: ease.scene, onUpdate: () => scrollTo(stretch(time.stretch)) }, '+=0.3')
    if (visit.returning) play.progress(1)
  }

  return () => {
    pin = null
    draw(1)
  }
})

onBeforeUnmount(() => {
  gsap.killTweensOf([state, open])
  resizes.disconnect()
  unmountStage()
  view = null
})
</script>

<template>
  <div ref="root" class="wood" @pointermove="hover" @pointerleave="leave" @pointerup="tap">
    <Drawing name="woodcoder" :crop="crops.woodcoder" />
    <input
      v-if="live && !flat"
      ref="slider"
      class="sr-only"
      type="range"
      min="0"
      :max="STEPS - 1"
      step="1"
      value="0"
      :aria-label="ui.resize.label"
      aria-describedby="drawer-hint"
      @keydown.enter.prevent="openNext"
      @keydown.space.prevent="openNext"
      @blur="show(-1)"
      @input="settle(Number($event.target.value))"
    />
    <span id="drawer-hint" class="sr-only">{{ ui.resize.open }}</span>
    <div ref="grip" class="wood__grip" aria-hidden="true" @pointerdown="down" @pointermove="move" @pointerup.stop="up" @pointercancel="up"></div>
  </div>
</template>

<style scoped>
.wood {
  position: relative;
}

/* A 48px thumb target centred on the handle, with the focus ring inside it. */
.wood__grip {
  position: absolute;
  top: -24px;
  left: -24px;
  width: 48px;
  height: 48px;
  border-radius: 50%;
  visibility: hidden;
  touch-action: pan-y;
  cursor: grab;
}

.wood__grip:active {
  cursor: grabbing;
}

.wood.is-ready .wood__grip {
  visibility: visible;
}

.wood input:focus-visible ~ .wood__grip {
  box-shadow: inset 0 0 0 2px var(--ink);
}

/* The drawing stays under the canvas: the dimension line and handle are still its own. */
.wood :deep(.drawing.is-3d > svg) {
  visibility: visible;
}

.wood :deep(.stage) {
  pointer-events: none;
  opacity: 0;
}

.wood.is-live :deep(.stage) {
  opacity: 1;
}

.wood.is-live :deep(.drawing.is-3d .cab) {
  opacity: 0;
}

/* While it draws itself: fills and fine details fade in once the lines are there. */
.wood.is-sketching :deep(svg > :not(rect, .sketch, [data-dot])) {
  opacity: var(--ink-in, 0);
}

.wood :deep(.sketch line) {
  stroke: var(--ink);
  stroke-linecap: round;
}

.wood:not(.is-sketching) :deep(.sketch) {
  display: none;
}
</style>
