<script setup>
import Reveal from '../components/ui/Reveal.vue'
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useHead } from '@unhead/vue'
import Drawing from '../components/ui/Drawing.vue'
import { crops } from '../components/ui/crops.js'
import { linkLabel } from '../components/ui/linkLabel.js'
import { profile, projects, ui } from '../content/site.js'

const chapters = projects.filter((p) => p.chapter)
const route = useRoute()
const index = computed(() => chapters.findIndex((p) => p.slug === route.params.slug))
const project = computed(() => chapters[index.value])
const next = computed(() => chapters[(index.value + 1) % chapters.length])

useHead({ title: () => (project.value ? `${project.value.name}, ${profile.name}` : profile.name) })
</script>

<template>
  <article v-if="project" :key="project.slug">
    <div class="head">
      <h1>{{ project.name }}</h1>
      <p class="line">{{ project.line }}</p>
      <dl>
        <div>
          <dt>{{ ui.role }}</dt>
          <dd>{{ project.role }}</dd>
        </div>
        <div>
          <dt>{{ ui.context }}</dt>
          <dd>{{ project.context }}</dd>
        </div>
        <div>
          <dt>{{ ui.stack }}</dt>
          <dd>{{ project.stack.join(', ') }}</dd>
        </div>
        <div>
          <dt>{{ ui.link }}</dt>
          <dd><a :href="project.url">{{ linkLabel(project.url) }}</a></dd>
        </div>
      </dl>
    </div>

    <div class="stage" :class="[`stage--${project.slug}`, `on-${project.field}`]">
      <Drawing :name="project.slug" :crop="crops[project.slug]" />
    </div>

    <section class="details">
      <Reveal>{{ ui.details }}</Reveal>
      <div>
        <p class="details__lead">{{ project.text }}</p>
        <ul>
          <li v-for="detail in project.details" :key="detail">{{ detail }}</li>
        </ul>
      </div>
    </section>

    <RouterLink class="next" :class="[`next--${next.slug}`, `on-${next.field}`]" :to="`/work/${next.slug}`">
      <span class="next__text">
        <span class="next__label">{{ ui.next }}</span>
        <span class="next__name">{{ next.name }}</span>
      </span>
      <Drawing class="next__art" :name="next.slug" :crop="crops[next.slug]" />
    </RouterLink>
  </article>
</template>

<style scoped>
.head {
  display: grid;
  gap: 24px;
  padding: clamp(48px, 9svh, 120px) var(--margin) 48px;
}

h1 {
  font-size: var(--size-heading);
}

.line {
  font-size: clamp(1.5rem, 3vw, 3rem);
  font-weight: 500;
  letter-spacing: -0.03em;
  line-height: 1.1;
}

dl {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 220px), 1fr));
  gap: 24px;
  margin-top: 24px;
}

dl > div {
  padding-top: 16px;
  border-top: 1px solid var(--ink);
}

dt {
  color: var(--mute);
}

.stage {
  padding: clamp(24px, 5vw, 80px) var(--margin);
  overflow: clip;
}

.stage :deep(svg) {
  width: 100%;
  height: auto;
  max-height: 76svh;
}

.stage--hotelyar {
  padding-bottom: 0;
}

.details {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 2fr);
  gap: 24px;
  padding: var(--gap-section) var(--margin);
}

h2 {
  font-size: clamp(2rem, 4vw, 4rem);
}

.details__lead {
  font-size: clamp(1.25rem, 2.1vw, 2.25rem);
  letter-spacing: -0.02em;
  line-height: 1.3;
}

ul {
  margin-top: 40px;
  padding: 0;
  list-style: none;
}

li {
  padding-block: 16px;
  border-top: 1px solid #d6d6d6;
}

.next {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  align-items: center;
  gap: 24px;
  padding: 48px var(--margin);
  overflow: clip;
  text-decoration: none;
}

.next__label {
  display: block;
  color: var(--mute);
}

.next__name {
  display: block;
  font-size: clamp(2.25rem, 5vw, 5.5rem);
  font-weight: var(--weight-display);
  letter-spacing: var(--tracking-heading);
  line-height: var(--leading-heading);
}

.next:hover .next__name {
  text-decoration: underline;
  text-decoration-thickness: 0.04em;
}

.next__art :deep(svg) {
  width: 100%;
  height: auto;
  max-height: 60svh;
}

/* The building stands on the bottom edge. */
.next--hotelyar {
  padding-bottom: 0;
}

.next--hotelyar .next__art {
  align-self: end;
}

@media (max-width: 833px) {
  .stage {
    padding-inline: 0;
  }

  .details,
  .next {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
