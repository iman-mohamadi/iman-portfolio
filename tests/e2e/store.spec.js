import { test, expect } from '@playwright/test'
import { ui } from '../../src/content/site.js'

const scene = '.scene--3d-store'
const store = `${scene} .store`

const wait = (page, ms = 400) => page.waitForTimeout(ms)
const scrollTo = async (page, y, ms) => {
  await page.evaluate((y) => window.scrollTo(0, y), Math.round(y))
  await wait(page, ms)
}
const sceneTop = (page) =>
  page.evaluate((s) => {
    const el = document.querySelector(s)
    const box = el.parentElement.classList.contains('pin-spacer') ? el.parentElement : el
    return Math.round(box.getBoundingClientRect().top + scrollY)
  }, scene)

// What is orange in the scene right now.
const orange = (page) =>
  page.evaluate((s) => {
    const root = document.querySelector(s)
    const shown = (el) => {
      for (let node = el; node && node !== root; node = node.parentElement) {
        const style = getComputedStyle(node)
        if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) < 0.05) return false
      }
      return true
    }
    return [...root.querySelectorAll('.morph, .seed')].filter(shown).map((el) => el.getAttribute('class'))
  }, store)
// The outline of the orange shape against the outline of the garment under it, on screen.
const gapToGarment = (page) =>
  page.evaluate((s) => {
    const svg = document.querySelector(`${s} svg`)
    const fill = [...svg.querySelectorAll('.morph')].find((p) => p.style.display !== 'none').getBoundingClientRect()
    const outlines = [...svg.querySelectorAll('.hanger path.line:nth-child(1)')]
    return Math.min(
      ...outlines.map((p) => {
        const o = p.getBoundingClientRect()
        return Math.abs(o.x - fill.x) + Math.abs(o.y - fill.y) + Math.abs(o.width - fill.width)
      }),
    )
  }, store)
const tilt = (page, item) =>
  page.locator(`${store} [data-item="${item}"]`).evaluate((g) => Number(/rotate\(([-\d.e]+)\)/.exec(g.getAttribute('transform'))?.[1] ?? 0))
const chosen = (page) => page.getByRole('slider', { name: ui.rail.label }).getAttribute('aria-valuetext')

async function open(page) {
  await page.addInitScript(() => sessionStorage.setItem('intro', '1'))
  await page.goto('/', { waitUntil: 'networkidle' })
  await page.evaluate(() => document.fonts.ready)
}
// Scroll into the pinned scene, at `p` of its 120vh.
async function pinned(page, p) {
  await open(page)
  const height = page.viewportSize().height
  const top = await sceneTop(page)
  await scrollTo(page, top + height * 1.2 * p)
  return (next, ms) => scrollTo(page, top + height * 1.2 * next, ms)
}
async function drag(page, by) {
  const box = await page.locator(store).boundingBox()
  const x = box.x + box.width / 2
  const y = box.y + box.height / 2
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + by, y, { steps: 8 })
}

for (const [width, height] of [[1024, 768], [1280, 640], [1440, 900]]) {
  test(`the pinned scene fits the screen at ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await pinned(page, 0.5)
    const box = await page.locator(scene).boundingBox()
    expect(Math.abs(box.y)).toBeLessThan(1)
    expect(box.height).toBeLessThanOrEqual(height + 1)
  })
}

test('the dot lands on the middle hanger and becomes the T-shirt, then turns back', async ({ page }) => {
  const to = await pinned(page, 0.08)
  await expect(page.locator('.dot')).toBeHidden()
  expect(await orange(page)).toEqual(['seed'])
  await to(0.4)
  await expect.poll(() => orange(page)).toEqual(['morph'])
  await wait(page, 1500)
  expect(await gapToGarment(page)).toBeLessThan(6)
  await to(0.99)
  await expect.poll(() => orange(page)).toEqual(['seed'])
})

test('dragging brings another garment to the middle, and it swings', async ({ page }) => {
  await pinned(page, 0.4)
  await wait(page, 2000)
  expect(await chosen(page)).toBe(ui.rail.items[1])
  const scale = await page.locator(`${store} svg`).evaluate((svg) => svg.getScreenCTM().a)
  await drag(page, -130 * scale)
  expect(Math.abs(await tilt(page, 2))).toBeGreaterThan(0.3)
  expect(await orange(page)).toEqual(['morph']) // still only one
  await wait(page, 200) // held still: no flick
  await page.mouse.up()
  await expect.poll(() => chosen(page)).toBe(ui.rail.items[2])
  await wait(page, 2500)
  expect(await gapToGarment(page)).toBeLessThan(6)
})

test('the rail works from the keyboard', async ({ page }) => {
  await pinned(page, 0.4)
  const slider = page.getByRole('slider', { name: ui.rail.label })
  await slider.focus()
  await page.keyboard.press('ArrowRight')
  await expect.poll(() => chosen(page)).toBe(ui.rail.items[2])
  await page.keyboard.press('Home')
  await expect.poll(() => chosen(page)).toBe(ui.rail.items[0])
})

test('the last item goes to one shopper only, in under two seconds, and comes back', async ({ page }) => {
  const to = await pinned(page, 0.4)
  await to(0.62, 0)
  // After the take, before it all fades.
  await wait(page, 1400)
  expect(await orange(page)).toEqual([])
  await wait(page, 900)
  for (const part of ['.first', '.second', '.cross']) await expect(page.locator(`${store} ${part}`)).toHaveCSS('opacity', '0')
  // Scrolling back puts it on the hanger again.
  await to(0.4)
  await expect.poll(() => orange(page)).toEqual(['morph'])
})

test('with reduced motion nothing swings or sells, and the rail still moves', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await open(page)
  await page.locator(store).scrollIntoViewIfNeeded()
  expect(await orange(page)).toEqual(['morph'])
  await page.getByRole('slider', { name: ui.rail.label }).focus()
  await page.keyboard.press('ArrowRight')
  expect(await chosen(page)).toBe(ui.rail.items[2])
  expect(await tilt(page, 2)).toBe(0)
  await expect(page.locator(`${store} .first`)).toHaveAttribute('opacity', '0')
})

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })

  test('nothing pins, the shirt forms once, and swiping up still scrolls', async ({ page }) => {
    await open(page)
    const seed = await page.locator(`${store} .seed`).evaluate((el) => el.getBoundingClientRect().top + scrollY)
    await scrollTo(page, seed - 844 * 0.45)
    await expect.poll(() => orange(page), { timeout: 8000 }).toContain('morph')
    await expect(page.locator(`${scene} .pin-spacer`)).toHaveCount(0)
    await expect(page.locator(store)).toHaveCSS('touch-action', 'pan-y')
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
  })
})
