import { chapterSlugs } from '../scripts/routes.js'
import Home from './pages/Home.vue'
import Project from './pages/Project.vue'
import NotFound from './pages/NotFound.vue'
import { scroll } from './motion/index.js'

export const routes = [
  { path: '/', component: Home },
  // Only real slugs match, so any other address falls through to the 404 page.
  { path: `/work/:slug(${chapterSlugs.join('|')})`, component: Project },
  { path: '/:pathMatch(.*)*', component: NotFound },
]

export function scrollBehavior(to, _from, saved) {
  scroll.lenis?.reset() // or leftover momentum would drag the new page
  if (saved) return saved
  return to.hash ? { el: to.hash } : { top: 0 }
}
