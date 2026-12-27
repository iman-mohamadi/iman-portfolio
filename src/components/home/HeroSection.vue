<script setup>
import { ref } from 'vue'
import DottedName from '../ui/DottedName.vue'
import TossButton from '../ui/TossButton.vue'
import { useDotStation } from '../../dot/useDotStation.js'
import { profile } from '../../content/site.js'

const [first, last] = profile.name.split(' ')
// The intro ripples out from the dot's column.
const column = last.lastIndexOf('i')

const name = ref(null)
useDotStation({ id: 'hero', el: () => name.value.element(), order: 1, grab: true })
</script>

<template>
  <section class="hero">
    <div class="measure">
      <h1 class="name">
        <span class="sr-only">{{ profile.name }}</span>
        <DottedName class="name__line" :text="first" :origin="column" plain />
        <DottedName ref="name" class="name__line" :text="last" :origin="column" station="hero" />
      </h1>
      <TossButton />
    </div>

    <div class="intro">
      <p class="intro__role">{{ profile.role }}</p>
      <ul class="intro__focus">
        <li v-for="item in profile.focus" :key="item">{{ item }}</li>
      </ul>
      <p class="intro__place">{{ profile.place }}</p>
      <ul class="intro__links">
        <li><a :href="`mailto:${profile.email}`">{{ profile.email }}</a></li>
        <li v-for="link in profile.links" :key="link.url"><a :href="link.url">{{ link.label }}</a></li>
      </ul>
    </div>
  </section>
</template>

<style scoped>
.hero {
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  gap: clamp(32px, 6svh, 80px);
  /* The header is the rest of the first screen. */
  min-height: calc(100svh - var(--header));
  padding: 32px var(--margin) var(--margin);
}

.intro {
  display: grid;
  grid-template-columns: repeat(12, minmax(0, 1fr));
  gap: 24px min(24px, 2vw);
  padding-top: 24px;
  border-top: 1px solid var(--ink);
}

ul {
  padding: 0;
  list-style: none;
}

.intro__role {
  grid-column: span 6;
  font-size: clamp(1.5rem, 2.6vw, 2.75rem);
  font-weight: 500;
  letter-spacing: -0.03em;
  line-height: 1.1;
}

.intro__focus {
  grid-column: span 3;
  color: var(--mute);
}

.intro__links {
  grid-column: span 3;
}

.intro__links li:first-child {
  overflow-wrap: anywhere;
}

/* Wide: role, focus, then place above the links. */
@media (min-width: 1024px) {
  .intro__role,
  .intro__focus {
    grid-row: span 2;
  }

  .intro__place {
    grid-column: span 3;
  }

  .intro__links {
    grid-column: 10 / -1;
  }
}

/* Narrow: role on its own line, the rest in two columns where they fit. */
@media (max-width: 1023px) {
  .intro__role {
    grid-column: 1 / -1;
  }

  .intro__focus {
    grid-column: 1 / span 6;
  }

  .intro__place,
  .intro__links {
    grid-column: 7 / -1;
  }

  .intro__focus {
    grid-row: span 2;
  }
}

@media (max-width: 599px) {
  .hero {
    justify-content: center;
  }

  .intro__focus,
  .intro__place,
  .intro__links {
    grid-column: 1 / -1;
    grid-row: auto;
  }
}

/* A tall screen: the name up where it is read, the links down where the thumb is. */
@media (max-width: 599px) and (orientation: portrait) {
  .hero {
    justify-content: space-between;
    padding-top: 14svh;
  }
}
</style>
