<script setup>
import { ref } from 'vue'
import FullStop from '../ui/FullStop.vue'
import { profile } from '../../content/site.js'
import { useDotStation } from '../../dot/useDotStation.js'
import { duration, ease, gsap } from '../../motion/index.js'
import { useMotion } from '../../motion/useMotion.js'

const words = profile.statement.replace(/\.$/, '').split(' ')
const last = words.pop()

const heading = ref(null)
const lastWord = ref(null)
const stop = ref(null)
let push = null

// The dot is tossed off the i into the right margin, clear of the name, and falls to the full stop.
useDotStation({
  id: 'statement',
  el: () => stop.value.element(),
  order: 2,
  bow: 0.034,
  onArrive: () => push?.(),
})

useMotion(({ reduced }, context) => {
  if (reduced) return
  const element = heading.value
  element.classList.add('is-scrubbed')

  // Word by word, in reading order. The last one is lit as the dot lands.
  gsap.to(element.querySelectorAll('.word'), {
    '--lit': 1,
    ease: ease.scrub,
    stagger: 0.5,
    scrollTrigger: { trigger: element, start: 'top 85%', end: 'bottom 62%', scrub: true },
  })

  // The landing knocks the last word along, and it springs back.
  push = () =>
    context.add(() => {
      gsap
        .timeline()
        .to(lastWord.value, { x: '-0.07em', duration: 0.08, ease: ease.quick })
        .to(lastWord.value, { x: 0, duration: duration.spring, ease: ease.spring })
    })

  return () => {
    push = null
    element.classList.remove('is-scrubbed')
  }
})
</script>

<template>
  <section class="statement">
    <h2 ref="heading"><template v-for="(word, i) in words" :key="i"><span class="word" :data-word="word">{{ word }}</span>{{ ' ' }}</template><span class="keep"><span ref="lastWord" class="word" :data-word="last">{{ last }}</span><FullStop ref="stop" station="statement" /></span></h2>
  </section>
</template>

<style scoped>
.statement {
  display: flex;
  align-items: center;
  padding: var(--gap-section) var(--margin) clamp(48px, 8vh, 96px);
}

h2 {
  max-width: 15.5em;
  font-size: clamp(2.25rem, 6.2vw, 7.5rem);
  line-height: 1.02;
}

.word {
  position: relative;
  display: inline-block;
}

/* A grey word with an ink copy over it: only the copy's opacity changes with the scroll. */
.is-scrubbed .word {
  color: var(--mute);
}

.is-scrubbed .word::after {
  content: attr(data-word);
  content: attr(data-word) / '';
  position: absolute;
  top: 0;
  left: 0;
  color: var(--ink);
  white-space: nowrap;
  opacity: var(--lit, 0);
}

.keep {
  white-space: nowrap;
}

/* Large enough to fill a tall screen. */
@media (max-width: 599px) {
  h2 {
    font-size: 10.6vw;
    text-wrap: pretty;
  }
}

@media (min-width: 834px) {
  .statement {
    min-height: 90svh;
  }
}
</style>
