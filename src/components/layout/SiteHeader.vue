<script setup>
import { useRoute } from 'vue-router'
import { profile, ui } from '../../content/site.js'

const links = [
  { to: '/#work', label: ui.nav.work },
  { to: '/#about', label: ui.nav.about },
  { to: '/#contact', label: ui.nav.contact },
]

const route = useRoute()

// The router ignores a link to the address already shown, so scroll there ourselves.
function again(to) {
  if (route.fullPath === to) document.getElementById(to.split('#')[1])?.scrollIntoView()
}
</script>

<template>
  <header class="header">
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
/* Always there, and solid paper, so it reads the same over paper, ink and orange.
   The dot is above it. */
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
