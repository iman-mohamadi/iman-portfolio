<script setup>
import { ref } from 'vue'
import { useMotion } from '../motion/useMotion.js'
import { BASE, startEngine } from './engine.js'

const dot = ref(null)
const zone = ref(null)

useMotion(({ reduced }) => {
  if (reduced) return // every station just shows its own element
  let stop
  let cancelled = false

  const debugging = new URLSearchParams(window.location.search).get('debug') === 'dot'
  const debug = debugging ? import('./debug.js').then((m) => m.createDebug()) : Promise.resolve()
  debug.then((view) => {
    if (cancelled) view?.destroy()
    else stop = startEngine(dot.value, { zone: zone.value, debug: view })
  })

  return () => {
    cancelled = true
    stop?.()
  }
})
</script>

<template>
  <div ref="dot" class="dot" aria-hidden="true" :style="{ width: `${BASE}px`, height: `${BASE}px` }"></div>
  <!-- The part you can grab: invisible, never smaller than a thumb, and over the dot. -->
  <div ref="zone" class="grab" aria-hidden="true"></div>
</template>

<style scoped>
.dot {
  position: fixed;
  top: 0;
  left: 0;
  z-index: 10;
  border-radius: 50%;
  background: var(--accent);
  visibility: hidden;
  pointer-events: none;
  /* Behind the words without being under the page: see engine.js. */
  mix-blend-mode: darken;
}

.dot.is-over-ink {
  mix-blend-mode: lighten;
}

.dot.is-ink {
  background: var(--ink);
}

.grab {
  position: fixed;
  top: 0;
  left: 0;
  z-index: 11;
  border-radius: 50%;
  visibility: hidden;
  touch-action: pan-y; /* a swipe that starts on the dot still scrolls */
  cursor: grab;
}

.grab[data-held] {
  cursor: grabbing;
}
</style>
