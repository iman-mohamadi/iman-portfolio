import { test, expect } from '@playwright/test'
import { projects } from '../../src/content/site.js'

const scene = '.scene--3d-city'
const city = `${scene} .city`
const { drive } = projects.find((p) => p.slug === '3d-city')

const wait = (page, ms = 500) => page.waitForTimeout(ms)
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

async function open(page) {
  await page.addInitScript(() => sessionStorage.setItem('intro', '1'))
  await page.goto('/', { waitUntil: 'networkidle' })
  await page.evaluate(() => document.fonts.ready)
}
// Scroll into the pinned scene, at `p` of its 160vh.
async function pinned(page, p) {
  await open(page)
  const height = page.viewportSize().height
  await scrollTo(page, (await sceneTop(page)) - height, 1200)
  const top = await sceneTop(page)
  const to = (next, ms) => scrollTo(page, top + height * 1.6 * next, ms)
  await to(p, 1000)
  return to
}
// How many orange pixels the scene is showing.
async function orange(page) {
  const png = (await page.locator(city).screenshot()).toString('base64')
  return page.evaluate(async (png) => {
    const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${png}`)).blob())
    const context = new OffscreenCanvas(image.width, image.height).getContext('2d')
    context.drawImage(image, 0, 0)
    const { data } = context.getImageData(0, 0, image.width, image.height)
    let count = 0
    for (let i = 0; i < data.length; i += 4) if (data[i] > 200 && data[i + 1] > 40 && data[i + 1] < 110 && data[i + 2] < 60) count++
    return count
  }, png)
}

test('the full city is a link, and nothing of it loads here', async ({ page }) => {
  const asked = []
  page.on('request', (request) => asked.push(new URL(request.url()).host))
  await pinned(page, 0.5)
  await expect(page.getByRole('link', { name: drive.label })).toHaveAttribute('href', drive.url)
  expect(asked).not.toContain(new URL(drive.url).host)
})

test('the dot becomes the car, drives, and leaves as the dot', async ({ page }) => {
  const to = await pinned(page, 0.08)
  const marker = page.locator(`${city} .city__marker`)
  await expect(page.locator(`${city} canvas`)).toHaveCount(1)
  await expect(page.locator('.dot')).toBeHidden()
  await expect(marker).toHaveCSS('opacity', '1')
  await to(0.3)
  await expect(marker).toHaveCSS('opacity', '0')
  expect(await orange(page)).toBeGreaterThan(100)
  const before = await page.locator(city).screenshot()
  await to(0.55)
  expect((await page.locator(city).screenshot()).equals(before)).toBe(false)
  await to(0.97)
  await expect(marker).toHaveCSS('opacity', '1')
  // Few enough draw calls for the whole city.
  const calls = Number(await page.locator(`${city} .drawing`).getAttribute('data-draw-calls'))
  expect(calls).toBeGreaterThan(0)
  expect(calls).toBeLessThanOrEqual(10)
})

test('the pointer only nudges the view', async ({ page }) => {
  await pinned(page, 0.5)
  await expect(page.locator(`${city}.is-ready`)).toHaveCount(1)
  const shot = () => page.locator(city).screenshot()
  const { width, height } = page.viewportSize()
  await page.mouse.move(10, height / 2)
  await wait(page, 1500)
  const left = await shot()
  await page.mouse.move(width - 10, height / 2)
  await wait(page, 1500)
  expect((await shot()).equals(left)).toBe(false)
})

for (const [width, height] of [[1024, 768], [1280, 640]]) {
  test(`the pinned scene fits the screen at ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await pinned(page, 0.5)
    const box = await page.locator(scene).boundingBox()
    expect(Math.abs(box.y)).toBeLessThan(1)
    expect(box.height).toBeLessThanOrEqual(height + 1)
  })
}

test('with reduced motion the finished drawing shows, car and all', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await open(page)
  await page.locator(city).scrollIntoViewIfNeeded()
  await wait(page)
  await expect(page.locator(`${city} canvas`)).toHaveCount(0)
  await expect(page.locator(`${city} [data-part="car"]`)).toHaveCSS('opacity', '1')
  expect(await orange(page)).toBeGreaterThan(100)
})

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })

  test('nothing pins and the drive plays once by itself', async ({ page }) => {
    await open(page)
    await scrollTo(page, (await sceneTop(page)) - 800, 1200)
    await scrollTo(page, (await sceneTop(page)) + 100, 500)
    await expect(page.locator(`${scene} .pin-spacer`)).toHaveCount(0)
    await expect(page.locator(`${city} canvas`)).toHaveCount(1)
    const marker = page.locator(`${city} .city__marker`)
    await expect(marker).toHaveCSS('opacity', '0', { timeout: 6000 })
    await expect(marker).toHaveCSS('opacity', '1', { timeout: 10000 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
  })
})
