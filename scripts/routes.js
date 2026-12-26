import { projects } from '../src/content/site.js'

// Every page that is prerendered, tested and screenshotted.
export const chapterSlugs = projects.filter((p) => p.chapter).map((p) => p.slug)
export const pagePaths = ['/', ...chapterSlugs.map((slug) => `/work/${slug}`), '/404']
