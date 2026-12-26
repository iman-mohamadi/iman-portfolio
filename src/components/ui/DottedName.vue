<script setup>
// A word in separate letters, its last "i" drawn as a dotless ı plus a separate dot.
// Decorative: pair it with real text. `plain` leaves every letter as it is.
import { ref } from 'vue'

const props = defineProps({
  text: { type: String, required: true },
  plain: { type: Boolean, default: false },
  origin: { type: Number, default: 0 }, // column the intro ripples out from
  station: { type: String, default: null },
})

const at = props.plain ? -1 : props.text.lastIndexOf('i')
const letters = [...props.text]

const dot = ref(null)
// Inside v-for a template ref would be an array, so the element is set directly.
const setDot = (node) => (dot.value = node)
defineExpose({ element: () => dot.value })
</script>

<template>
  <span aria-hidden="true"><template v-for="(letter, i) in letters" :key="i"><template v-if="letter === ' '">{{ ' ' }}</template><span v-else class="ch" :class="{ 'dotted-i': i === at }" :style="{ '--d': Math.abs(origin - i) }"><span class="ch__mask"><span class="ch__in">{{ i === at ? 'ı' : letter }}</span></span><span v-if="i === at" :ref="setDot" class="dotted-i__dot" :data-station="station"></span></span></template></span>
</template>

<style scoped>
.ch,
.ch__mask,
.ch__in {
  display: inline-block;
}

.dotted-i {
  position: relative;
}

/* Measured from the real "i" at weight 600: centre 0.1115em right of the pen, 0.6925em above the baseline.
   The letter box is one line high, so the top is measured from the line box. */
.dotted-i__dot {
  position: absolute;
  top: 0.029em;
  left: 0.039em;
  width: 0.145em;
  height: 0.145em;
  border-radius: 50%;
  background: var(--dot, var(--accent));
}
</style>
