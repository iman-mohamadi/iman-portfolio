import { test, expect } from '@playwright/test'
import { ui } from '../../src/content/site.js'

const scene = '.scene--woodcoder'
const wood = `${scene} .wood`

const wait = (page, ms = 400) => page.waitForTimeout(ms)
const scrollTo = async (page, y) => {
  await page.evaluate((y) => window.scrollTo(0, y), Math.round(y))
  await wait(page)
}
// Where the handle sits along the dimension line, in drawing units from the smallest size.
const along = (page) =>
  page.locator(`${wood} circle[data-dot]`).evaluate((c) => {
    const x = new DOMMatrix(getComputedStyle(c).transform).m41
    return Math.round((265.4 + x - 224.9) / Math.cos(Math.PI / 6)) || 0 // never -0
  })

async function open(page) {
  await page.addInitScript(() => sessionStorage.setItem('intro', '1'))
  await page.goto('/', { waitUntil: 'networkidle' })
  await page.evaluate(() => document.fonts.ready)
  return page.evaluate((s) => Math.round(document.querySelector(s).getBoundingClientRect().top + scrollY), scene)
}
// Scroll into the pinned scene, at `p` of its 150vh.
async function pinned(page, p) {
  const top = await open(page)
  const height = page.viewportSize().height
  await scrollTo(page, top - height / 2)
  await expect(page.locator(wood)).toHaveClass(/is-ready/)
  await scrollTo(page, top + height * 1.5 * p)
  return (next) => scrollTo(page, top + height * 1.5 * next)
}

test('the section pins for one and a half screens', async ({ page }) => {
  const to = await pinned(page, 0.05)
  const at = () => page.locator(scene).evaluate((s) => Math.round(s.getBoundingClientRect().top))
  expect(await at()).toBe(0)
  await to(0.95)
  expect(await at()).toBe(0)
  await to(1.3)
  expect(await at()).toBeLessThan(-200)
})

test('it draws itself, and the dot lands as the handle', async ({ page }) => {
  const to = await pinned(page, -0.3)
  await expect(page.locator(wood)).toHaveClass(/is-sketching/)
  await expect(page.locator(`${wood} circle[data-dot]`)).toBeHidden()
  await to(0.25)
  await expect(page.locator(wood)).toHaveClass(/is-live/)
  await expect(page.locator(`${wood} circle[data-dot]`)).toBeVisible()
  await expect(page.locator('.dot')).toBeHidden()
  expect(await along(page)).toBe(0)
})

test('becoming 3D changes nothing you can see', async ({ page }) => {
  await pinned(page, 0.25)
  await page.mouse.move(2, 2)
  const art = page.locator(`${wood} .drawing`)
  const rendered = await art.screenshot()
  await page.locator(wood).evaluate((el) => el.classList.remove('is-live'))
  const drawnShot = await art.screenshot()
  const different = await page.evaluate(async (shots) => {
    const [a, b] = await Promise.all(
      shots.map(async (data) => {
        const image = new Image()
        image.src = `data:image/png;base64,${data}`
        await image.decode()
        const context = new OffscreenCanvas(image.width, image.height).getContext('2d')
        context.drawImage(image, 0, 0)
        return context.getImageData(0, 0, image.width, image.height).data
      }),
    )
    let count = 0
    // Clearly different pixels only: the two renderers smooth edges differently.
    for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) > 120) count++
    return count / (a.length / 4)
  }, [rendered.toString('base64'), drawnShot.toString('base64')])
  expect(different).toBeLessThan(0.001)
})

test('scrolling stretches the unit, and scrolling back shrinks it', async ({ page }) => {
  const to = await pinned(page, 0.25)
  const slider = page.getByRole('slider', { name: ui.resize.label })
  await expect(slider).toHaveAttribute('aria-valuetext', `3 ${ui.resize.drawers}`)
  await to(0.95)
  await expect.poll(() => along(page)).toBe(47)
  await expect(slider).toHaveAttribute('aria-valuetext', `6 ${ui.resize.drawers}`)
  await to(0.25)
  await expect.poll(() => along(page)).toBe(0)
})

