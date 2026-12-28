<script setup>
// Storyboard row 5: the dot floods the screen, the library's parts assemble on it, and the
// orange draws back into the knob of a switch.
import { onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { projects, ui } from '../../content/site.js'
import { useLive } from '../ui/useLive.js'
import { useDotStation } from '../../dot/useDotStation.js'
import { duration, ease, gsap, ScrollTrigger, visit } from '../../motion/index.js'
import { useMotion } from '../../motion/useMotion.js'
import { floodAt, partAt, SEED, SHRINK, GROW } from '../../scenes/raya.js'

const project = projects.find((p) => p.slug === 'raya-ui')
const text = ui.raya

const root = ref(null)
const board = ref(null)
const knob = ref(null)
const flood = ref(null)
const anchor = ref(null)

const dark = ref(false)
const checked = ref(true)
const level = ref(50)
const typed = ref('')
const tab = ref(0)
const choice = ref(1)
const copied = ref(false)
const moving = reactive({ on: false }) // motion is on: the anchor, not the knob, is orange
const live = useLive()
const flip = { at: 0 } // the knob's way across the switch, 0 to 1

const props = defineProps({ settled: Boolean })

let scene, resizes
let pin = null
let progress = 1
let first = null
let whole = false // stacked: the parts never leave, the orange only passes behind them

// Everything the scroll decides, from the progress alone.
function render() {
  if (!moving.on) return
  const parts = root.value.querySelectorAll('.part')
  parts.forEach((part, i) => part.style.setProperty('--in', whole ? 1 : partAt(progress, i, parts.length)))
  const area = scene.getBoundingClientRect()
  const stage = board.value.getBoundingClientRect()
  const spot = knob.value.getBoundingClientRect()
  const seed = { x: stage.left - area.left + stage.width / 2, y: stage.top - area.top + stage.height / 2 }
  const target = { x: spot.left - area.left + spot.width / 2, y: spot.top - area.top + spot.height / 2, size: spot.width }
  const { dot, flood: wave } = floodAt(progress, seed, target, area)

  anchor.value.style.opacity = dot ? 1 : 0
  if (dot) anchor.value.style.transform = `translate(${dot.x - SEED / 2}px, ${dot.y - SEED / 2}px) scale(${dot.size / SEED})`
  flood.value.style.visibility = wave ? 'visible' : 'hidden'
  if (wave) flood.value.style.clipPath = `circle(${wave.radius}px at ${wave.x}px ${wave.y}px)`
  // The header turns orange as soon as the flood reaches it, not only once it covers everything.
  const under = Math.max(0, 60 - area.top)
  scene.classList.toggle('is-covered', Boolean(wave) && Math.hypot(area.width / 2 - wave.x, under - wave.y) <= wave.radius)
  invert()
}

// White text would be lost on the orange, so the switch only inverts an uncovered page.
function invert() {
  const covered = moving.on && progress > GROW[0] && progress < SHRINK[1]
  scene.classList.toggle('is-inverted', dark.value && !covered)
}

watch(dark, (on) => {
  invert()
  gsap.to(flip, {
    at: on ? 1 : 0,
    duration: moving.on ? duration.quick : 0,
    ease: ease.quick,
    overwrite: true,
    onUpdate: () => {
      knob.value.style.setProperty('--at', flip.at)
      render()
    },
  })
})

async function copy() {
  try {
    await navigator.clipboard.writeText(project.install)
    copied.value = true
    setTimeout(() => (copied.value = false), 2000)
  } catch {
    // No clipboard access: select the command so it can be copied by hand.
    window.getSelection().selectAllChildren(root.value.querySelector('code'))
  }
}

function tabKey(event) {
  const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key]
  if (!step) return
  event.preventDefault()
  tab.value = (tab.value + step + text.tabNames.length) % text.tabNames.length
  event.currentTarget.children[tab.value].focus()
}

useDotStation({
  id: 'raya',
  // Settled, nothing floods the page: the dot simply rests as the knob.
  el: () => (props.settled ? knob.value : anchor.value),
  order: 5,
  arrive: () => pin && pin.start,
  leave: () => pin && pin.end,
})

