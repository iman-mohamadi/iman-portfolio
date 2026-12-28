<script setup>
// Storyboard row 4: the page turns to night, the windows come on, and the dot becomes a booking.
import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import Drawing from '../ui/Drawing.vue'
import { crops } from '../ui/crops.js'
import { ui } from '../../content/site.js'
import { useLive } from '../ui/useLive.js'
import { useDotStation } from '../../dot/useDotStation.js'
import { duration, ease, gsap, ScrollTrigger, visit } from '../../motion/index.js'
import { useMotion } from '../../motion/useMotion.js'
import {
  centre, CIRCLE, COLS, colAt, dragEdges, DRAWN, edges, lightsAt, onGrid, PILL, rowAt, ROWS, shape, WINDOW, windowX, windowY,
} from '../../scenes/hotelyar.js'

const root = ref(null)
const layer = ref(null)
const station = ref(null)
const live = useLive()

const props = defineProps({ settled: Boolean })

const booking = reactive({ ...DRAWN })
// What is on screen: the range's edges and height, and how far it has stretched from a circle.
const view = reactive({ ...edges(DRAWN), y: centre(DRAWN.row, 0).y, stretch: 1, landed: true })
const cursor = reactive({ row: DRAWN.row, col: DRAWN.from })

const first = computed(() => centre(booking.row, Math.min(booking.from, booking.to)))
const range = computed(() => shape(view, first.value.x, view.stretch))
const covered = computed(() => {
  const inside = []
  for (let col = 0; col < COLS; col++) {
    const x = windowX(col)
    if (x >= view.left && x + WINDOW.width <= view.right) inside.push(col)
  }
  return inside
})
const booked = (row, col) => row === booking.row && col >= Math.min(booking.from, booking.to) && col <= Math.max(booking.from, booking.to)

let pin = null
let dragging = null
let reduced = false
let fromScroll = 0

const tween = (to, how) =>
  gsap.to(view, { ...to, ...how, duration: reduced ? 0 : how.duration, overwrite: 'auto' })
const stretchTo = (stretch, how = { duration: duration.quick, ease: ease.quick }) => tween({ stretch }, how)
const snap = () => {
  tween({ ...edges(booking), y: centre(booking.row, 0).y }, { duration: duration.spring, ease: ease.spring })
  stretchTo(1)
}

// The scroll only takes over again once it asks for something different than it did last.
function scrollStretch(value) {
  if (Math.abs(value - fromScroll) < 0.001) return
  fromScroll = value
  if (!dragging) stretchTo(value)
}

function book(row, from, to = from) {
  Object.assign(booking, { row, from, to })
  Object.assign(cursor, { row, col: to })
  snap()
}

function point(event) {
  return new DOMPoint(event.clientX, event.clientY).matrixTransform(layer.value.getScreenCTM().inverse())
}
function down(event) {
  const at = point(event)
  if (event.button > 0 || !view.landed || !onGrid(at.x, at.y)) return
  event.preventDefault()
  layer.value.setPointerCapture(event.pointerId)
  dragging = { col: colAt(at.x), before: { ...booking } }
  book(rowAt(at.y), dragging.col)
}
function move(event) {
  if (!dragging) return
  const { x } = point(event)
  booking.to = cursor.col = colAt(x)
  tween(dragEdges(dragging.col, x), { duration: 0.08, ease: ease.quick })
}
function up() {
  if (!dragging) return
  dragging = null
  snap()
}
// A vertical swipe scrolls the page: the browser takes the pointer back, so undo the touch.
function cancel() {
  if (!dragging) return
  const { row, from, to } = dragging.before
  dragging = null
  book(row, from, to)
}

const STEPS = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] }
function key(event) {
  const step = STEPS[event.key]
  const select = event.key === ' ' || event.key === 'Enter'
  if (!step && !select) return
  event.preventDefault()
  if (select) return book(cursor.row, cursor.col)

  const row = Math.min(ROWS - 1, Math.max(0, cursor.row + step[0]))
  const col = Math.min(COLS - 1, Math.max(0, cursor.col + step[1]))
  // Shift stretches the booking along its floor; a plain arrow only moves the focus.
  if (event.shiftKey && !step[0]) book(row, booking.row === row ? booking.from : cursor.col, col)
  Object.assign(cursor, { row, col })
  layer.value.querySelector(`[data-cell="${row}-${col}"]`).focus()
}

useDotStation({
  id: 'hotelyar',
  el: station,
  order: 4,
  arrive: () => pin && pin.start + (pin.end - pin.start) * 0.15,
  leave: () => pin && pin.end,
  onArrive: () => {
    view.landed = true
    if (!pin) stretchTo(1, { duration: duration.move, ease: ease.move })
  },
  onLeave: () => {
    view.landed = false
    if (!pin) stretchTo(0, { duration: 0 })
  },
})

// Window by window, as the arrival goes from 0 to 1.
let windows = []
function light(progress) {
  for (const { el, at } of windows) el.style.opacity = Math.min(1, Math.max(0, (progress - at) / 0.1))
}

onMounted(() => {
  const drawn = root.value.querySelectorAll('.drawing rect[width="20"], .layer .unbooked')
  windows = [...drawn].map((el) => {
    const col = colAt(Number(el.getAttribute('x')) + WINDOW.width / 2)
    const row = rowAt(Number(el.getAttribute('y')) + WINDOW.height / 2)
    return { el, at: lightsAt(row, col, el.getAttribute('fill') === '#fff') }
  })
})

