<script setup>
// The dot stands in for the zero of 404. It drops into the gap, and can be thrown out of it.
import { ref } from 'vue'
import { useHead } from '@unhead/vue'
import TossButton from '../components/ui/TossButton.vue'
import { useDotStation } from '../dot/useDotStation.js'
import { notFound, profile } from '../content/site.js'

useHead({ title: `${notFound.title}, ${profile.name}` })

const zero = ref(null)
useDotStation({ id: 'lost', el: zero, order: 1, grab: true })
</script>

<template>
  <div class="page lost">
    <p class="lost__code" aria-hidden="true">4<span ref="zero" class="lost__zero" data-station="lost"></span>4</p>
    <h1>{{ notFound.title }}</h1>
    <p><RouterLink to="/">{{ notFound.link }}</RouterLink></p>
    <TossButton />
  </div>
</template>

<style scoped>
.lost {
  display: grid;
  align-content: center;
  justify-items: start;
  gap: 24px;
}

.lost__code {
  display: flex;
  align-items: center;
  gap: 0.04em;
  font-size: min(clamp(8rem, 34vw, 30rem), 42svh);
  font-weight: var(--weight-display);
  letter-spacing: var(--tracking-name);
  line-height: 0.9;
}

.lost__zero {
  width: 0.72em;
  height: 0.72em;
  border-radius: 50%;
  background: var(--accent);
}

/* A phone held sideways: number and words on one screen. */
@media (orientation: landscape) and (max-height: 599px) and (min-width: 600px) {
  .lost {
    gap: 8px;
    padding-block: 16px;
  }
}

/* It arrives late, having been somewhere else. */
@media (prefers-reduced-motion: no-preference) {
  .lost__zero {
    animation: drop 1.1s 0.3s both;
  }
}

@keyframes drop {
  0% {
    transform: translateY(-100svh);
    animation-timing-function: cubic-bezier(0.45, 0, 0.9, 0.55);
  }
  55% {
    transform: none;
  }
  62% {
    transform: translateY(0.06em) scale(1.18, 0.82);
    animation-timing-function: ease-out;
  }
  80% {
    transform: translateY(-0.14em);
    animation-timing-function: ease-in;
  }
  100% {
    transform: none;
  }
}
</style>
