<script setup>
// Storyboard row 10, first half: the dot lands as the title's last full stop. No effects.
import { ref } from 'vue'
import FullStop from '../ui/FullStop.vue'
import { ai } from '../../content/site.js'
import { useDotStation } from '../../dot/useDotStation.js'

const stop = ref(null)
// Inside v-for a template ref would be an array, so the component is set directly.
const setStop = (component) => (stop.value = component)
useDotStation({ id: 'ai', el: () => stop.value.element(), order: 10 })

// One sentence per line.
const sentences = ai.title.split(/(?<=\.)\s+/).map((s) => s.replace(/\.$/, ''))
</script>

<template>
  <section class="ai">
    <h2>
      <span v-for="(sentence, i) in sentences" :key="sentence" class="sentence">{{ sentence }}<FullStop v-if="i === sentences.length - 1" :ref="setStop" station="ai" /><template v-else>.</template>{{ ' ' }}</span>
    </h2>
    <ul>
      <li v-for="point in ai.points" :key="point">{{ point }}</li>
    </ul>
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
</style>
