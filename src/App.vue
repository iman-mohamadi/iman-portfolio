<script setup>
import { useHead } from '@unhead/vue'
import fontUrl from '@fontsource-variable/inter-tight/files/inter-tight-latin-wght-normal.woff2?url'
import SiteHeader from './components/layout/SiteHeader.vue'
import SiteFooter from './components/layout/SiteFooter.vue'
import TheDot from './dot/TheDot.vue'
import { useSmoothScroll } from './motion/useSmoothScroll.js'
import { skipLink } from './content/site.js'

useSmoothScroll()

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
</template>
