<script setup>
// The next project's drawing. The dot travels to it and turns into the drawing's orange part.
import { onBeforeUnmount, onMounted, ref } from 'vue'
import Drawing from '../ui/Drawing.vue'
import { crops } from '../ui/crops.js'
import { useDotStation } from '../../dot/useDotStation.js'
import { useMotion } from '../../motion/useMotion.js'

const props = defineProps({ slug: { type: String, required: true } })

const root = ref(null)
const marker = ref(null)
let resizes

// A circle over the middle of the orange part, as wide as that part is thin.
function place() {
  const target = root.value.querySelector('[data-dot]')
  if (!target) return
  const part = target.getBoundingClientRect()
  const box = root.value.getBoundingClientRect()
  const size = Math.min(part.width, part.height)
  Object.assign(marker.value.style, {
    width: `${size}px`,
    height: `${size}px`,
    transform: `translate(${part.left - box.left + (part.width - size) / 2}px, ${part.top - box.top + (part.height - size) / 2}px)`,
  })
}

useDotStation({
  id: 'next',
  el: marker,
  order: 20,
  onArrive: () => root.value.classList.remove('is-waiting'),
  onLeave: () => root.value.classList.add('is-waiting'),
})

onMounted(() => {
  resizes = new ResizeObserver(place)
  resizes.observe(root.value)
})

useMotion(({ reduced }) => {
  if (reduced) return
  root.value.classList.add('is-moving', 'is-waiting')
  return () => root.value.classList.remove('is-moving', 'is-waiting')
})

onBeforeUnmount(() => resizes.disconnect())
</script>

<template>
  <div ref="root" class="preview">
    <Drawing :name="props.slug" :crop="crops[props.slug]" />
    <span ref="marker" class="preview__marker" data-station="next" aria-hidden="true"></span>
  </div>
</template>

<style scoped>
.preview {
  position: relative;
}

.preview__marker {
  position: absolute;
  top: 0;
  left: 0;
  border-radius: 50%;
  background: var(--accent);
  opacity: 0;
  pointer-events: none;
}

/* The orange part is not there until the dot is; then the dot turns into it. */
.preview.is-moving :deep([data-dot]) {
  transition: opacity 0.25s;
}

.preview.is-waiting :deep([data-dot]) {
  opacity: 0;
  transition: none;
}

.preview.is-waiting .preview__marker {
  opacity: 1;
}

.preview.is-moving:not(.is-waiting) .preview__marker {
  transition: opacity 0.25s;
}
</style>
