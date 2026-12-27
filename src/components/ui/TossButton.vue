<script setup>
// The keyboard's way to throw the dot. Hidden until it has focus, and only there when the dot is.
import { ref } from 'vue'
import { useMotion } from '../../motion/useMotion.js'
import { ui } from '../../content/site.js'

const there = ref(false)
useMotion(({ reduced }) => {
  there.value = !reduced
})
const toss = () => window.dispatchEvent(new Event('dot:toss'))
</script>

<template>
  <button v-if="there" type="button" class="toss" @click="toss">{{ ui.toss }}</button>
</template>

<style scoped>
.toss {
  margin-top: 16px;
  padding: 8px 16px;
  border: 2px solid currentColor;
  border-radius: 999px;
  background: none;
  cursor: pointer;
}

.toss:not(:focus-visible) {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: 0;
  padding: 0;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}
</style>
