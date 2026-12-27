<script setup>
// The drawing of one chapter, alive. `settled` is the case page: the scene is already finished,
// so there is no scroll choreography, only the interaction.
import Drawing from '../ui/Drawing.vue'
import HotelyarArt from './HotelyarArt.vue'
import RayaArt from './RayaArt.vue'
import StoreArt from './StoreArt.vue'
import CityArt from './CityArt.vue'
import WoodcoderArt from './WoodcoderArt.vue'
import { crops } from '../ui/crops.js'

defineProps({ slug: { type: String, required: true }, settled: Boolean })

const arts = { woodcoder: WoodcoderArt, hotelyar: HotelyarArt, 'raya-ui': RayaArt, '3d-store': StoreArt, '3d-city': CityArt }
</script>

<template>
  <component :is="arts[slug]" v-if="arts[slug]" :settled="settled" />
  <Drawing v-else :name="slug" :crop="crops[slug]" />
</template>
