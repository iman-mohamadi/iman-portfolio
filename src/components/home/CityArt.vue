<script setup>
// Storyboard row 7: the city comes up block by block, the dot becomes a car and drives through
// it, lighting windows, and leaves over the edge as a dot again.
import { onBeforeUnmount, onMounted, ref } from 'vue'
import Drawing from '../ui/Drawing.vue'
import { crops } from '../ui/crops.js'
import { useDotStation } from '../../dot/useDotStation.js'
import { duration, ease, gsap, ScrollTrigger, visit } from '../../motion/index.js'
import { useMotion } from '../../motion/useMotion.js'
import { toDrawing } from '../../three/iso.js'
import { mountStage } from '../../three/mountStage.js'
import { BUILDINGS, CENTRE, poseAt, riseAt, sceneAt } from '../../scenes/city.js'

const MARKER = 34 // the dot's size on the road, in drawing units
const YAW = (3 * Math.PI) / 180
const START = poseAt(0)

const props = defineProps({ settled: Boolean })

const root = ref(null)
const anchor = ref(null)

const state = { rise: 1, p: 1, yaw: 0 }
let view, model, svg, unmountStage, resizes
let pin = null
let moving = false
let landed = false
let pointer = null

// Everything on screen, from the state.
function render() {
  if (!moving) return
  const { car, drive, gone } = sceneAt(state.p)
  const pose = poseAt(drive)
  // The view drifts after the car, a little. At the start it is exactly the drawing.
  const follow = { x: -(pose.x - START.x) * 0.07, z: -(pose.z - START.z) * 0.07 }
  const here = landed && car
  if (view) {
    model.update({ rise: BUILDINGS.map((_, i) => riseAt(i, state.rise)), drive, pose: here ? pose : null, yaw: state.yaw, follow })
    view.invalidate()
  }

  // The round marker: where the car waits to appear, and where it leaves from.
  const cos = Math.cos(state.yaw)
  const sin = Math.sin(state.yaw)
  const dx = pose.x - CENTRE.x
  const dz = pose.z - CENTRE.z
  const screen = toDrawing(CENTRE.x + dx * cos + dz * sin + follow.x, 6, CENTRE.z - dx * sin + dz * cos + follow.z)
  const matrix = svg.getScreenCTM()
  const box = root.value.getBoundingClientRect()
  if (!matrix) return
  const size = MARKER * matrix.a
  const x = screen.x * matrix.a + matrix.e - box.left - size / 2
  const y = screen.y * matrix.d + matrix.f - box.top - size / 2
  Object.assign(anchor.value.style, { width: `${size}px`, height: `${size}px`, transform: `translate(${x}px, ${y}px)` })
  anchor.value.style.opacity = !car || gone ? 1 : 0
  // Without 3D the drawing's own car stands in, once the dot has landed.
  root.value.classList.toggle('has-car', here && !view)
}

function scene() {
  return root.value.closest('[data-scene]')
}

useDotStation({
  id: 'city',
  el: anchor,
  order: 7,
  arrive: () => pin && pin.start + (pin.end - pin.start) * 0.05,
  leave: () => pin && pin.end,
  onArrive: () => {
    landed = true
    render()
    // No scroll to drive it on the case page: it sets off by itself.
    if (props.settled && moving) {
      gsap.to(state, { p: 1, duration: duration.scene * 5, delay: 0.4, ease: ease.scrub, overwrite: 'auto', onUpdate: render })
    }
  },
  onLeave: () => {
    landed = false
    render()
  },
})

function look(event) {
  if (!moving) return // a mouse moving over it, or a thumb drawn sideways
  const k = Math.max(-1, Math.min(1, (event.clientX / window.innerWidth) * 2 - 1))
  pointer?.(k * YAW)
}

onMounted(() => {
  svg = root.value.querySelector('svg')
  resizes = new ResizeObserver(render)
  resizes.observe(root.value)
  scene().addEventListener('pointermove', look)
})

useMotion(({ reduced, pinned }) => {
  if (reduced) return // the drawing is the finished city
  const article = scene()
  const clamp = (value) => Math.min(1, Math.max(0, value))
  moving = true
  root.value.classList.add('is-moving')
  Object.assign(state, { rise: props.settled ? 1 : 0, p: 0 })
  pointer = gsap.quickTo(state, 'yaw', { duration: duration.move, ease: ease.move, onUpdate: render })

  unmountStage = mountStage(
    root.value.querySelector('.drawing'),
    async () => {
      const { buildCity } = await import('../../three/city.js')
      model = buildCity()
      return model.group
    },
    (attached) => {
      view = attached
      root.value.classList.add('is-ready')
      render()
    },
  )

  // Side by side: pinned, and the scroll drives everything. Stacked: it plays once.
  if (props.settled) {
    render()
  } else if (pinned) {
    pin = ScrollTrigger.create({
      trigger: article,
      pin: true,
      start: () => (article.offsetHeight > window.innerHeight ? 'bottom bottom' : 'top top'),
      end: '+=160%',
      invalidateOnRefresh: true,
      onUpdate: (self) => {
        state.p = self.progress
        render()
      },
    })
    const up = (p) => {
      state.rise = clamp(p)
      render()
    }
    ScrollTrigger.create({
      trigger: article,
      start: 'top 65%',
      end: () => pin.start + (pin.end - pin.start) * 0.1,
      onUpdate: (self) => up(self.progress),
      onRefresh: (self) => up(self.progress),
    })
  } else {
    const play = gsap
      .timeline({ scrollTrigger: { trigger: root.value, start: 'top 60%', once: true } })
      .to(state, { rise: 1, duration: duration.scene * 1.5, ease: ease.scrub, onUpdate: render })
      .to(state, { p: 1, duration: duration.scene * 5, ease: ease.scrub, onUpdate: render }, '-=0.4')
    if (visit.returning) play.progress(1)
  }

  return () => {
    pin = null
    moving = false
    pointer = null
    view = null
    unmountStage()
    root.value.classList.remove('is-moving', 'is-ready', 'has-car')
    anchor.value.style.opacity = 0
  }
})

onBeforeUnmount(() => {
  gsap.killTweensOf(state)
  resizes.disconnect()
  scene()?.removeEventListener('pointermove', look)
})
</script>

<template>
  <div ref="root" class="city">
    <Drawing name="3d-city" :crop="crops['3d-city']" />
    <div ref="anchor" class="city__marker" data-station="city" aria-hidden="true"></div>
  </div>
</template>

<style scoped>
.city {
  position: relative;
  touch-action: pan-y;
}

.city__marker {
  position: absolute;
  top: 0;
  left: 0;
  border-radius: 50%;
  background: var(--accent);
  opacity: 0;
  pointer-events: none;
}

/* The car is the orange thing: until the dot gets here, the drawing has none. */
.city.is-moving :deep([data-dot]) {
  opacity: 0;
}

.city.has-car :deep([data-dot]) {
  opacity: 1;
}

/* The 3D city grows from flat, so the finished drawing must not show first. */
.city.is-ready :deep(.drawing:not(.is-lost) > svg) {
  visibility: hidden;
}
</style>
