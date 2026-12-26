// Boxes that look drawn: flat unlit faces and ink edges. Only ever imported with the stage.
import { BoxGeometry, EdgesGeometry, Group, Mesh, MeshBasicMaterial } from 'three'
import { LineMaterial } from 'three/addons/lines/LineMaterial.js'
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js'
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js'

export const COLOUR = { white: '#ffffff', field: '#efefef', shade: '#dcdcdc', ink: '#161616' }
export const STROKE = 2 // viewBox units, as in the drawings

// Edges are pulled this far toward the camera, so a box never hides half of its own line.
// Along the view direction that changes nothing on screen.
const LIFT = 2 / Math.sqrt(3)

// Line width follows the drawing's scale (set by the stage), never depth or the box's size.
export function inkLine(positions, units = STROKE) {
  const material = new LineMaterial({ color: COLOUR.ink })
  material.userData.units = units
  const line = new LineSegments2(new LineSegmentsGeometry().setPositions(positions), material)
  line.position.setScalar(LIFT)
  line.userData.lift = LIFT
  return line
}

// `size` is [width, height, depth]; `at` is the corner with the smallest x, y and z.
// Front faces +z (down and left on screen), right faces +x.
export function drawnBox({ size, at = [0, 0, 0], top = COLOUR.white, front = COLOUR.white, right = COLOUR.shade, stroke = STROKE }) {
  const geometry = new BoxGeometry(...size)
  const [t, f, r] = [top, front, right].map((color) => new MeshBasicMaterial({ color }))
  const faces = new Mesh(geometry, [r, r, t, t, f, f])
  const edges = new EdgesGeometry(geometry)
  const line = inkLine(edges.attributes.position.array, stroke)
  edges.dispose()

  const box = new Group()
  box.add(faces, line)
  box.position.set(at[0] + size[0] / 2, at[1] + size[1] / 2, at[2] + size[2] / 2)
  return box
}

// Gives a box made with size [1, 1, 1] a new size and place. Only the shape stretches:
// line width is set on screen, so nothing gets thicker.
export function resizeBox(box, size, at) {
  for (const part of box.children) part.scale.set(...size)
  box.position.set(at[0] + size[0] / 2, at[1] + size[1] / 2, at[2] + size[2] / 2)
}

// Frees everything under `root` on the graphics card.
export function dispose(root) {
  root.traverse((node) => {
    node.geometry?.dispose()
    for (const material of [node.material].flat()) {
      if (!material) continue
      for (const value of Object.values(material)) if (value?.isTexture) value.dispose()
      material.dispose()
    }
  })
}