test('dragging wins over scrolling, then settles on a size', async ({ page }) => {
  const to = await pinned(page, 0.25)
  const grip = await page.locator(`${wood} .wood__grip`).boundingBox()
  expect(grip.width).toBeGreaterThanOrEqual(48)
  const x = grip.x + grip.width / 2
  const y = grip.y + grip.height / 2
  await page.mouse.move(x, y)
  await page.mouse.down()
  // 35 drawing units along the line, a little short of the third size.
  const scale = await page.locator(`${wood} svg`).evaluate((svg) => svg.getScreenCTM().a)
  await page.mouse.move(x + 33 * scale * 0.866, y + 33 * scale * 0.5, { steps: 4 })
  const held = await along(page)
  expect(held).toBeGreaterThan(30)

  await to(0.6)
  expect(await along(page)).toBe(held)
  await page.mouse.up()
  await expect.poll(() => along(page)).toBe(31) // the third of 0, 16, 31, 47
  await wait(page, 600)
  expect(await along(page)).toBe(31)
})

test('the slider works from the keyboard, with a focus ring', async ({ page }) => {
  await pinned(page, 0.25)
  const slider = page.getByRole('slider', { name: ui.resize.label })
  await slider.focus()
  await page.keyboard.press('ArrowRight')
  await expect.poll(() => along(page)).toBe(16)
  await page.keyboard.press('End')
  await expect.poll(() => along(page)).toBe(47)
  await page.keyboard.press('Home')
  await expect.poll(() => along(page)).toBe(0)
  await expect(page.locator(`${wood} .wood__grip`)).not.toHaveCSS('box-shadow', 'none')
})

test('a drawer slides open under the pointer and closes again', async ({ page }) => {
  await pinned(page, 0.25)
  const art = page.locator(`${wood} .drawing`)
  await page.mouse.move(2, 2)
  const closed = await art.screenshot()
  // The middle of the middle drawer, in the drawing's own numbers.
  const at = await page.locator(`${wood} svg`).evaluate((svg) => {
    const m = svg.getScreenCTM()
    return { x: 192.75 * m.a + m.e, y: 126.8 * m.d + m.f }
  })
  await page.mouse.move(at.x, at.y)
  await wait(page)
  expect((await art.screenshot()).equals(closed)).toBe(false)
  await page.mouse.move(2, 2)
  await wait(page)
  expect((await art.screenshot()).equals(closed)).toBe(true)
})

for (const [width, height] of [[834, 600], [1024, 768], [1280, 640], [1440, 900], [2560, 1300], [390, 844], [834, 1194]]) {
  test(`the words and the drawing never overlap at ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await open(page)
    await page.locator(scene).scrollIntoViewIfNeeded()
    const hits = await page.evaluate((s) => {
      const root = document.querySelector(s)
      // The inked part of the drawing at its widest, not its empty corners.
      const inked = [...root.querySelectorAll('svg polygon, svg line:not(.sketch line), svg circle')].map((e) => e.getBoundingClientRect())
      const words = [...root.querySelectorAll('.scene__name, .scene__info p, .scene__info a')].map((e) => {
        const range = document.createRange()
        range.selectNodeContents(e)
        return [e.textContent, range.getBoundingClientRect()]
      })
      return words
        .filter(([, w]) => inked.some((d) => w.left < d.right && w.right > d.left && w.top < d.bottom && w.bottom > d.top))
        .map(([text]) => text)
    }, scene)
    expect(hits).toEqual([])
  })
}

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })

  test('nothing pins, it plays once to six drawers, and a tap opens a drawer', async ({ page }) => {
    const top = await open(page)
    await scrollTo(page, top - 100)
    await expect(page.locator(wood)).toHaveClass(/is-live/, { timeout: 8000 })
    await expect.poll(() => along(page), { timeout: 8000 }).toBe(47)
    await expect(page.locator('.pin-spacer')).toHaveCount(0)
    await expect(page.locator(`${wood} .wood__grip`)).toHaveCSS('touch-action', 'pan-y')

    const art = page.locator(`${wood} .drawing`)
    const closed = await art.screenshot()
    const at = await page.locator(`${wood} svg`).evaluate((svg) => {
      const m = svg.getScreenCTM()
      return { x: 170 * m.a + m.e, y: 113.6 * m.d + m.f }
    })
    await page.touchscreen.tap(at.x, at.y)
    await wait(page)
    expect((await art.screenshot()).equals(closed)).toBe(false)
  })
})

test('with reduced motion nothing pins and the handle still works', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const top = await open(page)
  await scrollTo(page, top)
  await expect(page.locator(wood)).toHaveClass(/is-ready/)
  await expect(page.locator('.pin-spacer')).toHaveCount(0)
  await expect(page.locator(wood)).not.toHaveClass(/is-sketching/)
  await page.getByRole('slider', { name: ui.resize.label }).focus()
  await page.keyboard.press('End')
  expect(await along(page)).toBe(47)
})
