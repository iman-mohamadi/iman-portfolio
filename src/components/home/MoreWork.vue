<script setup>
// Storyboard row 8: four tiles. The dot rests in one and jumps to the tile being looked at,
// which plays its short loop. Exactly one thing is orange: a tile's own element, or the
// jumping marker between two of them.
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import Reveal from '../ui/Reveal.vue'
import Drawing from '../ui/Drawing.vue'
import { projects, ui } from '../../content/site.js'
import { useDotStation } from '../../dot/useDotStation.js'
import { duration, ease, gsap, ScrollTrigger } from '../../motion/index.js'
import { useMotion } from '../../motion/useMotion.js'
import { SPOTS, WINNERS } from '../../scenes/more.js'

const tiles = projects.filter((p) => !p.chapter)
const BASE = 100 // the marker's own size; it is scaled to each spot

const grid = ref(null)
const marker = ref(null)
const active = ref(0)
const landed = ref(true) // without motion the dot is simply in the first tile
const flying = ref(false)
const orange = computed(() => (landed.value && !flying.value ? active.value : -1))

const at = { x: 0, y: 0, scale: 1 } // where the marker is
const hop = { k: 1 }
let from = null
let tween = null
let resizes = null
let loops = []
let reduced = false

function spot(index) {
  const svg = grid.value.querySelectorAll('.tile__art svg')[index]
  const { x, y, r } = SPOTS[tiles[index].slug]
  const matrix = svg.getScreenCTM()
  if (!matrix) return null
  const box = grid.value.getBoundingClientRect()
  return { x: x * matrix.a + matrix.e - box.left, y: y * matrix.d + matrix.f - box.top, scale: (r * 2 * matrix.a) / BASE }
}

// Puts the marker `hop.k` of the way from where it took off to the active tile.
function place() {
  const to = spot(active.value)
  if (!to) return
  const k = hop.k
  const start = from ?? to
  const lift = Math.sin(Math.PI * Math.min(k, 1)) * Math.min(120, Math.hypot(to.x - start.x, to.y - start.y) * 0.25)
  at.x = start.x + (to.x - start.x) * k
  at.y = start.y + (to.y - start.y) * k - lift
  at.scale = start.scale + (to.scale - start.scale) * k
  marker.value.style.transform = `translate(${at.x - BASE / 2}px, ${at.y - BASE / 2}px) scale(${at.scale})`
}

function settle() {
  tween?.kill()
  tween = null
  from = null
  hop.k = 1
  flying.value = false
  place()
}

// One marker, retargeted from wherever it is: it cannot be left behind or doubled.
function visit(index) {
  if (index === active.value) return
  from = { ...at }
  active.value = index
  if (reduced || !landed.value) return settle()
  tween?.kill()
  hop.k = 0
  flying.value = true
  place()
  tween = gsap.to(hop, { k: 1, duration: duration.move * 0.7, ease: ease.move, onUpdate: place, onComplete: settle })
}

function play(index) {
  const loop = loops[index]
  if (loop && !loop.isActive()) loop.restart()
}

function look(index) {
  visit(index)
  play(index)
}

