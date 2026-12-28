<script setup>
import Reveal from '../components/ui/Reveal.vue'
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useHead } from '@unhead/vue'
import SceneArt from '../components/home/SceneArt.vue'
import NextPreview from '../components/home/NextPreview.vue'
import { linkLabel } from '../components/ui/linkLabel.js'
import { arrive, depart, preload } from '../motion/transition.js'
import { gsap } from '../motion/index.js'
import { profile, projects, ui } from '../content/site.js'

const chapters = projects.filter((p) => p.chapter)
const route = useRoute()
const index = computed(() => chapters.findIndex((p) => p.slug === route.params.slug))
const project = computed(() => chapters[index.value])
const next = computed(() => chapters[(index.value + 1) % chapters.length])
// The raya scene is paper, so that the only orange is the dot.
const field = computed(() => (project.value.slug === 'raya-ui' ? 'paper' : project.value.field))

useHead({ title: () => (project.value ? `${project.value.name}, ${profile.name}` : profile.name) })

const page = ref(null)
let landing = null

// One tick later the router has scrolled the new page to where it belongs.
function land() {
  landing?.kill()
  landing = gsap.delayedCall(0, () => page.value && arrive(page.value))
}

onMounted(() => {
  preload()
  land()
})
watch(() => route.params.slug, () => project.value && nextTick(land))
onBeforeUnmount(() => landing?.kill())
</script>

<template>
  <article v-if="project" ref="page" :key="project.slug">
    <div class="head">
      <h1 data-arrive>{{ project.name }}</h1>
      <p class="line" data-arrive>{{ project.line }}</p>
      <dl data-arrive>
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
          <dd><a :href="project.url">{{ linkLabel(project.url) }}<span class="sr-only">: {{ project.name }}</span></a></dd>
          <dd v-if="project.drive"><a :href="project.drive.url">{{ project.drive.label }}</a></dd>
        </div>
      </dl>
    </div>

    <div data-scene class="show" :class="[`show--${project.slug}`, `on-${field}`]">
      <SceneArt class="show__art" data-flip-art :slug="project.slug" settled />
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

    <RouterLink
      class="next"
      :class="[`next--${next.slug}`, `on-${next.slug === 'raya-ui' ? 'light' : next.field}`]"
      :to="`/work/${next.slug}`"
      @click="depart($event, $event.currentTarget)"
    >
      <span class="next__text">
        <span class="next__label">{{ ui.next }}</span>
        <span class="next__name">{{ next.name }}</span>
      </span>
      <NextPreview :key="next.slug" class="next__art" data-flip-art :slug="next.slug" />
    </RouterLink>
  </article>
</template>

<style scoped>
.head {
  display: grid;
  gap: 16px;
  padding: clamp(24px, 4svh, 64px) var(--margin) 32px;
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
  margin-top: 8px;
}

dl > div {
  padding-top: 12px;
  border-top: 1px solid var(--ink);
}

dt {
  color: var(--mute);
}

/* The chapter's scene, on its own field. The floods and canvases stay inside it. */
.show {
  position: relative;
  isolation: isolate;
  padding: clamp(24px, 3vw, 48px) var(--margin);
  overflow: clip;
}

/* Small enough to be seen whole under the facts, so the scene stays on screen as it arrives. */
.show__art :deep(svg) {
  width: 100%;
  height: auto;
  max-height: max(360px, 100svh - 29rem);
}

.show--hotelyar {
  padding-bottom: 0;
}

/* Real controls, sized by width. */
.show--raya-ui .show__art {
  width: min(100%, max(560px, (100svh - 32rem) * 1.95));
  margin-inline: auto;
}

.show--raya-ui {
  --mute: var(--ink);
}

.show--raya-ui.is-inverted {
  --mute: var(--paper);
  background: var(--ink);
  color: var(--paper);
}

.details {
  padding: clamp(64px, 10vh, 120px) var(--margin);
}

h2 {
  margin-bottom: 32px;
  font-size: clamp(2rem, 4vw, 4rem);
}

.details__lead {
  max-width: 24em;
  font-size: clamp(1.75rem, 3.6vw, 4rem);
  font-weight: 500;
  letter-spacing: -0.035em;
  line-height: 1.1;
  text-wrap: pretty;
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
  font-size: clamp(1.25rem, 2vw, 2rem);
  letter-spacing: -0.02em;
  line-height: 1.25;
  text-wrap: pretty;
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

/* White controls need a grey page behind them when the field is not orange. */
.next--raya-ui :deep([data-field]) {
  fill: var(--field);
}

/* The building stands on the bottom edge. */
.next--hotelyar {
  padding-bottom: 0;
}

.next--hotelyar .next__art {
  align-self: end;
}

@media (max-width: 833px) {
  .show {
    padding-inline: 0;
  }

  .show--raya-ui {
    padding-inline: var(--margin);
  }

  /* Two facts to a row, so the scene starts on the first screen. */
  dl {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 16px;
  }

  .next {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (max-width: 599px) {
  .show--hotelyar .show__art {
    margin-inline: -5.6vw;
  }
}

/* A phone held sideways. */
@media (orientation: landscape) and (max-height: 599px) and (min-width: 600px) {
  .head {
    gap: 8px;
    padding-block: 8px 16px;
  }

  h1 {
    font-size: clamp(2.25rem, 7vw, 4rem);
  }

  .line {
    font-size: 1.25rem;
  }

  dl {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }

  .show__art :deep(svg) {
    max-height: calc(100svh - 48px);
  }

  .show--raya-ui .show__art {
    width: min(100%, 480px);
  }
}
</style>
