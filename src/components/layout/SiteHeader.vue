<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { gsap } from 'gsap'
import { toneAt } from '../../dot/fields.js'
import { glide, scroll } from '../../motion/index.js'
import { profile, ui } from '../../content/site.js'

const links = [
  { to: '/#work', label: ui.nav.work },
  { to: '/#about', label: ui.nav.about },
  { to: '/#contact', label: ui.nav.contact },
]

const route = useRoute()

// The header takes the colour of whatever is passing under it, so it is never a white bar.
const header = ref(null)
function tint() {
  const box = header.value.getBoundingClientRect()
  const tone = toneAt(box.width / 2, box.bottom + 1)
  if (header.value.dataset.tone !== tone) header.value.dataset.tone = tone
}
onMounted(() => gsap.ticker.add(tint))
onBeforeUnmount(() => gsap.ticker.remove(tint))

// The router ignores a link to the address already shown, so scroll there ourselves.
function again(to) {
  if (route.fullPath !== to) return
  const hash = `#${to.split('#')[1]}`
  if (scroll.lenis) glide(hash)
  else document.querySelector(hash)?.scrollIntoView()
}
</script>

<template>
  <header ref="header" class="header">
    <RouterLink class="header__name" to="/">{{ profile.name }}</RouterLink>
    <nav>
      <ul>
        <li v-for="link in links" :key="link.to">
          <RouterLink :to="link.to" @click="again(link.to)">{{ link.label }}</RouterLink>
        </li>
      </ul>
    </nav>
  </header>
</template>

<style scoped>
/* Always there and solid, in the colour of the field under it. The dot is above it. */
.header {
  position: sticky;
  top: 0;
  z-index: 9;
  display: flex;
  flex-wrap: wrap;
  align-content: center;
  align-items: center;
  justify-content: space-between;
  gap: 0 24px;
  min-height: var(--header);
  padding: 4px var(--margin);
  background: var(--paper);
}

.header[data-tone='field'] {
  background: var(--field);
}

.header[data-tone='ink'] {
  background: var(--ink);
  color: var(--paper);
}

.header[data-tone='accent'] {
  background: var(--accent);
  color: var(--on-accent);
}

@media (max-width: 599px) and (max-height: 479px) {
  .header {
    position: static;
  }
}

ul {
  display: flex;
  gap: clamp(16px, 3vw, 40px);
  padding: 0;
  list-style: none;
}

a {
  display: inline-block;
  padding-block: 4px;
  text-decoration: none;
}

a:hover {
  text-decoration: underline;
}
</style>