onMounted(() => {
  scene = root.value.closest('[data-scene]')
  resizes = new ResizeObserver(render)
  resizes.observe(scene)
})

useMotion(({ reduced, pinned }) => {
  if (reduced || props.settled) return
  scene = root.value.closest('[data-scene]')
  moving.on = true
  progress = 0
  whole = !pinned
  const set = (p) => {
    progress = p
    render()
  }

  // Side by side: pinned, and the scroll drives everything. Stacked: it plays once.
  if (pinned) {
    pin = ScrollTrigger.create({
      trigger: scene,
      pin: true,
      start: () => (scene.offsetHeight > window.innerHeight ? 'bottom bottom' : 'top top'),
      end: '+=140%',
      invalidateOnRefresh: true,
      onUpdate: (self) => set(self.progress),
      onRefresh: (self) => set(self.progress),
    })
  } else {
    const time = { p: 0 }
    const play = gsap.to(time, {
      p: 1,
      duration: duration.scene * 1.5,
      ease: ease.scrub,
      onUpdate: () => set(time.p),
      scrollTrigger: { trigger: board.value, start: 'top 55%', once: true },
    })
    if (visit.returning) play.progress(1)
  }
  first = gsap.delayedCall(0, render) // the first placing waits for the layout

  return () => {
    pin = null
    progress = 1
    moving.on = false
    flood.value.style.visibility = 'hidden'
    scene.classList.remove('is-covered')
    anchor.value.style.opacity = 0
    for (const part of root.value.querySelectorAll('.part')) part.style.removeProperty('--in')
    invert()
  }
})

onBeforeUnmount(() => {
  first?.kill()
  gsap.killTweensOf(flip)
  resizes.disconnect()
})
</script>

<template>
  <div ref="root" class="raya" :class="{ 'is-moving': moving.on }">
    <div ref="flood" class="raya__flood" aria-hidden="true"></div>
    <div ref="anchor" class="raya__anchor" data-station="raya" aria-hidden="true"></div>

    <!-- Laid out as in the drawing, in its units: 336 across. -->
    <div ref="board" class="board">
      <div class="part button">
        <button type="button" :disabled="!live" :aria-label="text.copy" @click="copy">
          <svg viewBox="52 46 150 52" aria-hidden="true"><path d="M92 72h56M158 64l9 8-9 8" /></svg>
        </button>
      </div>
      <div class="part switch">
        <button type="button" :disabled="!live" role="switch" :aria-checked="dark" :aria-label="text.dark" @click="dark = !dark">
          <span ref="knob" class="knob"></span>
        </button>
      </div>
      <div class="part checkbox">
        <input v-model="checked" type="checkbox" :aria-label="text.check" />
      </div>
      <div class="part slider">
        <input v-model="level" type="range" min="0" max="100" :aria-label="text.slider" :style="{ '--level': `${level}%` }" />
      </div>
      <div class="part field">
        <input v-model="typed" type="text" :aria-label="text.input" :placeholder="text.hint" autocomplete="off" />
      </div>
      <div class="part tabs" role="tablist" :aria-label="text.tabs" @keydown="tabKey">
        <button
          v-for="(name, i) in text.tabNames"
          :id="`raya-tab-${i}`"
          :key="name"
          type="button"
          :disabled="!live"
          role="tab"
          :aria-selected="tab === i"
          aria-controls="raya-panel"
          :tabindex="tab === i ? 0 : -1"
          @click="tab = i"
        >
          {{ name }}
        </button>
      </div>
      <fieldset class="part radios">
        <legend class="sr-only">{{ text.radio }}</legend>
        <input v-for="(option, i) in text.options" :key="option" v-model="choice" type="radio" name="raya-radio" :value="i" :aria-label="option" />
      </fieldset>
    </div>

    <p id="raya-panel" class="panel" role="tabpanel" :aria-labelledby="`raya-tab-${tab}`">{{ project.details[tab] }}</p>
    <p class="install">
      <code>{{ project.install }}</code>
      <span role="status">{{ copied ? text.copied : '' }}</span>
    </p>
  </div>
