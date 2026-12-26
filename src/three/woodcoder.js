// The drawer unit in 3D. Imported only when the scene is near: see WoodcoderArt.vue.
import { Group } from 'three'
import { COLOUR, drawnBox, inkLine, resizeBox } from './drawn.js'
import { CORNER, DEPTH, DRAWER, HANDLE, HEIGHT, PULL } from '../scenes/woodcoder.js'

const TRAY = 22

export function buildWoodcoder() {
  const front = CORNER.z
  const group = new Group()
  const frame = drawnBox({ size: [1, 1, 1] })
  group.add(frame)

  const drawers = Array.from({ length: 6 }, () => {
    const drawer = new Group()
    const panel = drawnBox({ size: [1, 1, 1] })
    const tray = drawnBox({ size: [1, 1, 1], top: COLOUR.field })
    const handle = inkLine([-HANDLE / 2, 0, 0, HANDLE / 2, 0, 0], 4)
    drawer.add(tray, panel, handle)
    group.add(drawer)
    return { drawer, panel, tray, handle }
  })

  return {
    group,
    // `layout` from drawersAt(width); `open` is 0 to 1 for each drawer.
    update(width, layout, open) {
      resizeBox(frame, [width, HEIGHT, DEPTH], [CORNER.x, 0, front - DEPTH])
      drawers.forEach(({ drawer, panel, tray, handle }, i) => {
        const d = layout[i]
        drawer.visible = d.shown
        const out = d.out + open[i] * PULL
        resizeBox(panel, [d.width, DRAWER, 0.02], [d.x, d.y, front + out])
        // Closed, the tray is inside the unit; hidden so its lines cannot show through.
        tray.visible = out > 0.05
        resizeBox(tray, [d.width - 6, DRAWER - 7, TRAY], [d.x + 3, d.y + 2, front + out - TRAY])
        handle.position.x = d.x + d.width / 2 + handle.userData.lift
        handle.position.y = d.y + DRAWER - 10.6 + handle.userData.lift
        handle.position.z = front + out + 0.02 + handle.userData.lift
      })
    },
  }
}
