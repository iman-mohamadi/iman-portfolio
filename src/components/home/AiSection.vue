<script setup>
// Storyboard row 10, first half: the dot lands as the title's last full stop, and a 3D world
// opens out of it: the three sentences, acted out (three/world.js).
import { ref } from 'vue'
import FullStop from '../ui/FullStop.vue'
import { ai } from '../../content/site.js'
import { useDotStation } from '../../dot/useDotStation.js'
import { useMotion } from '../../motion/useMotion.js'
import { whenNear } from '../../motion/useNear.js'

const stop = ref(null)
const root = ref(null)
// Inside v-for a template ref would be an array, so the component is set directly.
const setStop = (component) => (stop.value = component)
// Where on the page the world is, while it is on.
const track = () => {
  if (!root.value.classList.contains('is-cinema')) return null
  const { top, height } = root.value.getBoundingClientRect()
  return { top: top + window.scrollY, height }
}
useDotStation({
  id: 'ai',
  el: () => stop.value.element(),
  order: 10,
  // The dot waits as the full stop while the world is open.
  arrive: () => track() && track().top - window.innerHeight * 0.4,
  leave: () => track() && track().top + track().height - window.innerHeight * 0.75,
})

// One sentence per line.
const sentences = ai.title.split(/(?<=\.)\s+/).map((s) => s.replace(/\.$/, ''))

useMotion(({ reduced }) => {
  if (reduced) return
  const section = root.value
  // The room is made at once, so nothing below moves when the world arrives.
  section.classList.add('is-cinema')
  const stopNear = whenNear(section, () => import('../../three/world.js'), () => section.classList.remove('is-cinema'))
  return () => {
    stopNear()
    section.classList.remove('is-cinema')
  }
})
</script>

<template>
  <section ref="root" class="ai">
    <div class="ai__stage">
    <h2>
      <span v-for="(sentence, i) in sentences" :key="sentence" class="sentence">{{ sentence }}<FullStop v-if="i === sentences.length - 1" :ref="setStop" station="ai" /><template v-else>.</template>{{ ' ' }}</span>
    </h2>
    <ul>
      <li v-for="point in ai.points" :key="point">{{ point }}</li>
    </ul>
    </div>
  </section>
</template>

<style scoped>
.ai {
  padding: var(--gap-section) var(--margin) 0;
}

h2 {
  font-size: var(--size-heading);
}

.sentence {
  display: block;
}

ul {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 320px), 1fr));
  gap: 24px;
  margin-top: clamp(48px, 8vh, 96px);
  padding: 0;
  list-style: none;
}

li {
  padding-top: 16px;
  border-top: 1px solid var(--ink);
  font-size: clamp(1.375rem, 2.4vw, 2.5rem);
  letter-spacing: -0.02em;
  line-height: 1.25;
  text-wrap: pretty;
}

/* The world is the whole section: the same words are spoken inside it, so the page's own are
   not drawn. They stay for screen readers, and show when motion or 3D is off. */
.ai.is-cinema {
  height: 260svh;
  margin-block: var(--gap-section) -25svh; /* the skills start coming while the world is closing */
  padding: 0;
}

.is-cinema .ai__stage {
  position: sticky;
  top: var(--header);
  height: calc(100svh - var(--header));
  z-index: 1; /* over the skills that start underneath while the world closes */
  pointer-events: none;
}

.is-cinema .sentence {
  color: transparent;
  user-select: none;
}

.is-cinema ul {
  opacity: 0;
  pointer-events: none;
}

.is-cinema .sentence:last-child {
  position: static;
}

/* The full stop stands alone, where the world opens from. */
.is-cinema :deep(.stop) {
  position: absolute;
  top: 32%;
  left: 50%;
}

.ai__stage :deep(.world) {
  position: absolute;
  inset: 0;
  overflow: hidden;
  background: var(--ink);
  visibility: hidden;
}

.ai__stage :deep(canvas) {
  display: block;
}

/* Solid behind the words, so they read over anything that flies past. */
.ai__stage :deep(.world__caption) {
  position: absolute;
  bottom: var(--margin);
  left: var(--margin);
  max-width: min(36rem, calc(100% - 2 * var(--margin)));
  color: var(--paper);
}

.ai__stage :deep(.world__caption p) {
  width: fit-content;
  background: var(--ink);
  padding: 4px 12px 4px 0;
  font-size: clamp(1.125rem, 1.6vw, 1.625rem);
  line-height: 1.3;
}

.ai__stage :deep(.world__caption p:first-child) {
  font-size: clamp(2.5rem, 7vw, 6.5rem);
  font-weight: var(--weight-display);
  letter-spacing: var(--tracking-heading);
  line-height: var(--leading-heading);
  white-space: nowrap;
}
</style>
