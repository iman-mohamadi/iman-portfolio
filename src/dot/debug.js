// ?debug=dot: outlines every station, draws the path and prints the current hop.
import { dotAt } from './dotAt.js'

const SVG = 'http://www.w3.org/2000/svg'
const COLOUR = '#0057ff'

export function createDebug() {
  const layer = document.createElementNS(SVG, 'svg')
  layer.dataset.dotDebug = ''
  layer.setAttribute('aria-hidden', 'true')
  layer.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:20'
  const label = document.createElement('pre')
  label.dataset.dotDebug = ''
  label.style.cssText = `position:fixed;left:8px;bottom:8px;z-index:21;padding:8px;background:#fff;color:${COLOUR};font:12px/1.4 monospace`
  document.body.append(layer, label)

  const shape = (name, attributes) => {
    const node = document.createElementNS(SVG, name)
    for (const [key, value] of Object.entries({ fill: 'none', stroke: COLOUR, ...attributes })) node.setAttribute(key, value)
    return node
  }

  return {
    draw({ hops, rects, state, view }) {
      const nodes = Object.entries(rects).flatMap(([id, { x, y, size }]) => {
        const name = shape('text', { x: x + size / 2 + 8, y, fill: COLOUR, stroke: 'none', 'font-size': 12 })
        name.textContent = id
        return [shape('rect', { x: x - size / 2 - 2, y: y - size / 2 - 2, width: size + 4, height: size + 4 }), name]
      })
      // The path as it would be flown with the boxes where they are now.
      for (const hop of hops) {
        const points = Array.from({ length: 41 }, (_, i) => {
          const at = hop.start + ((hop.end - hop.start) * (i || 0.001)) / 40.001
          const point = dotAt([hop], at, rects)
          return point && !point.at ? `${point.x},${point.y}` : ''
        })
        nodes.push(shape('polyline', { points: points.join(' '), 'stroke-dasharray': '4 4' }))
      }
      layer.replaceChildren(...nodes)

      const current = state?.at
        ? `resting on ${state.at}`
        : state
          ? `hop ${state.from} -> ${state.to}\nprogress ${state.p.toFixed(3)}`
          : 'no stations'
      label.textContent = [current, `scroll ${Math.round(view.scrollY)}`, ...hops.map((h) => `${h.from} -> ${h.to}: ${Math.round(h.start)}-${Math.round(h.end)}`)].join('\n')
    },
    destroy() {
      layer.remove()
      label.remove()
    },
  }
}
