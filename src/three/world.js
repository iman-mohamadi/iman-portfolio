// The AI section's 3D world. It opens out of the dot over the whole screen, a camera flies
// through it as the page scrolls, and it closes back into the dot. Loaded when it is near.
import {
  BoxGeometry, BufferAttribute, BufferGeometry, CircleGeometry, DynamicDrawUsage, InstancedMesh, Matrix4, Mesh,
  MeshBasicMaterial, PerspectiveCamera, Points, Scene, ShaderMaterial, Vector3, WebGLRenderer,
} from 'three'
import { duration, ease, gsap } from '../motion/index.js'
import { dispose, inkLine } from './drawn.js'
import { actsAt, along, cameraAt, HALF, LINES, mix, ROUTE, span, swarm, TICK, TOWERS, towerAt } from '../scenes/world.js'

const VERTEX = `
  attribute vec3 drift, floorAt, built;
  attribute float seed, loose;
  uniform float gather, climb, scan, reveal, time, pointSize;
  varying float fade;

  float own(float k) { return smoothstep(0.0, 1.0, clamp((k - seed * 0.4) / 0.6, 0.0, 1.0)); }

  void main() {
    float a = seed * 6.2831 + time;
    vec3 p = mix(drift + vec3(sin(a), cos(a * 0.7), sin(a * 1.3)) * 2.0, floorAt, own(gather));
    float up = own(climb);
    p = mix(p, built, up);
    p.y += sin(up * 3.1416) * 6.0 * seed + sin(a * 2.0) * 0.12; // they arc up to their places
    float tested = smoothstep(0.0, 1.0, clamp((scan - built.x) / 4.0, 0.0, 1.0));
    p.y -= loose * tested * (14.0 + seed * 20.0); // what fails falls away
    p.y = mix(p.y, 3.0 + seed * 0.3, reveal * (1.0 - loose));
    fade = 1.0 - loose * tested;
    vec4 seen = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * seen;
    gl_PointSize = pointSize * clamp(60.0 / -seen.z, 0.4, 3.0);
  }
`
const FRAGMENT = `
  varying float fade;
  void main() {
    if (fade < 0.01 || length(gl_PointCoord - 0.5) > 0.5) discard;
    gl_FragColor = vec4(1.0, 1.0, 1.0, fade);
  }
`

// The twelve edges of a box of the given size standing on the ground.
function edges(into, x, z, side, height) {
  const h = side / 2
  const c = [[x - h, z - h], [x + h, z - h], [x + h, z + h], [x - h, z + h]]
  for (let i = 0; i < 4; i++) {
    const [ax, az] = c[i]
    const [bx, bz] = c[(i + 1) % 4]
    into.push(ax, 0, az, bx, 0, bz, ax, height, az, bx, height, bz, ax, 0, az, ax, height, az)
  }
}

