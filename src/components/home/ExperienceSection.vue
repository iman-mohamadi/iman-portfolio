<script setup>
import Reveal from '../ui/Reveal.vue'
import { jobs, profile, ui } from '../../content/site.js'

const timeline = [...jobs].reverse()
</script>

<template>
  <section id="about" class="experience">
    <Reveal>{{ ui.headings.experience }}</Reveal>
    <p class="summary">{{ profile.summary }}</p>
    <ol>
      <li v-for="job in timeline" :key="job.company">
        <p class="years">{{ job.years }}</p>
        <h3>{{ job.role }}</h3>
        <p class="company">{{ job.company }}</p>
        <p class="text">{{ job.text }}</p>
      </li>
    </ol>
  </section>
</template>

<style scoped>
.experience {
  padding: var(--gap-section) var(--margin) 0;
}

.summary {
  max-width: 30em;
  margin-top: 32px;
  font-size: clamp(1.25rem, 2.1vw, 2.25rem);
  letter-spacing: -0.02em;
  line-height: 1.3;
}

/* The line from 2017 to now, with the dot resting at "now". */
ol {
  position: relative;
  display: grid;
  gap: 40px 24px;
  margin-top: clamp(64px, 10vh, 120px);
  padding: 0 0 0 32px;
  list-style: none;
}

ol::before {
  content: '';
  position: absolute;
  inset: 0 auto 0 6px;
  width: 2px;
  background: var(--ink);
}

ol::after {
  content: '';
  position: absolute;
  bottom: -7px;
  left: 0;
  width: 14px;
  height: 14px;
  border-radius: 50%;
  background: var(--accent);
}

.years {
  color: var(--mute);
}

h3 {
  margin-top: 8px;
  font-size: clamp(1.5rem, 2.4vw, 2.5rem);
}

.company {
  margin-top: 4px;
  font-weight: 500;
}

.text {
  max-width: 24em;
  margin-top: 12px;
}

@media (min-width: 834px) {
  ol {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    padding: 40px 0 0;
  }

  ol::before {
    inset: 6px 0 auto;
    width: auto;
    height: 2px;
  }

  ol::after {
    top: 0;
    right: 0;
    bottom: auto;
    left: auto;
  }
}
</style>
