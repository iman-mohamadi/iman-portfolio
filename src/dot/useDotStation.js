import { onBeforeUnmount, onMounted, unref } from 'vue'
import { stations } from './stations.js'

// Registers a place the dot can become. `el` is the real element (or a ref to it) and
// should be a circle when the dot lands on it; it changes shape itself afterwards.
export function useDotStation({ id, el, order, onArrive, onLeave, arrive, leave, arc, bow, grab, ink }) {
  let station

  onMounted(() => {
    const node = typeof el === 'function' ? el() : unref(el)
    station = { id, el: node.$el ?? node, order, onArrive, onLeave, arrive, leave, arc, bow, grab, ink }
    stations.add(station)
  })

  onBeforeUnmount(() => {
    station.el.style.visibility = ''
    stations.delete(station)
  })
}