export default function mount(section) {
  const phone = window.matchMedia('(max-width: 833.98px)').matches
  let renderer
  try {
    renderer = new WebGLRenderer({ antialias: true })
  } catch {
    return null // no WebGL: the caller puts the plain section back
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, phone ? 1.5 : 2))
  renderer.setClearColor('#161616')

  const stage = section.querySelector('.ai__stage')
  const stop = section.querySelector('[data-station="ai"]')
  const sentences = [...section.querySelectorAll('.sentence')]
  const points = [...section.querySelectorAll('li')]

  // The words inside the world are a picture of the ones underneath, so they are not read twice.
  const world = document.createElement('div')
  world.className = 'world'
  world.setAttribute('aria-hidden', 'true')
  const caption = document.createElement('div')
  caption.className = 'world__caption'
  const title = caption.appendChild(document.createElement('p'))
  const text = caption.appendChild(document.createElement('p'))
  world.append(renderer.domElement, caption)
  stage.append(world)

  const scene = new Scene()
  const camera = new PerspectiveCamera(40, 1, 0.5, 1000)

  // Towers: black boxes with white edges until the test passes them, then white with ink edges.
  const box = new BoxGeometry(1, 1, 1).translate(0, 0.5, 0)
  const towers = (colours) => {
    const [right, top, front] = colours.map((color) => new MeshBasicMaterial({ color, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }))
    const mesh = new InstancedMesh(box, [right, right, top, top, front, front], TOWERS.length)
    mesh.instanceMatrix.setUsage(DynamicDrawUsage)
    mesh.frustumCulled = false
    return mesh
  }
  const line = (positions, colour, width) => {
    const drawn = inkLine(positions, width)
    drawn.material.color.set(colour)
    drawn.material.linewidth = width
    drawn.position.setScalar(0)
    drawn.frustumCulled = false
    return drawn
  }
  const none = new Float32Array(TOWERS.length * 72)
  const dark = towers(['#242424', '#303030', '#1b1b1b'])
  const lit = towers(['#c4c4c4', '#ffffff', '#e4e4e4'])
  const whiteEdges = line(none.slice(), '#ffffff', 1.6) // a line keeps the array it is given
  const inkEdges = line(none.slice(), '#161616', 1.4)
  const grid = line(new Float32Array(LINES.flat()), '#6a6a6a', 1.2)
  // The test itself: a frame standing across the city.
  const gate = line(new Float32Array([0, 0, -HALF, 0, 12, -HALF, 0, 12, -HALF, 0, 12, HALF, 0, 12, HALF, 0, 0, HALF, 0, 0, HALF, 0, 0, -HALF]), '#ffffff', 3)

  const data = swarm(phone ? 2500 : 7000)
  const geometry = new BufferGeometry()
  for (const [name, array, size] of [['position', data.drift, 3], ['drift', data.drift, 3], ['floorAt', data.floor, 3], ['built', data.built, 3], ['seed', data.seed, 1], ['loose', data.loose, 1]]) {
    geometry.setAttribute(name, new BufferAttribute(array, size))
  }
  const uniforms = Object.fromEntries(['gather', 'climb', 'scan', 'reveal', 'time', 'pointSize'].map((n) => [n, { value: 0 }]))
  uniforms.pointSize.value = (phone ? 1.8 : 2.2) * renderer.getPixelRatio()
  const dust = new Points(geometry, new ShaderMaterial({ vertexShader: VERTEX, fragmentShader: FRAGMENT, uniforms, transparent: true, depthWrite: false }))
  dust.frustumCulled = false

  // The one orange thing: always the same size on screen, always in front.
  const dot = new Mesh(new CircleGeometry(0.5, 40), new MeshBasicMaterial({ color: '#ff4b12', depthTest: false }))
  dot.renderOrder = 2
  scene.add(grid, dark, lit, whiteEdges, inkEdges, gate, dust, dot)

  let width = 0
  let height = 0
  let shown = -2
  const matrix = new Matrix4()
  const target = new Vector3()
  const home = new Vector3()
  const look = { x: 0 }
  const lean = gsap.quickTo(look, 'x', { duration: duration.move, ease: ease.move })

  function fit() {
    ;({ clientWidth: width, clientHeight: height } = stage)
    renderer.setSize(width, height)
    camera.aspect = width / height
    // The city stands clear of the words: to their right, or above them on a tall screen.
    if (camera.aspect > 1) camera.setViewOffset(width, height, -width * 0.14, 0, width, height)
    else camera.setViewOffset(width, height, 0, height * 0.08, width, height)
    for (const part of [grid, whiteEdges, inkEdges, gate]) part.material.resolution.set(width, height)
  }

  function say(i) {
    if (i === shown) return
    shown = i
    caption.style.visibility = i < 0 ? 'hidden' : 'visible'
    if (i < 0) return
    title.textContent = sentences[i].textContent.trim().replace(/\.?$/, '.')
    text.textContent = points[i]?.textContent ?? ''
    gsap.fromTo(caption.children, { yPercent: 40, opacity: 0 }, { yPercent: 0, opacity: 1, duration: duration.move, ease: ease.move, stagger: 0.07, overwrite: true })
  }

  function draw(p, time) {
    const acts = actsAt(p)

    // The world is a circle opening from the full stop.
    const area = stage.getBoundingClientRect()
    const at = stop.getBoundingClientRect()
    const x = at.left + at.width / 2 - area.left
    const y = at.top + at.height / 2 - area.top
    const radius = acts.open * (Math.hypot(Math.max(x, width - x), Math.max(y, height - y)) + 2)
    world.style.visibility = acts.open > 0 ? 'visible' : 'hidden'
    world.style.clipPath = `circle(${radius}px at ${x}px ${y}px)`
    // The header turns with it.
    world.classList.toggle('is-inverted', radius > Math.hypot(width / 2 - x, y))
    say(acts.open > 0.6 ? acts.sentence : -1)
    if (!acts.open) return

    const shot = cameraAt(p)
    // A tall screen stands further back, so the city still fits across it.
    const back = Math.max(1, 1.05 / camera.aspect)
    target.fromArray(shot.look)
    camera.position.fromArray(shot.at).sub(target).multiplyScalar(back).add(target)
    // Less drift from overhead, where a step sideways would spin the whole picture.
    camera.position.x += (look.x * 3 + Math.sin(time * 0.35) * 0.8) * Math.min(1, Math.abs(shot.at[2]) / 30)
    camera.lookAt(target)
    camera.updateMatrixWorld()

    const white = []
    const ink = []
    TOWERS.forEach((tower, i) => {
      const { height: tall, passed } = towerAt(tower, acts)
      for (const [mesh, on] of [[dark, !passed], [lit, passed]]) {
        const k = on && tall > 0.05 ? 1 : 0
        matrix.makeScale(tower.side * k, tall * k, tower.side * k).setPosition(tower.x, 0, tower.z)
        mesh.setMatrixAt(i, matrix)
      }
      edges(passed ? ink : white, tower.x, tower.z, tower.side, tall > 0.05 ? tall : 0)
    })
    dark.instanceMatrix.needsUpdate = lit.instanceMatrix.needsUpdate = true
    for (const [part, list] of [[whiteEdges, white], [inkEdges, ink]]) {
      const stored = part.geometry.attributes.instanceStart.data
      stored.array.fill(0)
      stored.array.set(list)
      stored.needsUpdate = true
      part.visible = list.length > 0 && acts.build > 0
    }
    grid.geometry.instanceCount = Math.ceil(acts.lines * LINES.length)
    gate.position.x = acts.scan
    gate.visible = acts.scan > -HALF - 1.9 && acts.scan < HALF + 5

    Object.assign(uniforms.gather, { value: acts.gather })
    uniforms.climb.value = acts.climb
    uniforms.scan.value = acts.scan
    uniforms.reveal.value = acts.reveal
    uniforms.time.value = time

    // The dot: along the plan, above the building, with the test, down the tick.
    const lerp = (a, b, k) => a.map((v, i) => mix(v, b[i], k))
    const [rx, rz] = along(ROUTE, acts.route)
    const [tx, tz] = along(TICK, span(p, 0.84, 0.92))
    let place = [rx, 0.6, rz]
    place = lerp(place, [Math.cos(p * 40) * 9, 12, Math.sin(p * 40) * 9], span(p, 0.36, 0.44))
    place = lerp(place, [acts.scan, 13.4, 0], span(p, 0.6, 0.66))
    place = lerp(place, [tx, 4.5, tz], span(p, 0.8, 0.85))
    dot.position.fromArray(place)
    // At both ends it sits exactly on the full stop.
    const away = Math.min(span(p, 0.08, 0.18), 1 - span(p, 0.92, 0.98))
    home.set((x / width) * 2 - 1, 1 - (y / height) * 2, 0.5).unproject(camera).sub(camera.position).normalize()
    home.multiplyScalar(camera.position.distanceTo(target)).add(camera.position)
    dot.position.lerp(home, 1 - away)
    const perPixel = (2 * camera.position.distanceTo(dot.position) * Math.tan((camera.fov * Math.PI) / 360)) / height
    dot.scale.setScalar(mix(at.width, 22, away) * perPixel)
    dot.quaternion.copy(camera.quaternion)
    // Once the page's dot has left the full stop, the world has none.
    dot.visible = away > 0 || stop.style.visibility !== 'hidden'

    renderer.render(scene, camera)
  }

  let near = false
  let last = -1
  function tick(time) {
    if (!near || document.hidden) return
    // It opens while the section is still arriving and closes as it goes.
    const box = section.getBoundingClientRect()
    const p = Math.min(1, Math.max(0, (window.innerHeight * 0.5 - box.top) / (box.height - window.innerHeight * 0.25)))
    // Off the screen and unchanged, there is nothing to redraw.
    if (p === last && (p === 0 || p === 1)) return
    last = p
    draw(p, time)
  }

  const resizes = new ResizeObserver(() => {
    fit()
    last = -1
  })
  resizes.observe(stage)
  const sight = new IntersectionObserver(([entry]) => (near = entry.isIntersecting))
  sight.observe(section)
  const point = (event) => event.pointerType === 'mouse' && lean((event.clientX / window.innerWidth) * 2 - 1)
  window.addEventListener('pointermove', point)
  fit()
  gsap.ticker.add(tick)

  return () => {
    gsap.ticker.remove(tick)
    gsap.killTweensOf([look, ...caption.children])
    window.removeEventListener('pointermove', point)
    resizes.disconnect()
    sight.disconnect()
    scene.add(dark, lit) // shared box, disposed once with everything else
    dispose(scene)
    renderer.dispose()
    renderer.forceContextLoss()
    world.remove()
  }
}