</template>

<style scoped>
/* Registered, so the length is worked out on the board. A slider's thumb would otherwise
   resolve the container unit against something else. */
@property --u {
  syntax: '<length>';
  inherits: true;
  initial-value: 1px;
}

.raya {
  width: 100%;
  container-type: inline-size;
}

/* The flood and the dot's landing place are positioned against the whole section. */
.raya__flood {
  position: absolute;
  inset: 0;
  z-index: -1;
  background: var(--accent);
  visibility: hidden;
}

.raya__anchor {
  position: absolute;
  top: 0;
  left: 0;
  z-index: 2;
  width: 80px;
  height: 80px;
  border-radius: 50%;
  background: var(--accent);
  opacity: 0;
  pointer-events: none;
}

.board {
  --u: calc(100cqi / 336);
  position: relative;
  height: calc(172 * var(--u));
}

.part {
  position: absolute;
  margin: 0;
  padding: 0;
  border: 0;
  opacity: var(--in, 1);
  transform: translateY(calc((1 - var(--in, 1)) * 40px));
}

/* Reached by keyboard before it has arrived. */
.part:focus-within {
  --in: 1 !important;
}

.button { left: 0; top: 0; width: calc(150 * var(--u)); height: calc(52 * var(--u)); }
.switch { left: calc(170 * var(--u)); top: 0; width: calc(92 * var(--u)); height: calc(52 * var(--u)); }
.checkbox { left: calc(282 * var(--u)); top: 0; width: calc(54 * var(--u)); height: calc(52 * var(--u)); }
.slider { left: 0; top: calc(70 * var(--u)); width: calc(54 * var(--u)); height: calc(102 * var(--u)); }
.field { left: calc(72 * var(--u)); top: calc(70 * var(--u)); width: calc(190 * var(--u)); height: calc(42 * var(--u)); }
.tabs { left: calc(72 * var(--u)); top: calc(130 * var(--u)); width: calc(190 * var(--u)); height: calc(42 * var(--u)); }
.radios { left: calc(282 * var(--u)); top: calc(70 * var(--u)); width: calc(54 * var(--u)); height: calc(102 * var(--u)); }

button,
input {
  width: 100%;
  height: 100%;
  margin: 0;
  padding: 0;
  font: inherit;
  color: inherit;
  cursor: pointer;
}

/* Every part has an edge in the text colour, so it reads on white, orange and ink. */
.button button {
  border: 2px solid currentColor;
  border-radius: 999px;
  background: var(--ink);
}

