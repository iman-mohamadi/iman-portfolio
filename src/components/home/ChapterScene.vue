<script setup>
import Reveal from '../ui/Reveal.vue'
import SceneArt from './SceneArt.vue'
import { ui } from '../../content/site.js'
import { depart, preload } from '../../motion/transition.js'
import { linkLabel } from '../ui/linkLabel.js'
import { onMounted, ref } from 'vue'

defineProps({ project: { type: Object, required: true } })

const root = ref(null)
onMounted(preload)
</script>

<template>
  <article ref="root" data-scene class="scene" :class="[`scene--${project.slug}`, `on-${project.field}`]">
    <Reveal as="h3" class="scene__name">{{ project.name }}</Reveal>
    <!-- The hotel's words come first: on phones they are above the building. -->
    <SceneArt v-if="project.slug !== 'hotelyar'" class="scene__art" data-flip-art :slug="project.slug" />
    <div class="scene__info">
      <p class="scene__line">{{ project.line }}</p>
      <p class="scene__role">{{ project.role }}, {{ project.context }}</p>
      <ul class="scene__links">
        <li v-if="project.drive"><a :href="project.drive.url">{{ project.drive.label }}</a></li>
        <li>
          <RouterLink :to="`/work/${project.slug}`" @click="depart($event, root)">{{ ui.viewProject }}<span class="sr-only">: {{ project.name }}</span></RouterLink>
        </li>
        <li><a :href="project.url">{{ linkLabel(project.url) }}<span class="sr-only">: {{ project.name }}</span></a></li>
      </ul>
    </div>
    <SceneArt v-if="project.slug === 'hotelyar'" class="scene__art" data-flip-art :slug="project.slug" />
  </article>
</template>

<style scoped>
.scene {
  display: grid;
  grid-template-columns: repeat(12, minmax(0, 1fr));
  grid-template-rows: auto 1fr;
  gap: 24px;
  min-height: 100svh;
  /* A pinned scene sits under the header, so it starts below it. */
  padding: calc(var(--header) + clamp(8px, 1svh, 32px)) var(--margin) var(--margin);
  overflow: clip;
}

.scene__name {
  grid-column: 1 / -1;
  grid-row: 1;
  font-size: var(--size-heading);
}

.scene__art {
  grid-column: 5 / -1;
  grid-row: 2;
  min-width: 0;
  align-self: center;
}

.scene__info {
  grid-column: 1 / 5;
  grid-row: 2;
  align-self: end;
}

.scene__art :deep(svg) {
  width: 100%;
  height: auto;
  max-height: max(360px, 100svh - 18.5rem);
}

.scene__line {
  font-size: clamp(1.75rem, 3vw, 3.25rem);
  font-weight: 500;
  letter-spacing: -0.03em;
  line-height: 1.05;
  text-wrap: balance;
}

.scene__role {
  margin-top: 16px;
  color: var(--mute);
}

.scene__links {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 28px;
  margin-top: 24px;
  padding: 0;
  list-style: none;
}

/* Drawing on the left. */
/* Real controls, sized by width: narrower on a short screen, so the name stays below the header. */
.scene--raya-ui .scene__art {
  grid-column: 1 / 9;
  width: min(100%, max(480px, (100svh - 28rem) * 1.9));
}

.scene--raya-ui .scene__info {
  grid-column: 9 / -1;
}

/* White page: the orange is the dot, which floods it and leaves again. */
.scene--raya-ui {
  --mute: var(--ink);
  position: relative;
  isolation: isolate;
  background: var(--paper);
  color: var(--ink);
}

.scene--raya-ui.is-inverted {
  --mute: var(--paper);
  background: var(--ink);
  color: var(--paper);
}

/* The building stands on the bottom edge of the screen. */
.scene--hotelyar .scene__art {
  align-self: end;
  margin-bottom: calc(-1 * var(--margin));
}

.scene--hotelyar .scene__info {
  align-self: center;
}

/* While the page turns to night. White text blended by difference is dark on paper and light
   on ink, pixel by pixel, so it follows the field with nothing to switch. */
.scene.is-turning {
  position: relative;
  isolation: isolate;
  background: var(--paper);
}