useMotion((conditions) => {
  reduced = conditions.reduced
  if (reduced || props.settled) return
  const scene = root.value.closest('[data-scene]')
  const clamp = (value) => Math.min(1, Math.max(0, value))

  view.landed = false
  view.stretch = fromScroll = 0
  scene.classList.add('is-turning')

  // The ink opens upward and outward from the ground line under the hotel, taking the
  // drawing with it: its white lines only exist on the dark.
  // Sizes are kept between resizes: reading them on every scroll update forced a layout.
  let size = null
  const resizes = new ResizeObserver(() => (size = null))
  resizes.observe(scene)
  const night = (k) => {
    size ??= { height: scene.offsetHeight, top: root.value.offsetTop }
    const top = (1 - k) * size.height
    scene.style.setProperty('--ink-top', `${top}px`)
    scene.style.setProperty('--ink-side', `${(1 - k) * 25}%`)
    const hidden = Math.max(0, top - size.top)
    root.value.style.clipPath = k < 1 ? `inset(${hidden}px 0 0 0)` : ''
  }
  const arrive = (p) => {
    night(clamp(p / 0.6))
    light(clamp((p - 0.3) / 0.7))
  }

  // Side by side: pinned, and the scroll drives everything. Stacked: it plays once.
  if (conditions.pinned) {
    arrive(0)
    pin = ScrollTrigger.create({
      trigger: scene,
      pin: true,
      start: () => (scene.offsetHeight > window.innerHeight ? 'bottom bottom' : 'top top'),
      end: '+=120%',
      invalidateOnRefresh: true,
      // Stretch out, hold, and draw back into a circle before the section leaves.
      onUpdate: ({ progress }) => scrollStretch(clamp((progress - 0.2) / 0.35) * (1 - clamp((progress - 0.86) / 0.12))),
    })
    ScrollTrigger.create({
      trigger: scene,
      start: 'top 75%',
      end: () => pin.start + (pin.end - pin.start) * 0.12,
      onUpdate: (self) => arrive(self.progress),
      onRefresh: (self) => arrive(self.progress),
    })
  } else {
    // Stacked, the words sit where the ink would rise through them: it is night already,
    // and only the windows come on.
    night(1)
    light(0)
    const time = { p: 0 }
    const play = gsap.to(time, {
      p: 1,
      duration: duration.scene * 1.5,
      ease: ease.scrub,
      onUpdate: () => light(time.p),
      scrollTrigger: { trigger: scene, start: 'top 60%', once: true },
    })
    if (visit.returning) play.progress(1)
  }

  return () => {
    pin = null
    resizes.disconnect()
    night(1)
    light(1)
    scene.classList.remove('is-turning')
    Object.assign(view, { landed: true, stretch: 1 })
  }
})

onBeforeUnmount(() => gsap.killTweensOf(view))
</script>

<template>
  <div ref="root" class="hotel">
    <Drawing name="hotelyar" :crop="crops.hotelyar" />
    <!-- Laid exactly over the drawing, in the drawing's own coordinates. -->
    <svg
      ref="layer"
      class="layer"
      :viewBox="crops.hotelyar"
      @pointerdown="down"
      @pointermove="move"
      @pointerup="up"
      @pointercancel="cancel"
    >
      <rect
        v-for="col in DRAWN.to - DRAWN.from + 1"
        :key="col"
        class="unbooked"
        :x="windowX(DRAWN.from + col - 1)"
        :y="windowY(DRAWN.row)"
        v-bind="WINDOW"
        rx="4"
        fill="#3a3a3a"
      />
      <circle ref="station" class="night" data-station="hotelyar" :cx="first.x" :cy="first.y" :r="CIRCLE / 2" />
      <g v-show="view.landed" class="range" aria-hidden="true">
        <clipPath id="hotelyar-range">
          <rect v-bind="range" />
        </clipPath>
        <rect class="fill" clip-path="url(#hotelyar-range)" x="80" :y="view.y - PILL.height / 2" width="280" :height="PILL.height" />
        <rect
          v-for="(col, i) in covered"
          :key="col"
          :x="windowX(col)"
          :y="view.y - WINDOW.height / 2"
          v-bind="WINDOW"
          rx="4"
          :fill="i === 0 || i === covered.length - 1 ? '#ffffff' : '#ff9471'"
          :opacity="view.stretch"
        />
      </g>
      <g v-if="live" role="grid" :aria-label="ui.booking.label" aria-multiselectable="true" @keydown="key">
        <g v-for="(_, row) in ROWS" :key="row" role="row">
          <g
            v-for="(__, col) in COLS"
            :key="col"
            role="gridcell"
            class="cell"
            :data-cell="`${row}-${col}`"
            :tabindex="cursor.row === row && cursor.col === col ? 0 : -1"
            :aria-selected="booked(row, col)"
            :aria-label="`${ui.booking.floor} ${ROWS - row}, ${ui.booking.night} ${col + 1}`"
            @focus="Object.assign(cursor, { row, col })"
          >
            <rect :x="windowX(col) - 3" :y="windowY(row) - 3" :width="WINDOW.width + 6" :height="WINDOW.height + 6" rx="6" />
          </g>
        </g>
      </g>
    </svg>
  </div>
</template>

<style scoped>
.hotel {
  position: relative;
}

/* The page behind is the ink; the drawing's own booking is replaced by the live one. */
.hotel :deep(.drawing svg > rect:first-child),
.hotel :deep(.drawing [data-dot]),
.hotel :deep(.drawing [data-dot] ~ rect) {
  display: none;
}

.layer {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  touch-action: pan-y;
}

.night,
.fill {
  fill: var(--accent);
}

.cell {
  cursor: pointer;
  outline: none;
}

.cell rect {
  fill: transparent;
}

.cell:focus-visible rect {
  stroke: var(--paper);
  stroke-width: 2;
}
</style>
