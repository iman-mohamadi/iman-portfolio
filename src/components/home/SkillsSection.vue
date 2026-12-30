<script setup>
// Storyboard row 10, second half: pick a skill to see the projects that use it, or a project
// to see its skills. The matching comes from the stack lists alone.
import { computed, ref } from 'vue'
import Reveal from '../ui/Reveal.vue'
import { projects, skills, ui } from '../../content/site.js'
import { uses } from '../../scenes/skills.js'
import { useLive } from '../ui/useLive.js'
import { useScene } from '../../motion/useNear.js'
import { useDotStation } from '../../dot/useDotStation.js'

const all = skills.flatMap((set) => set.items)
const used = new Set(all.filter((skill) => projects.some((p) => uses(p, skill))))

const live = useLive()
const root = ref(null)
useScene(root, 'is-scene', () => import('../../motion/skillsScene.js'))
// While the scene holds the screen, the dot is its actor.
const actor = ref(null)
const top = () => root.value.getBoundingClientRect().top + window.scrollY
useDotStation({
  id: 'skills',
  el: actor,
  order: 10.5,
  arrive: () => (actor.value.offsetWidth ? top() : null),
  leave: () => (actor.value.offsetWidth ? top() + root.value.offsetHeight - window.innerHeight : null),
})
const picked = ref(null) // { skill } or { slug }

const lit = computed(() => {
  const pick = picked.value
  if (!pick) return null
  if (pick.skill) return { skills: new Set([pick.skill]), projects: new Set(projects.filter((p) => uses(p, pick.skill)).map((p) => p.slug)) }
  const project = projects.find((p) => p.slug === pick.slug)
  return { skills: new Set(all.filter((skill) => uses(project, skill))), projects: new Set([pick.slug]) }
})
const state = (kind, id) => (lit.value ? (lit.value[kind].has(id) ? 'is-lit' : 'is-dim') : null)

// The same answer in words, for screen readers.
const spoken = computed(() => {
  if (!lit.value) return ''
  if (picked.value.skill) return projects.filter((p) => lit.value.projects.has(p.slug)).map((p) => p.name).join(', ')
  return [...lit.value.skills].join(', ')
})

const pick = (value) => (picked.value = value)
const hover = (event, value) => event.pointerType === 'mouse' && pick(value)
const clear = () => (picked.value = null)
const leave = (event) => event.pointerType === 'mouse' && clear()
const blur = (event) => !event.currentTarget.contains(event.relatedTarget) && clear()
</script>

<template>
  <section ref="root" class="skills">
    <div class="stage">
    <Reveal>{{ ui.headings.skills }}</Reveal>
    <span ref="actor" class="actor" data-station="skills" aria-hidden="true" />
    <div class="body" @pointerleave="leave" @focusout="blur" @keydown.esc="clear">
      <ul class="projects" :aria-label="ui.nav.work">
        <li v-for="project in projects" :key="project.slug">
          <span v-if="!live" class="pick">{{ project.name }}</span>
          <button
            v-else
            type="button"
            class="pick"
            :class="state('projects', project.slug)"
            @pointerenter="hover($event, { slug: project.slug })"
            @focus="pick({ slug: project.slug })"
            @click="pick({ slug: project.slug })"
          >{{ project.name }}</button>
        </li>
      </ul>
      <div class="groups">
        <div v-for="set in skills" :key="set.group" class="row">
          <h3>{{ set.group }}</h3>
          <ul class="items">
            <li v-for="item in set.items" :key="item">
              <button
                v-if="live && used.has(item)"
                type="button"
                class="pick"
                :class="state('skills', item)"
                @pointerenter="hover($event, { skill: item })"
                @focus="pick({ skill: item })"
                @click="pick({ skill: item })"
              >{{ item }}</button>
              <span v-else class="pick" :class="state('skills', item)">{{ item }}</span>
            </li>
          </ul>
        </div>
      </div>
      <p class="sr-only" aria-live="polite">{{ spoken }}</p>
    </div>
    </div>
  </section>
</template>

