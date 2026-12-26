<script setup>
import DottedName from '../ui/DottedName.vue'
import { contact, profile } from '../../content/site.js'
</script>

<template>
  <section id="contact" class="contact on-accent">
    <div class="measure">
      <h2>
        <span class="sr-only">{{ contact.title }}</span>
        <DottedName :text="contact.title" />
      </h2>
      <p class="text">{{ contact.text }}</p>
      <a class="email" :href="`mailto:${profile.email}`">{{ profile.email }}</a>
      <ul>
        <li v-for="link in profile.links" :key="link.url"><a :href="link.url">{{ link.label }}</a></li>
      </ul>
    </div>
  </section>
</template>

<style scoped>
.contact {
  --dot: var(--ink);
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  min-height: 100svh;
  padding: var(--gap-section) var(--margin) var(--margin);
}

/* The same size as the name in the hero. */
h2 {
  margin-left: -0.016em;
  font-size: var(--size-name);
  letter-spacing: var(--tracking-name);
  line-height: var(--leading-name);
  white-space: nowrap;
}

.text {
  max-width: 20em;
  margin-top: clamp(32px, 6vh, 72px);
  font-size: clamp(1.25rem, 2.4vw, 2.5rem);
  letter-spacing: -0.02em;
  line-height: 1.2;
}

.email {
  display: block;
  width: fit-content;
  margin-top: clamp(32px, 6vh, 72px);
  font-size: min(8.8cqi, 7rem);
  letter-spacing: -0.045em;
  line-height: 1.1;
  text-decoration-thickness: 0.04em;
}

ul {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 32px;
  margin-top: 40px;
  padding: 24px 0 0;
  border-top: 1px solid var(--ink);
  list-style: none;
}
</style>
