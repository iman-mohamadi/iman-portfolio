<script setup>
// Storyboard row 9: the dot rolls along the line from 2017 to now, and each job comes to
// full ink as it gets there.
import { ref } from 'vue'
import Reveal from '../ui/Reveal.vue'
import { jobs, profile, ui } from '../../content/site.js'
import { useDotStation } from '../../dot/useDotStation.js'
import { ScrollTrigger } from '../../motion/index.js'
import { useMotion } from '../../motion/useMotion.js'
import { rollAt, spokeAt } from '../../scenes/experience.js'

const timeline = [...jobs].reverse()

const list = ref(null)
const marker = ref(null)
const reached = ref(timeline.length) // without motion every job is in full ink
const rolling = ref(false)
let trigger = null
let landed = false
let progress = 1

// Side by side the line runs across; stacked it runs down.
const across = () => window.matchMedia('(min-width: 834px)').matches

function place(p) {
  progress = p
  const flat = across()
  const items = [...list.value.querySelectorAll('li:not(.marker)')]
  const length = flat ? list.value.offsetWidth : list.value.offsetHeight
  const radius = marker.value.offsetWidth / 2
  const { distance, turn } = rollAt(p, length, radius)
  marker.value.style.transform = flat ? `translateX(${distance}px)` : `translateY(${distance}px)`
  const spoke = marker.value.firstElementChild
  spoke.style.transform = `rotate(${turn}deg)`
  spoke.style.opacity = spokeAt(p)
  const started = landed || p > 0
  reached.value = started ? items.filter((li) => (flat ? li.offsetLeft : li.offsetTop) <= distance + 1).length : 0
}

useDotStation({
  id: 'experience',
  el: marker,
  order: 9,
  arrive: () => trigger && trigger.start,
  leave: () => trigger && trigger.end,
  onArrive: () => {
    landed = true
    if (trigger) place(progress)
  },
  onLeave: () => {
    landed = false
    if (trigger) place(progress)
  },
})

useMotion(({ reduced }) => {
  if (reduced) return
  rolling.value = true
  // Where the line is in the page, and from there the scroll that starts and ends the roll.
  const top = () => list.value.getBoundingClientRect().top + window.scrollY
  trigger = ScrollTrigger.create({
    start: () => top() - window.innerHeight * (across() ? 0.62 : 0.45),
    end: () => (across() ? top() - window.innerHeight * 0.25 : top() + list.value.offsetHeight - window.innerHeight * 0.45),
    invalidateOnRefresh: true,
    onUpdate: (self) => place(self.progress),
    onRefresh: (self) => place(self.progress),
  })
  place(trigger.progress)

  return () => {
    trigger = null
    rolling.value = false
    reached.value = timeline.length
    marker.value.style.transform = ''
    marker.value.firstElementChild.style.opacity = 0
  }
})
</script>

<template>
  <section id="about" class="experience">
    <Reveal>{{ ui.headings.experience }}</Reveal>
    <p class="summary">{{ profile.summary }}</p>
    <ol ref="list" :class="{ 'is-rolling': rolling }">
      <li v-for="(job, i) in timeline" :key="job.company" :class="{ 'is-ahead': i >= reached }">
        <p class="years">{{ job.years }}</p>
        <h3>{{ job.role }}</h3>
        <p class="company">{{ job.company }}</p>
        <p class="text">{{ job.text }}</p>
      </li>
      <li ref="marker" class="marker" data-station="experience" role="presentation" aria-hidden="true"><span></span></li>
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

/* The line from 2017 to now. */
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

/* The dot. Without motion it sits at "now"; rolling, it starts at 2017 and is moved along. */
.marker {
  position: absolute;
  top: 100%;
  left: -7px;
  width: 28px;
  height: 28px;
  margin-top: -14px;
  border-radius: 50%;
  background: var(--accent);
}

.is-rolling .marker {
  top: 0;
}

.marker span {
  position: absolute;
  inset: 0;
  opacity: 0;
}

.marker span::after {
  content: '';
  position: absolute;
  top: 4px;
  left: calc(50% - 2px);
  width: 4px;
  height: 8px;
  border-radius: 2px;
  background: var(--paper);
}

.is-ahead :is(.years, h3, .company, .text) {
  color: var(--mute);
}

.years {
  color: var(--mute);
  font-size: clamp(2rem, 4.4vw, 4.5rem);
  font-weight: var(--weight-display);
  letter-spacing: var(--tracking-heading);
  line-height: 1;
}

h3 {
  margin-top: 16px;
  font-size: clamp(1.5rem, 2.4vw, 2.5rem);
}

.company {
  margin-top: 4px;
  font-size: clamp(1.125rem, 1.5vw, 1.5rem);
  font-weight: 500;
}

.text {
  max-width: 24em;
  margin-top: 12px;
  font-size: clamp(1.125rem, 1.5vw, 1.5rem);
  text-wrap: pretty;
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

  .marker,
  .is-rolling .marker {
    top: 7px;
    left: 100%;
    margin-left: -14px;
  }

  .is-rolling .marker {
    left: 0;
  }
}
</style>
