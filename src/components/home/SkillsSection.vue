<script setup>
import Reveal from '../ui/Reveal.vue'
import { skills, ui } from '../../content/site.js'
</script>

<template>
  <section class="skills">
    <Reveal>{{ ui.headings.skills }}</Reveal>
    <div v-for="set in skills" :key="set.group" class="row">
      <h3>{{ set.group }}</h3>
      <ul>
        <li v-for="item in set.items" :key="item">{{ item }}</li>
      </ul>
    </div>
  </section>
</template>

<style scoped>
.skills {
  padding: var(--gap-section) var(--margin);
}

h2 {
  margin-bottom: 48px;
}

.row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 3fr);
  gap: 12px 24px;
  padding-block: 24px;
  border-top: 1px solid #d6d6d6;
}

h3 {
  font-size: var(--size-body);
  letter-spacing: 0;
  line-height: var(--leading-text);
}

ul {
  display: flex;
  flex-wrap: wrap;
  column-gap: 0.3em;
  padding: 0;
  list-style: none;
  font-size: clamp(1.375rem, 2.6vw, 3rem);
  font-weight: 500;
  letter-spacing: -0.03em;
  line-height: 1.25;
}

li:not(:last-child)::after {
  content: ',';
}

@media (max-width: 833px) {
  .row {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