.button svg {
  width: 100%;
  height: 100%;
  fill: none;
  stroke: var(--paper);
  stroke-width: 4;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.button button:active svg {
  transform: translateX(6px);
}

.switch button {
  position: relative;
  border: 2px solid currentColor;
  border-radius: 999px;
  background: var(--paper);
}

/* 36 across, starting 8 in and travelling 40. */
.knob {
  position: absolute;
  top: calc(50% - 18 * var(--u));
  left: calc(8 * var(--u) - 2px);
  width: calc(36 * var(--u));
  height: calc(36 * var(--u));
  border-radius: 50%;
  background: var(--accent);
  transform: translateX(calc(var(--at, 0) * 40 * var(--u)));
}

.is-moving .knob {
  background: var(--ink);
}

input[type='checkbox'],
input[type='radio'] {
  appearance: none;
}

input[type='checkbox'] {
  border: 2px solid currentColor;
  border-radius: calc(14 * var(--u));
  background: transparent;
}

input[type='checkbox']:checked {
  background: center / 70% no-repeat
    url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='345 58 36 32'%3E%3Cpath d='M349 72l9 9 16-18' fill='none' stroke='%23161616' stroke-width='4' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E");
}

:global(.is-inverted .raya input[type='checkbox']:checked) {
  background-color: var(--paper);
}

.slider input {
  appearance: none;
  writing-mode: vertical-lr;
  direction: rtl;
  border: 2px solid currentColor;
  border-radius: calc(14 * var(--u));
  background: var(--paper);
  touch-action: none;
}

.slider input::-webkit-slider-runnable-track {
  width: calc(6 * var(--u));
  height: calc(100% - 28 * var(--u));
  margin: auto;
  border-radius: 99px;
  background: linear-gradient(to top, var(--ink) var(--level), #e2e2e2 var(--level));
}

.slider input::-webkit-slider-thumb {
  appearance: none;
  width: calc(20 * var(--u));
  height: calc(20 * var(--u));
  margin-inline: calc(-7 * var(--u));
  border-radius: 50%;
  background: var(--ink);
}

.slider input::-moz-range-track {
  width: calc(6 * var(--u));
  background: #e2e2e2;
}

.slider input::-moz-range-progress {
  background: var(--ink);
}

.slider input::-moz-range-thumb {
  width: calc(20 * var(--u));
  height: calc(20 * var(--u));
  border: 0;
  background: var(--ink);
}

.field input {
  padding-inline: calc(18 * var(--u));
  border: 2px solid currentColor;
  border-radius: calc(12 * var(--u));
  background: transparent;
  cursor: text;
}

.field input::placeholder {
  color: currentColor;
}

.tabs {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 4px;
  padding: calc(5 * var(--u));
  border: 2px solid currentColor;
  border-radius: calc(12 * var(--u));
  background: var(--ink);
}

.tabs button {
  border: 0;
  border-radius: calc(8 * var(--u));
  background: transparent;
  color: var(--paper);
  font-weight: var(--weight-link);
}

.tabs button[aria-selected='true'] {
  background: var(--paper);
  color: var(--ink);
}

.radios {
  display: grid;
  grid-template-rows: repeat(3, 1fr);
  border: 2px solid currentColor;
  border-radius: calc(14 * var(--u));
  background: var(--ink);
}

.radios input {
  --dot: #6d6d6d;
  background: radial-gradient(circle, var(--dot) calc(9 * var(--u)), transparent calc(9 * var(--u) + 1px));
}

.radios input:checked {
  --dot: var(--paper);
}

.radios input:focus-visible,
.tabs button:focus-visible {
  outline-color: var(--paper);
}

.panel {
  min-height: 4.2em;
  margin-top: 24px;
  max-width: 34em;
}

.install {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 8px 16px;
  margin-top: 8px;
}

code {
  padding: 8px 14px;
  border: 1px solid currentColor;
  border-radius: 8px;
  font-family: ui-monospace, 'Cascadia Code', Consolas, monospace;
  font-size: 0.95rem;
  overflow-wrap: anywhere;
  user-select: all;
}

/* Phones: the same parts, rearranged so that every one is big enough for a thumb. */
@media (max-width: 833.98px) {
  .board {
    display: grid;
    grid-template-columns: repeat(5, minmax(0, 1fr)) 52px; /* 48 inside the borders */
    grid-template-rows: 56px 76px 76px;
    grid-template-areas:
      'button button button switch switch check'
      'slider field field field field radios'
      'slider tabs tabs tabs tabs radios';
    gap: 10px;
    height: auto;
  }

  .part {
    position: static;
    width: auto;
    height: auto;
    min-width: 0;
  }

  .button { grid-area: button; }
  .switch { grid-area: switch; justify-self: center; --u: 1.0769px; width: calc(92 * var(--u)); }
  .checkbox { grid-area: check; }
  .slider { grid-area: slider; }
  .field { grid-area: field; }
  .tabs { grid-area: tabs; }
  .radios { grid-area: radios; }
}

/* A phone held sideways: tighter, so the controls and the command share one screen. */
@media (orientation: landscape) and (max-height: 599px) and (min-width: 600px) {
  .board {
    grid-template-rows: 44px 52px 52px;
    gap: 8px;
  }

  .panel {
    min-height: 0;
    margin-top: 8px;
  }

  .install {
    margin-top: 4px;
  }

  .panel,
  code {
    font-size: 0.875rem;
  }

  code {
    padding-block: 4px;
  }
}

@media (min-width: 834px) and (min-height: 600px) and (orientation: landscape) {
  .raya {
    max-width: max(420px, calc((100svh - 24rem) * 336 / 172));
  }
}
</style>
