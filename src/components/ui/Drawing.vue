<script setup>
const files = import.meta.glob('../../assets/illustrations/*.svg', { query: '?raw', import: 'default', eager: true })

// crop trims the empty sides of a drawing. Its background matches the field, so no edge shows.
const props = defineProps({ name: { type: String, required: true }, crop: { type: String, default: '' } })
const svg = () => {
  const source = files[`../../assets/illustrations/${props.name}.svg`]
  return props.crop ? source.replace(/viewBox="[^"]*"/, `viewBox="${props.crop}"`) : source
}
</script>

<template>
  <div class="drawing" :class="`drawing--${name}`" v-html="svg()"></div>
</template>
