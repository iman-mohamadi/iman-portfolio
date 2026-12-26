<script setup>
import { profile, ui } from '../../content/site.js'
</script>

<template>
  <footer class="footer">
    <p>{{ profile.name }}, {{ profile.place }}</p>
    <a href="#top">{{ ui.backToTop }}</a>
  </footer>
</template>

<style scoped>
.footer {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 12px 24px;
  padding: 32px var(--margin);
}
</style>
