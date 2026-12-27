<script setup>
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { START_LOCATION, useRouter } from 'vue-router'
import { useHead } from '@unhead/vue'
import fontUrl from '@fontsource-variable/inter-tight/files/inter-tight-latin-wght-normal.woff2?url'
import SiteHeader from './components/layout/SiteHeader.vue'
import SiteFooter from './components/layout/SiteFooter.vue'
import TheDot from './dot/TheDot.vue'
import { useSmoothScroll } from './motion/useSmoothScroll.js'
import { redirect } from './motion/transition.js'
import { gsap } from './motion/index.js'
import { skipLink } from './content/site.js'

useSmoothScroll()

// A new page without a reload: move focus to its heading and say its name.
const router = useRouter()
const announced = ref('')
let settle = null
let stop = null

function focusPage(to) {
  const target = (to.hash && document.getElementById(to.hash.slice(1))) || document.querySelector('main h1')
  if (!target) return
  target.setAttribute('tabindex', '-1')
  target.focus({ preventScroll: true })
  announced.value = document.querySelector('main h1')?.textContent ?? document.title
}

onMounted(() => {
  stop = router.afterEach((to, from) => {
    if (from === START_LOCATION || to.path === from.path) return
    redirect(to.path)
    settle?.kill()
    // After the new page is in the document and the router has scrolled it.
    nextTick(() => (settle = gsap.delayedCall(0, focusPage, [to])))
  })
})
onBeforeUnmount(() => {
  stop?.()
  settle?.kill()
})

useHead({
  link: [{ rel: 'preload', as: 'font', type: 'font/woff2', href: fontUrl, crossorigin: '' }],
})
</script>

<template>
  <a class="skip-link" href="#main">{{ skipLink }}</a>
  <SiteHeader />
  <main id="main" tabindex="-1">
    <RouterView />
  </main>
  <SiteFooter />
  <TheDot />
  <p class="sr-only" aria-live="polite">{{ announced }}</p>
</template>
