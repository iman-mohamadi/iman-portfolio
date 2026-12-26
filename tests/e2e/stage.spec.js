// The 3D stage on its own, through the harness page that Vite serves. No project uses it yet.
import { test, expect } from '@playwright/test'

const HARNESS = 'http://127.0.0.1:4340/tests/harness/stage.html'

const settle = (page) =>
  page.evaluate(() => new Promise((done) => setTimeout(() => requestAnimationFrame(() => requestAnimationFrame(done)), 250)))
const frames = (page) => page.evaluate(() => window.harness.stage.frames)

async function open(page, query = '') {
  await page.goto(HARNESS + query)
  await page.waitForFunction(() => window.harness.ready && window.harness.stage.frames > 0)
  await expect(page.locator('.drawing').first()).toHaveClass(/is-3d/)
}

test('Three.js is only downloaded once a drawing is about a screen away', async ({ page }) => {
  const loaded = []
  page.on('request', (request) => loaded.push(request.url()))
  const three = () => loaded.some((url) => /three/i.test(url.split('/').pop()))

  await page.goto(`${HARNESS}?above=4000`, { waitUntil: 'networkidle' })
  expect(three()).toBe(false)
  await expect(page.locator('canvas')).toHaveCount(0)

  await page.evaluate(() => window.scrollTo(0, 2800))
  await page.waitForFunction(() => window.harness.ready)
  expect(three()).toBe(true)
})

test('it renders when something changed, and otherwise not at all', async ({ page }) => {
  await open(page)
  await settle(page)
  const before = await frames(page)
  await settle(page)
  expect(await frames(page)).toBe(before)

  await page.evaluate(() => window.harness.view.invalidate())
  await settle(page)
  expect(await frames(page)).toBe(before + 1)
})

test('it does not render off screen or in a hidden tab', async ({ page }) => {
  await open(page)
  await page.evaluate(() => window.scrollTo(0, 2000))
  await settle(page)
  let before = await frames(page)
  await page.evaluate(() => window.harness.view.invalidate())
  await settle(page)
  expect(await frames(page)).toBe(before)

  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => true })
    window.scrollTo(0, 0)
  })
  await settle(page)
  before = await frames(page)
  await page.evaluate(() => window.harness.view.invalidate())
  await settle(page)
  expect(await frames(page)).toBe(before)

  await page.evaluate(() => {
    delete document.hidden
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await expect.poll(() => frames(page)).toBeGreaterThan(before)
})

test('the render sits on the drawing: same lines, same place', async ({ page }) => {
  await open(page)
  const clip = await page.locator('.drawing').boundingBox()
  const rendered = await page.screenshot({ clip })
  await page.evaluate(() => document.querySelector('.drawing').classList.remove('is-3d'))
  await page.evaluate(() => document.querySelector('canvas').remove())
  const drawn = await page.screenshot({ clip })

  // Share of the render's ink that has no ink of the drawing within a pixel of it.
  const stray = await page.evaluate(async (shots) => {
    const [gl, svg] = await Promise.all(
      shots.map(async (data) => {
        const image = new Image()
        image.src = `data:image/png;base64,${data}`
        await image.decode()
        const context = new OffscreenCanvas(image.width, image.height).getContext('2d')
        context.drawImage(image, 0, 0)
        return context.getImageData(0, 0, image.width, image.height)
      }),
    )
    const ink = (shot, x, y) => {
      const i = (y * shot.width + x) * 4
      return shot.data[i] < 110 && shot.data[i + 1] < 110
    }
    let total = 0
    let missed = 0
    for (let y = 1; y < gl.height - 1; y++) {
      for (let x = 1; x < gl.width - 1; x++) {
        if (!ink(gl, x, y)) continue
        total++
        let near = false
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) near ||= ink(svg, x + dx, y + dy)
        if (!near) missed++
      }
    }
    return total > 1000 ? missed / total : 1
  }, [rendered.toString('base64'), drawn.toString('base64')])
  expect(stray).toBeLessThan(0.01)
})

test('project() gives the screen box of an object', async ({ page }) => {
  await open(page)
  const { got, want } = await page.evaluate(() => {
    const { stage, view } = window.harness
    const to = document.querySelector('.drawing svg').getScreenCTM()
    // The cabinet's outline, in the drawing's own numbers.
    const [left, top, right, bottom] = [142.8, 30.5, 288, 196.8]
    return {
      got: stage.project(view.root.children[0].children[0]),
      want: { left: left * to.a + to.e, top: top * to.d + to.f, width: (right - left) * to.a, height: (bottom - top) * to.d },
    }
  })
  for (const key of Object.keys(want)) expect(Math.abs(got[key] - want[key]), key).toBeLessThan(1)
})

test('one canvas moves between drawings, and back', async ({ page }) => {
  await open(page)
  await page.evaluate(() => window.harness.second())
  await expect(page.locator('#second canvas')).toHaveCount(1)
  await expect(page.locator('canvas')).toHaveCount(1)
  await expect(page.locator('.drawing').first()).not.toHaveClass(/is-3d/)

  await page.evaluate(() => window.scrollTo(0, 500))
  await expect(page.locator('#second')).toHaveClass(/is-3d/)
  await page.evaluate(() => window.scrollTo(0, 0))
  await settle(page)
  await page.evaluate(() => window.scrollTo(0, 10))
  await expect(page.locator('canvas')).toHaveCount(1)
  await expect(page.locator('.is-3d')).toHaveCount(1)
})

test('it follows a resize', async ({ page }) => {
  await open(page)
  await page.evaluate(() => (document.querySelector('.drawing').style.width = '300px'))
  await expect.poll(() => page.locator('canvas').evaluate((c) => c.clientWidth)).toBe(300)
  await expect.poll(() => page.locator('canvas').evaluate((c) => c.width / c.clientWidth)).toBeLessThanOrEqual(2)
})

test('a lost WebGL context shows the drawing until it comes back', async ({ page }) => {
  await open(page)
  await page.evaluate(() => {
    window.lose = window.harness.stage.renderer.getContext().getExtension('WEBGL_lose_context')
    window.lose.loseContext()
  })
  await expect(page.locator('.drawing')).not.toHaveClass(/is-3d/)
  await expect(page.locator('.drawing > svg')).toBeVisible()

  await page.evaluate(() => window.lose.restoreContext())
  await expect(page.locator('.drawing')).toHaveClass(/is-3d/)
})

test('without WebGL the drawing simply stays', async ({ page }) => {
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.addInitScript(() => {
    const real = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
      return type.startsWith('webgl') ? null : real.call(this, type, ...rest)
    }
  })
  await page.goto(HARNESS, { waitUntil: 'networkidle' })
  await settle(page)
  await expect(page.locator('.drawing > svg')).toBeVisible()
  await expect(page.locator('canvas')).toHaveCount(0)
  expect(errors).toEqual([])
})

test('unmounting frees everything on the graphics card', async ({ page }) => {
  await open(page)
  const held = () => page.evaluate(() => ({ ...window.harness.stage.renderer.info.memory }))
  expect((await held()).geometries).toBeGreaterThan(0)
  await page.evaluate(() => window.harness.unmount())
  expect(await held()).toMatchObject({ geometries: 0, textures: 0 })
  await expect(page.locator('canvas')).toHaveCount(0)
  await expect(page.locator('.drawing > svg')).toBeVisible()
})
