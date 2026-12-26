// A page for testing the 3D stage with a box built from the Woodcoder drawing's own numbers.
// Never part of the site.
import drawing from '../../src/assets/illustrations/woodcoder.svg?raw'
import { fromDrawing } from '../../src/three/iso.js'
import { mountStage } from '../../src/three/mountStage.js'
import '../../src/styles/drawings.css'

const query = new URLSearchParams(location.search)
// The cabinet: front top left corner, and its three edge lengths in the drawing.
const A = { x: 142.8, y: 56.6 }
const SIZE = [115.47, 82.5, 52.2]

async function cabinet() {
  const { drawnBox } = await import('../../src/three/drawn.js')
  const { Group } = await import('three')
  const [width, height, depth] = SIZE
  const corner = fromDrawing(A.x, A.y, height)
  const group = new Group()
  group.add(drawnBox({ size: SIZE, at: [corner.x, 0, corner.z - depth] }))
  // Three drawer fronts, so line weight can be compared inside the outline too.
  for (let i = 0; i < 3; i++) {
    group.add(drawnBox({ size: [width - 7.6, 22.5, 0.02], at: [corner.x + 3.8, 3.5 + i * 26.3, corner.z] }))
  }
  return group
}

const app = document.getElementById('app')
document.body.style.cssText = 'margin:0;background:#efefef'
app.innerHTML = `
  <div style="height:${query.get('above') ?? 0}px"></div>
  <div style="display:flex;width:1000px">
    ${query.has('beside') ? `<div style="width:500px">${drawing}</div>` : ''}
    <div class="drawing" style="width:500px">${drawing}</div>
  </div>
  <div style="height:3000px"></div>`
for (const svg of app.querySelectorAll('svg')) svg.style.cssText = 'width:100%;height:auto'

const container = app.querySelector('.drawing')
window.harness = { ready: false }
window.harness.unmount = mountStage(container, cabinet, (view, stage) => {
  Object.assign(window.harness, { view, stage, ready: true })
})
// A second drawing further down, to check the one canvas moves between them.
window.harness.second = () => {
  const other = container.cloneNode(true)
  other.querySelector('canvas')?.remove()
  other.classList.remove('is-3d')
  other.id = 'second'
  other.style.marginTop = '100px'
  app.lastElementChild.prepend(other)
  return mountStage(other, cabinet)
}
