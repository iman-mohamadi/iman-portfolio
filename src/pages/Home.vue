<script setup>
import Reveal from '../components/ui/Reveal.vue'
import { useHead } from '@unhead/vue'
import HeroSection from '../components/home/HeroSection.vue'
import StatementSection from '../components/home/StatementSection.vue'
import ChapterScene from '../components/home/ChapterScene.vue'
import MoreWork from '../components/home/MoreWork.vue'
import ExperienceSection from '../components/home/ExperienceSection.vue'
import AiSection from '../components/home/AiSection.vue'
import SkillsSection from '../components/home/SkillsSection.vue'
import ContactSection from '../components/home/ContactSection.vue'
import { profile, projects, ui } from '../content/site.js'

const chapters = projects.filter((p) => p.chapter)

useHead({ title: `${profile.name}, ${profile.role}` })
</script>

<template>
  <HeroSection />
  <StatementSection />
  <section id="work">
    <Reveal class="work-title">{{ ui.headings.work }}</Reveal>
    <ChapterScene v-for="project in chapters" :key="project.slug" :project="project" />
  </section>
  <MoreWork />
  <ExperienceSection />
  <AiSection />
  <SkillsSection />
  <ContactSection />
</template>

<style scoped>
.work-title {
  padding: var(--header) var(--margin) 32px;
}
</style>