<style scoped>
.skills {
  padding: clamp(64px, 10vh, 120px) var(--margin) clamp(48px, 8vh, 96px);
}

h2 {
  margin-bottom: 48px;
}

.actor {
  display: none;
}

ul {
  padding: 0;
  list-style: none;
}

.body {
  display: grid;
  gap: 40px 24px;
}

.projects {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 20px;
  font-size: clamp(1.125rem, 1.6vw, 1.75rem);
  font-weight: 500;
  letter-spacing: -0.02em;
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

.items {
  display: flex;
  flex-wrap: wrap;
  column-gap: 0.3em;
  font-size: clamp(1.375rem, 2.6vw, 3rem);
  font-weight: 500;
  letter-spacing: -0.03em;
  line-height: 1.25;
}

.items li:not(:last-child)::after {
  content: ',';
}

.pick {
  position: relative;
  padding: 0;
  border: 0;
  background: none;
  color: inherit;
  font: inherit;
  letter-spacing: inherit;
  text-align: left;
}

button.pick {
  cursor: pointer;
}

.pick::after {
  content: '';
  position: absolute;
  inset: auto 0 0;
  height: 2px;
  background: currentColor;
  transform: scaleX(0);
  transform-origin: left;
  transition: transform 0.25s cubic-bezier(0.25, 0.46, 0.45, 0.94);
}

.pick.is-lit::after {
  transform: scaleX(1);
}

.pick.is-dim {
  color: var(--mute);
}

@media (max-width: 833px) {
  .row {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (min-width: 834px) {
  .body {
    grid-template-columns: minmax(0, 9fr) minmax(0, 3fr);
    align-items: start;
  }

  .groups {
    grid-area: 1 / 1;
  }

  /* Stays beside the groups while they scroll past. */
  .projects {
    position: sticky;
    top: 96px;
    grid-area: 1 / 2;
    flex-direction: column;
    align-items: flex-start;
    padding-top: 24px;
    border-top: 1px solid #d6d6d6;
  }
}

/* The scene (motion/skillsScene.js): one screen held still, a full-screen act for each group. */
.skills.is-scene {
  height: 520svh;
  padding: 0;
}

.is-scene .stage {
  position: sticky;
  top: 0;
  height: 100svh;
  overflow: hidden;
  color: var(--ink);
}

.is-scene .stage[data-field='ink'] {
  color: var(--paper);
}

.is-scene h2 {
  position: absolute;
  z-index: 4;
  top: calc(var(--header) + 8px);
  left: var(--margin);
  margin: 0;
  font-size: var(--size-body);
  letter-spacing: 0;
}

.is-scene .actor {
  display: block;
  position: absolute;
  z-index: 5;
  top: 0;
  left: 0;
  width: 22px;
  height: 22px;
  border-radius: 50%;
  background: var(--accent);
}

/* The dot, grown to cover the screen between two acts. */
.is-scene :deep(.flood) {
  position: absolute;
  z-index: 2;
  top: 0;
  left: 0;
  width: 100px;
  height: 100px;
  border-radius: 50%;
  background: var(--accent);
  opacity: 0;
}

.is-scene .body,
.is-scene .groups {
  display: contents;
}

/* Kept on the screen when off, so its words can still be reached from the keyboard. */
.is-scene .row {
  --field: var(--paper);
  --tile: var(--ink);
  --shade: #3b3b3b;
  --deep: #000;
  position: absolute;
  inset: 0;
  display: block;
  padding: 0;
  border: 0;
  background: var(--field);
  color: var(--ink);
  opacity: 0;
  perspective: 1600px;
  pointer-events: none;
}

.is-scene .row:nth-child(even) {
  --field: var(--ink);
  --tile: var(--paper);
  --shade: #c9c9c9;
  --deep: #9a9a9a;
  color: var(--paper);
}

.is-scene .row.is-on {
  opacity: 1;
  pointer-events: auto;
}

/* The name is drawn by the banner; the heading keeps its place for it. */
.is-scene h3,
.is-scene :deep(.banner) {
  position: absolute;
  top: calc(var(--header) + 40px);
  left: var(--margin);
  font-weight: var(--weight-display);
  letter-spacing: var(--tracking-heading);
  line-height: var(--leading-heading);
  white-space: nowrap;
}

.is-scene h3 {
  font-size: clamp(2.25rem, 6.5vw, 6rem);
  opacity: 0;
}

.is-scene :deep(.banner) {
  z-index: 3;
  top: 0;
  left: 0;
  font-size: clamp(3rem, 15vw, 15rem);
  transform-origin: 0 0;
  pointer-events: none;
}

.is-scene :deep(.banner span) {
  display: inline-block;
}

.is-scene .items,
.is-scene :deep(.art) {
  position: absolute;
  inset: 0;
  transform-style: preserve-3d;
}

.is-scene .items {
  display: block;
  font-size: clamp(1rem, min(max(2.2vw, 2vh), 4vh), 3.5rem);
  letter-spacing: -0.02em;
  line-height: 1.15;
  pointer-events: none;
}

.is-scene .items li {
  position: absolute;
  top: 0;
  left: 0;
  opacity: 0;
  white-space: nowrap;
  pointer-events: auto;
}

.is-scene .row:not(.is-on) .items li {
  pointer-events: none;
}

.is-scene .items li::after {
  content: none;
}

/* Every word is a solid block. */
.is-scene .items .pick {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0.55em 0.8em;
  background: var(--tile);
  color: var(--field);
  text-align: center;
  white-space: normal;
}

.is-scene .items span.pick,
.is-scene .items button.pick {
  width: max-content;
}

.is-scene .items .pick::after {
  inset: auto 30% 12%;
  height: 0.18em;
}

.is-scene .pick.is-dim {
  color: var(--field);
  opacity: 0.3;
}

.is-scene .projects {
  position: absolute;
  z-index: 4;
  right: var(--margin);
  bottom: 16px;
  left: var(--margin);
  top: auto;
  flex-direction: row;
  gap: 4px 20px;
  padding: 0;
  border: 0;
  font-size: clamp(0.875rem, 1.1vw, 1.125rem);
}

/* Short screens: smaller words, so every row still fits. */
@media (max-height: 700px) {
  .is-scene .items {
    font-size: 1rem;
  }

  .is-scene .items .pick {
    padding-block: 0.3em;
  }
}

/* A phone on its side: the names shrink to leave the acts their room. */
@media (max-height: 500px) {
  .is-scene h2 {
    opacity: 0;
  }

  .is-scene h3 {
    top: var(--header);
  }

  .is-scene h3 {
    font-size: 1.75rem;
  }

  .is-scene .projects {
    bottom: 6px;
    gap: 2px 12px;
    font-size: 0.75rem;
  }

  .is-scene .items {
    font-size: 0.875rem;
  }

  .is-scene .items .pick {
    padding: 0.2em 0.6em;
  }
}

@media (max-width: 360px) {
  .is-scene .items .pick {
    padding-inline: 0.45em;
  }
}

/* Moving things get their own layer, so they are not repainted as they grow. */
.is-scene .row.is-on .items li,
.is-scene .row.is-on :deep(.art i:not(.frame)) {
  will-change: transform;
}

/* The bars and blocks of the acts. */
.is-scene :deep(.art i) {
  position: absolute;
  top: 0;
  left: 0;
  opacity: 0;
}

.is-scene :deep(.art .line) {
  width: 100px;
  height: 2px;
  background: currentColor;
  transform-origin: 0 50%;
}

.is-scene :deep(.art .square) {
  width: 8px;
  height: 8px;
  background: currentColor;
}

.is-scene :deep(.art .frame) {
  border: 2px solid;
}

.is-scene :deep(.art .spare) {
  border: 2px solid;
}

.is-scene :deep(.art .cube) {
  background: var(--tile);
}

.is-scene :deep(.art .lid) {
  background: var(--shade);
}

.is-scene :deep(.art .side) {
  background: var(--deep);
}
</style>
