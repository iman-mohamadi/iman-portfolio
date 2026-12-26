<script setup>
import Reveal from '../ui/Reveal.vue'
import Drawing from '../ui/Drawing.vue'
import { projects, ui } from '../../content/site.js'

const tiles = projects.filter((p) => !p.chapter)
</script>

<template>
  <section class="more">
    <Reveal>{{ ui.headings.more }}</Reveal>
    <ul>
      <li v-for="project in tiles" :key="project.slug">
        <Drawing class="tile__art" :class="`on-${project.field}`" :name="project.slug" />
        <!-- The link is the name; its ::after stretches over the whole tile. -->
        <h3><a :href="project.url">{{ project.name }}</a></h3>
        <p class="tile__stack">{{ project.stack.join(', ') }}</p>
        <p class="tile__text">{{ project.text }}</p>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.more {
  padding: var(--gap-section) var(--margin) 0;
}

ul {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 600px), 1fr));
  gap: clamp(48px, 6vw, 96px) 24px;
  margin-top: 48px;
  padding: 0;
  list-style: none;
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
}

.tile__art :deep(svg) {
  width: 100%;
  height: auto;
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
