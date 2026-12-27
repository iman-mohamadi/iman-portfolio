<script setup>
import { profile, ui } from '../../content/site.js'
import { scroll } from '../../motion/index.js'

// With motion the dot travels home through the whole page. Without it the link simply jumps.
function home(event) {
  if (!scroll.lenis || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
  event.preventDefault()
  scroll.lenis.scrollTo(0, {
    duration: 1.5,
    easing: (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2),
    onComplete: () => document.getElementById('main').focus({ preventScroll: true }),
  })
}
</script>

<template>
  <footer class="footer">
    <p>{{ profile.name }}, {{ profile.place }}</p>
    <a href="#top" @click="home">{{ ui.backToTop }}</a>
  </footer>
</template>

<style scoped>
.footer {
  position: relative; /* above the orange that runs on under it */
  z-index: 1;
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 12px 24px;
  padding: 32px var(--margin);
}
</style>
