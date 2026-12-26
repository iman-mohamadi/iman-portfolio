<script setup>
import { ref } from 'vue'

defineProps({ station: { type: String, default: null } })

const stop = ref(null)
defineExpose({ element: () => stop.value })
</script>

<template>
  <span class="sr-only">.</span><span ref="stop" class="stop" :data-station="station" aria-hidden="true"></span>
</template>

<style scoped>
.stop {
  display: inline-block;
  width: 0.165em;
  height: 0.165em;
  margin-left: 0.07em;
  border-radius: 50%;
  background: var(--accent);
}
</style>