// The loops. Each ends exactly on the drawing as drawn.
const build = {
  'football-bot'(svg) {
    const path = svg.querySelector('path[stroke-dasharray]')
    const ball = svg.querySelector('[data-dot]')
    // The badge and its mark pop as one.
    let alert = svg.querySelector('.alert')
    if (!alert) {
      const parts = [...svg.querySelectorAll('[cx="374.0"], [x1="374.0"]')]
      alert = document.createElementNS(svg.namespaceURI, 'g')
      alert.classList.add('alert')
      svg.append(alert)
      alert.append(...parts)
    }
    gsap.set(alert, { svgOrigin: '374 46' })
    const length = path.getTotalLength()
    const end = path.getPointAtLength(length)
    const run = { k: 1 }
    const move = () => {
      const p = path.getPointAtLength(length * run.k)
      gsap.set(ball, { x: p.x - end.x, y: p.y - end.y })
    }
    return gsap
      .timeline({ paused: true })
      .fromTo(run, { k: 0 }, { k: 1, duration: 1, ease: 'power1.inOut', onUpdate: move, immediateRender: false })
      .fromTo(alert, { scale: 0 }, { scale: 1, duration: 0.45, ease: 'back.out(3)', immediateRender: false }, 0.9)
      .set(alert, { scale: 0 }, 0)
  },
  'url-shortener'(svg) {
    const wave = svg.querySelector('path')
    const circle = [...svg.querySelectorAll('[data-dot], path:nth-of-type(2)')]
    const out = svg.querySelector('line')
    const end = svg.querySelector('circle[cx="402.0"]')
    const pull = { x: 0 }
    // The wave goes into the circle: whatever has passed its left edge is cut off.
    const move = () => {
      wave.style.transform = pull.x ? `translateX(${pull.x}px)` : ''
      wave.style.clipPath = pull.x ? `inset(-12px ${pull.x - 3}px -12px -12px)` : ''
    }
    return gsap
      .timeline({ paused: true })
      .set(out, { scaleX: 0, svgOrigin: '324 132' }, 0)
      .set(end, { x: -78, opacity: 0 }, 0)
      .fromTo(pull, { x: 0 }, { x: 226, duration: 0.9, ease: 'power2.in', onUpdate: move, immediateRender: false }, 0)
      .to(circle, { scale: 1.12, duration: 0.18, ease: ease.quick, svgOrigin: '286 132', yoyo: true, repeat: 1 }, 0.75)
      .set(end, { opacity: 1 }, 1)
      .to(out, { scaleX: 1, duration: 0.35, ease: ease.quick }, 1)
      .to(end, { x: 0, duration: 0.35, ease: ease.quick }, 1)
      .set(wave, { opacity: 0 }, 1.5)
      .set(pull, { x: 0, onComplete: move }, 1.5)
      .to(wave, { opacity: 1, duration: 0.3 }, 1.55)
  },
  'rizo-tools'(svg) {
    const keys = [...svg.querySelectorAll('rect[width="15"]')]
    const first = svg.querySelector('[data-dot]')
    const centre = (key) => [Number(key.getAttribute('x')), Number(key.getAttribute('y'))]
    const [ox, oy] = centre(first)
    const loop = gsap.timeline({ paused: true })
    for (const key of keys) {
      const [x, y] = centre(key)
      loop.to(key, { scale: 0.45, duration: 0.16, ease: ease.quick, transformOrigin: '50% 50%', yoyo: true, repeat: 1 }, Math.hypot(x - ox, y - oy) / 260)
    }
    return loop
  },
  tricup(svg) {
    const cup = [...svg.querySelectorAll('path')]
    const loop = gsap.timeline({ paused: true })
    for (const route of WINNERS) {
      const winner = svg.querySelector(`circle[cx="${route[0][0]}.0"][cy="${route[0][1]}.0"]`).cloneNode()
      winner.classList.add('winner')
      winner.setAttribute('opacity', '0')
      svg.append(winner)
      const [x0, y0] = route[0]
      loop.set(winner, { x: 0, y: 0, attr: { opacity: 1 } }, 0)
      route.slice(1).forEach(([x, y], i) => loop.to(winner, { x: x - x0, y: y - y0, duration: 0.2, ease: 'none' }, i * 0.2))
      loop.set(winner, { attr: { opacity: 0 } }, 1.2)
    }
    return loop.to(cup, { scale: 1.18, duration: 0.2, ease: ease.quick, svgOrigin: '220 135', yoyo: true, repeat: 1 }, 1.2)
  },
}

// The marker moves between tiles, so arriving and leaving go by the grid, which stays put.
const gridEdge = (side) => grid.value.getBoundingClientRect()[side] + window.scrollY

useDotStation({
  id: 'more',
  el: marker,
  order: 8,
  arrive: () => gridEdge('top') + (spot(0)?.y ?? 0) - window.innerHeight * 0.6,
  leave: () => gridEdge('top') + (spot(tiles.length - 1)?.y ?? 0) - window.innerHeight * 0.2,
  onArrive: () => (landed.value = true),
  onLeave: () => {
    landed.value = false
    settle()
  },
})

onMounted(() => {
  resizes = new ResizeObserver(() => place())
  resizes.observe(grid.value)
})

