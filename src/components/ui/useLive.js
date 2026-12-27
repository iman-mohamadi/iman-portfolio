// False in the prerendered page: a control that needs JavaScript waits for this, so no dead
// button is ever offered.
import { onMounted, ref } from 'vue'

export function useLive() {
  const live = ref(false)
  onMounted(() => (live.value = true))
  return live
}
