// The city in 3D. Imported only when the scene is near: see CityArt.vue.
// Few draw calls: all blocks are one instanced mesh, all windows another, all their edges one line.
import {
  BoxGeometry, BufferAttribute, CircleGeometry, Color, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, PlaneGeometry, Vector3,
} from 'three'
import { COLOUR, inkLine } from './drawn.js'
import { BUILDINGS, CAR, CENTRE, GROUND, litAt, PARK, ROADS, WINDOW, WINDOWS } from '../scenes/city.js'

// A box from (0, 0, 0) to (1, 1, 1) with its faces painted in the vertices, so one material does.
function paintedBox(top, front, right) {
  const geometry = new BoxGeometry(1, 1, 1).translate(0.5, 0.5, 0.5)
  const colours = new Float32Array(24 * 3)
  const faces = [right, right, top, top, front, front] // +x, -x, +y, -y, +z, -z
  faces.forEach((hex, face) => {
    const colour = new Color(hex)
    for (let v = 0; v < 4; v++) colour.toArray(colours, (face * 4 + v) * 3)
  })
  geometry.setAttribute('color', new BufferAttribute(colours, 3))
  return geometry
}

// The twelve edges of a box, pushed into `out` as line segments.
function edges(out, { x, y = 0, z, width, height, depth }) {
  const at = (i, j, k) => [x + i * width, y + j * height, z + k * depth]
  for (let a = 0; a < 2; a++) {
    for (let b = 0; b < 2; b++) {
      out.push(...at(0, a, b), ...at(1, a, b), ...at(a, 0, b), ...at(a, 1, b), ...at(a, b, 0), ...at(a, b, 1))
    }
  }
}

const slab = (mesh, matrix, i, { x, y = 0, z, width, height, depth }) => {
  matrix.makeScale(width, Math.max(height, 0.001), depth).setPosition(x, y, z)
  mesh.setMatrixAt(i, matrix)
}

export function buildCity() {
  const matrix = new Matrix4()
  const flat = () => new MeshBasicMaterial({ vertexColors: true })
  const group = new Group()
  const inner = new Group() // everything, placed around the city's centre so it can turn there
  inner.position.set(-CENTRE.x, 0, -CENTRE.z)
  group.add(inner)

  // Ground and park, which never change.
  const ground = { x: GROUND.x[0], y: -0.05, z: GROUND.z[0], width: GROUND.x[1] - GROUND.x[0], height: 0.04, depth: GROUND.z[1] - GROUND.z[0] }
  const base = new InstancedMesh(paintedBox(COLOUR.white, COLOUR.white, COLOUR.white), flat(), 1)
  slab(base, matrix, 0, ground)
  const park = new InstancedMesh(paintedBox(COLOUR.field, '#dedede', '#f4f4f4'), flat(), 1)
  slab(park, matrix, 0, PARK)

  const dashes = []
  for (const [x1, z1, x2, z2] of ROADS) {
    const length = Math.hypot(x2 - x1, z2 - z1)
    for (let s = 0; s < length; s += 14) {
      const point = (d) => [x1 + ((x2 - x1) * d) / length, 0.05, z1 + ((z2 - z1) * d) / length]
      dashes.push(...point(s), ...point(Math.min(s + 7, length)))
    }
  }
  const road = inkLine(new Float32Array(dashes))
  road.material.color.set('#c9c9c9')

  const still = []
  edges(still, ground)
  edges(still, PARK)
  const stem = [PARK.x + PARK.width / 2, PARK.height, PARK.z + PARK.depth / 2]
  still.push(...stem, stem[0], stem[1] + 29, stem[2])
  const outline = inkLine(new Float32Array(still))

  // The tree's round crown, turned to face the camera.
  const crown = new Group()
  crown.position.set(stem[0], stem[1] + 33, stem[2])
  crown.lookAt(crown.position.clone().add(new Vector3(1, 1, 1)))
  const ring = []
  for (let i = 0; i < 32; i++) {
    for (const k of [i, i + 1]) ring.push(Math.cos((k / 16) * Math.PI) * 13, Math.sin((k / 16) * Math.PI) * 13, 0)
  }
  const disc = new Mesh(new CircleGeometry(13, 32), new MeshBasicMaterial({ color: COLOUR.white }))
  const rim = inkLine(new Float32Array(ring))
  rim.position.set(0, 0, 0)
  crown.add(disc, rim)

  // Blocks and windows.
  const blocks = new InstancedMesh(paintedBox(COLOUR.white, COLOUR.ink, COLOUR.shade), flat(), BUILDINGS.length)
  const blockLines = []
  for (const b of BUILDINGS) edges(blockLines, b)
  const lines = inkLine(new Float32Array(blockLines))

  const panes = new InstancedMesh(new PlaneGeometry(1, 1).translate(0.5, 0.5, 0), new MeshBasicMaterial(), WINDOWS.length)
  const lit = new Color(COLOUR.white)
  const dim = new Color('#3a3a3a')

  // The car, facing +x, standing on the origin.
  const car = new Group()
  const body = new InstancedMesh(paintedBox('#ff4b12', '#ff4b12', '#d93a08'), flat(), 1)
  slab(body, matrix, 0, { x: -18, y: 0, z: -8.8, width: 36, height: 7.4, depth: 17.6 })
  const cabin = new InstancedMesh(paintedBox(COLOUR.white, COLOUR.white, COLOUR.shade), flat(), 1)
  slab(cabin, matrix, 0, { x: -10.8, y: 7.4, z: -7.1, width: 17.4, height: 6.6, depth: 14.2 })
  const carLines = []
  edges(carLines, { x: -18, z: -8.8, width: 36, height: 7.4, depth: 17.6 })
  edges(carLines, { x: -10.8, y: 7.4, z: -7.1, width: 17.4, height: 6.6, depth: 14.2 })
  car.add(body, cabin, inkLine(new Float32Array(carLines), 1.7))
  car.rotation.order = 'YXZ' // turn first, then lean about its own length

  inner.add(base, park, road, outline, crown, blocks, lines, panes, car)
  // Instances move, so a bounding box worked out once would be wrong.
  group.traverse((node) => (node.frustumCulled = false))

  return {
    group,
    // `rise` is a height share per block; `pose` is the car's, or null when it is not there.
    update({ rise, drive, pose, size = 1, yaw = 0, follow = { x: 0, z: 0 } }) {
      const now = []
      BUILDINGS.forEach((b, i) => {
        const block = { ...b, height: b.height * rise[i] }
        slab(blocks, matrix, i, block)
        edges(now, block)
      })
      blocks.instanceMatrix.needsUpdate = true
      const stored = lines.geometry.attributes.instanceStart.data
      stored.array.set(now)
      stored.needsUpdate = true

      WINDOWS.forEach((w, i) => {
        const k = Math.max(rise[w.building], 0)
        const shown = k > 0.05
        matrix.makeScale(shown ? WINDOW.width : 0, WINDOW.height * k, 1).setPosition(w.x, w.y * k, w.z + 0.1)
        panes.setMatrixAt(i, matrix)
        panes.setColorAt(i, litAt(i, drive) ? lit : dim)
      })
      panes.instanceMatrix.needsUpdate = true
      panes.instanceColor.needsUpdate = true

      car.visible = Boolean(pose)
      if (pose) {
        car.position.set(pose.x, 0, pose.z)
        car.rotation.set(pose.lean, pose.heading, 0)
        car.scale.setScalar(CAR.scale * size)
      }
      group.rotation.y = yaw
      group.position.set(CENTRE.x + follow.x, 0, CENTRE.z + follow.z)
    },
  }
}