useMotion((conditions) => {
  reduced = conditions.reduced
  if (reduced) {
    landed.value = true
    return
  }
  landed.value = false
  const svgs = [...grid.value.querySelectorAll('.tile__art svg')]
  loops = tiles.map((p, i) => build[p.slug](svgs[i]))

  // No pointer to hover with: each tile takes the dot and plays once as it comes into view.
  if (window.matchMedia('(hover: none)').matches) {
    const played = new Set()
    ;[...grid.value.querySelectorAll('li')].forEach((li, i) => {
      ScrollTrigger.create({
        trigger: li,
        start: 'top 55%',
        end: 'bottom 55%',
        onToggle: ({ isActive }) => {
          if (!isActive) return
          visit(i)
          if (!played.has(i)) play(i)
          played.add(i)
        },
      })
    })
  }

  return () => {
    settle()
    loops = []
    for (const svg of svgs) {
      svg.querySelectorAll('.winner').forEach((winner) => winner.remove())
      const path = svg.querySelector('path')
      if (path) path.style.transform = path.style.clipPath = ''
    }
    landed.value = true
  }
})

watch(landed, () => nextTick(place))

onBeforeUnmount(() => {
  tween?.kill()
  resizes.disconnect()
})
</script>

<template>
  <section class="more">
    <Reveal>{{ ui.headings.more }}</Reveal>
    <div ref="grid" class="more__grid">
      <ul>
        <li
          v-for="(project, i) in tiles"
          :key="project.slug"
          class="tile"
          :class="{ 'is-orange': orange === i }"
          @pointerenter="$event.pointerType === 'mouse' && look(i)"
          @focusin="look(i)"
        >
          <Drawing class="tile__art" :class="`on-${project.field}`" :name="project.slug" />
          <!-- The link is the name; its ::after stretches over the whole tile. -->
          <h3><a :href="project.url">{{ project.name }}</a></h3>
          <p class="tile__stack">{{ project.stack.join(', ') }}</p>
          <p class="tile__text">{{ project.text }}</p>
        </li>
      </ul>
      <div ref="marker" class="more__marker" :class="{ 'is-flying': flying }" data-station="more" aria-hidden="true"></div>
    </div>
  </section>
</template>

<style scoped>
.more {
  padding: var(--gap-section) var(--margin) 0;
}

.more__grid {
  position: relative;
  margin-top: 48px;
}

ul {
  display: grid;
  gap: clamp(48px, 6vw, 96px) 24px;
  padding: 0;
  list-style: none;
}

@media (min-width: 834px), (min-width: 600px) and (orientation: landscape) {
  ul {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

.more__marker {
  position: absolute;
  top: 0;
  left: 0;
  width: 100px;
  height: 100px;
  border-radius: 50%;
  background: var(--accent);
  opacity: 0;
  pointer-events: none;
}

.more__marker.is-flying {
  opacity: 1;
}

li {
  position: relative;
}

a {
  font-weight: inherit;
  text-decoration: none;
}

a::after {
  content: '';
  position: absolute;
  inset: 0;
}

a:focus-visible {
  outline: none;
}

a:focus-visible::after {
  outline: 2px solid var(--ink);
  outline-offset: 8px;
}

.tile__art {
  overflow: hidden;
  border-radius: var(--radius-tile);
  background: var(--field);
}

.tile__art :deep(svg) {
  width: 100%;
  height: auto;
}

/* The tiles without the dot keep their drawing, in grey or ink. */
.tile:not(.is-orange) :deep([data-dot]) {
  fill: var(--ink);
}

.tile:not(.is-orange) :deep(.drawing--url-shortener [data-dot]) {
  fill: var(--mute);
}

/* Tricup's field is its orange thing: it floods out from the cup. */
.tile__art :deep([data-field]) {
  clip-path: circle(75% at 50% 45%);
  transition: clip-path 0.8s cubic-bezier(0.16, 1, 0.3, 1);
}

.tile:not(.is-orange) :deep([data-field]) {
  clip-path: circle(0% at 50% 45%);
  transition-duration: 0.25s;
}

.tile:not(.is-orange) :deep(.drawing--tricup path) {
  stroke: var(--ink);
}

.tile:not(.is-orange) :deep(.drawing--tricup path[stroke-width='0']) {
  fill: var(--ink);
}

.tile__art :deep(.drawing--tricup path) {
  transition: fill 0s 0.15s, stroke 0s 0.15s;
}

h3 {
  margin-top: 20px;
  font-size: clamp(1.5rem, 2.4vw, 2.5rem);
}

li:hover h3 a {
  text-decoration: underline;
  text-decoration-thickness: 2px;
  text-underline-offset: 0.15em;
}

.tile__stack {
  margin-top: 8px;
  color: var(--mute);
}

.tile__text {
  max-width: 34em;
  margin-top: 4px;
}
</style>
