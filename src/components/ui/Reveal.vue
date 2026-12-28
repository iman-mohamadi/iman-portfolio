<script setup>
// A heading that slides up line by line from a mask. It is plain visible text until
// this runs, and only headings still below the screen are ever hidden.
import { ref } from 'vue'
import { duration, ease, gsap, SplitText, stagger, visit } from '../../motion/index.js'
import { useMotion } from '../../motion/useMotion.js'

defineProps({ as: { type: String, default: 'h2' } })
const el = ref(null)

useMotion(({ reduced }, context) => {
  if (reduced || visit.returning) return
  let cancelled = false

  document.fonts.ready.then(() => {
    if (cancelled || el.value.getBoundingClientRect().top < window.innerHeight) return
    context.add(() => {
      SplitText.create(el.value, {
        type: 'lines',
        mask: 'lines',
        linesClass: 'reveal-line',
        autoSplit: true, // splits again when the width changes
        onSplit: (split) =>
          gsap.from(split.lines, {
            yPercent: 130,
            duration: duration.move,
            ease: ease.move,
            stagger,
            scrollTrigger: { trigger: el.value, start: 'top 90%', once: true },
            onComplete: () => split.revert(), // back to untouched text
          }),
      })
    })
  })

  return () => {
    cancelled = true
  }
})
</script>

<template>
  <component :is="as" ref="el"><slot /></component>
</template>
