import { onBeforeUnmount, onMounted } from 'vue'
import { gsap, media, setupMotion } from './index.js'

// callback({ desktop, phone, reduced }, context) runs again when the case changes,
// and everything it made is reverted then and on unmount.
export function useMotion(callback) {
  let matchMedia

  onMounted(() => {
    setupMotion()
    matchMedia = gsap.matchMedia()
    matchMedia.add(media, (context) => callback(context.conditions, context))
  })

  onBeforeUnmount(() => matchMedia?.revert())
}
