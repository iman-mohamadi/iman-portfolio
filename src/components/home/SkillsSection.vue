<script setup>
// Storyboard row 10, second half: pick a skill to see the projects that use it, or a project
// to see its skills. The matching comes from the stack lists alone.
import { computed, ref } from 'vue'
import Reveal from '../ui/Reveal.vue'
import { projects, skills, ui } from '../../content/site.js'
import { uses } from '../../scenes/skills.js'
import { useLive } from '../ui/useLive.js'
import { useMotion } from '../../motion/useMotion.js'
import { whenNear } from '../../motion/useNear.js'

const all = skills.flatMap((set) => set.items)
const used = new Set(all.filter((skill) => projects.some((p) => uses(p, skill))))

const live = useLive()
const root = ref(null)
useMotion(({ reduced }) => (reduced ? undefined : whenNear(root.value, () => import('../../motion/skillsFlight.js'))))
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
    <Reveal>{{ ui.headings.skills }}</Reveal>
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
  </section>
</template>

<style scoped>
.skills {
  overflow: clip; /* words in flight must not widen the page */
  padding: clamp(64px, 10vh, 120px) var(--margin) clamp(48px, 8vh, 96px);
}

h2 {
  margin-bottom: 48px;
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
</style>