.scene.is-turning::before {
  content: '';
  position: absolute;
  inset: 0;
  z-index: -1;
  background: var(--ink);
  clip-path: inset(var(--ink-top, 0) var(--ink-side, 0) 0);
}

.is-turning .scene__name,
.is-turning .scene__info {
  mix-blend-mode: difference;
}

/* The rail runs the whole width, so the words sit above it, beside the name. */
.scene--3d-store .scene__name {
  grid-column: 1 / 10;
}

.scene--3d-store .scene__info {
  grid-column: 10 / -1;
  grid-row: 1;
  align-self: start;
}

.scene--3d-store .scene__art {
  grid-column: 1 / -1;
  align-self: end;
}

.scene--3d-store .scene__art :deep(svg) {
  max-height: max(280px, calc(100svh - 28rem));
}

/* The car is small in a big city, so the city takes more of the screen. */
.scene--3d-city .scene__art {
  grid-column: 3 / -1;
  margin-bottom: calc(-1 * var(--margin));
}

.scene--3d-city .scene__art :deep(svg) {
  max-height: max(360px, 100svh - 15.5rem);
}

.scene--3d-city .scene__info {
  position: relative;
  z-index: 1;
}

/* Phones and upright tablets: name, drawing, words. */
@media (max-width: 833px), (orientation: portrait) {
  .scene {
    display: flex;
    flex-direction: column;
    min-height: 0;
    padding-block: 72px;
  }

  .scene > .scene__art {
    align-self: stretch;
    margin-inline: calc(-1 * var(--margin));
  }

  .scene > .scene__info {
    align-self: stretch;
  }

  /* Controls keep the page margins; only pictures run to the edges. */
  .scene--raya-ui > .scene__art {
    margin-inline: 0;
  }

  .scene--hotelyar {
    padding-bottom: 0;
  }

  .scene--hotelyar > .scene__art {
    margin-bottom: 0;
  }
}

/* The hotel is drawn past the edges, so each window is close to a thumb wide. */
@media (max-width: 599px) {
  .scene--hotelyar > .scene__art {
    margin-inline: calc(-1 * var(--margin) - 5.6vw);
  }
}

/* A phone held sideways: words beside the drawing, one screen each. */
@media (orientation: landscape) and (max-height: 599px) and (min-width: 600px) {
  .scene {
    display: grid;
    grid-template-columns: repeat(12, minmax(0, 1fr));
    grid-template-rows: auto 1fr;
    gap: 16px 24px;
    min-height: 100svh;
    padding-block: calc(var(--header) + 4px) 8px;
  }

  .scene > .scene__name {
    grid-column: 1 / 6;
    grid-row: 1;
    font-size: clamp(1.75rem, 5vw, 3rem);
  }

  .scene__role {
    margin-top: 8px;
  }

  .scene__links {
    row-gap: 0;
    margin-top: 8px;
  }

  .scene > .scene__info {
    grid-column: 1 / 6;
    grid-row: 2;
    align-self: end;
  }

  .scene > .scene__art {
    grid-column: 6 / -1;
    grid-row: 1 / 3;
    align-self: center;
    margin: 0;
  }

  .scene .scene__art :deep(svg) {
    max-height: calc(100svh - var(--header) - 40px);
  }

  .scene__line {
    font-size: clamp(1.25rem, 3vw, 2rem);
  }

  .scene--raya-ui > .scene__art {
    grid-column: 1 / 8;
    max-width: calc((100svh - 210px) * 1.95);
  }

  .scene--raya-ui > .scene__name,
  .scene--raya-ui > .scene__info {
    grid-column: 8 / -1;
  }

  .scene--hotelyar > .scene__art {
    align-self: end;
    margin-bottom: -16px;
  }

  /* The rail needs the whole width. */
  .scene--3d-store > .scene__name {
    grid-column: 1 / 8;
  }

  .scene--3d-store > .scene__info {
    grid-column: 8 / -1;
    grid-row: 1;
    align-self: start;
  }

  .scene--3d-store > .scene__art {
    grid-column: 1 / -1;
    grid-row: 2;
    align-self: end;
  }

  .scene--3d-store .scene__art :deep(svg) {
    max-height: calc(100svh - 12rem - var(--header));
  }
}
</style>
