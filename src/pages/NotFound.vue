<script setup>
import { useHead } from '@unhead/vue'
import { notFound, profile } from '../content/site.js'

useHead({ title: `${notFound.title}, ${profile.name}` })
</script>

<template>
  <div class="page">
    <h1>{{ notFound.title }}</h1>
    <p><RouterLink to="/">{{ notFound.link }}</RouterLink></p>
  </div>
</template>
