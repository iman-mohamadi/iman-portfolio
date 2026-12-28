import { chapterSlugs } from '../scripts/routes.js'
import Home from './pages/Home.vue'
import Project from './pages/Project.vue'
import NotFound from './pages/NotFound.vue'
import { glide, scroll } from './motion/index.js'

export const routes = [
  { path: '/', component: Home },
  // Only real slugs match, so any other address falls through to the 404 page.
  { path: `/work/:slug(${chapterSlugs.join('|')})`, component: Project },
  { path: '/:pathMatch(.*)*', component: NotFound },
]

export function scrollBehavior(to, from, saved) {
  scroll.lenis?.reset() // or leftover momentum would drag the new page
  if (saved) return saved
  // Within the page: travel there. A new page starts where it was asked to.
  if (scroll.lenis && to.hash && to.path === from.path) {
    glide(to.hash)
    return false
  }
  return to.hash ? { el: to.hash } : { top: 0 }
}
