import { test, expect } from '@playwright/test'
import { projects } from '../../src/content/site.js'

const names = projects.filter((p) => !p.chapter).map((p) => p.name)
const wait = (page, ms = 500) => page.waitForTimeout(ms)

async function open(page) {
  await page.addInitScript(() => sessionStorage.setItem('intro', '1'))
  await page.goto('/', { waitUntil: 'networkidle' })
  await page.evaluate(() => document.fonts.ready)
}
// Puts tile `i` so its drawing is in the upper middle of the screen.
async function show(page, i = 0) {
  const top = await page.locator('.more .tile').nth(i).evaluate((el) => el.getBoundingClientRect().top + scrollY)
  const { height } = page.viewportSize()
  await page.evaluate((y) => window.scrollTo(0, y), top - height * 0.35)
  await wait(page, 1200)
}
// Which things are orange: tiles by number, plus the marker while it jumps.
const orange = (page) =>
  page.evaluate(() => [
    ...[...document.querySelectorAll('.more .tile')].flatMap((tile, i) => (tile.classList.contains('is-orange') ? [i] : [])),
    ...(getComputedStyle(document.querySelector('.more__marker')).opacity === '1' ? ['marker'] : []),
  ])
// The drawing as it stands: enough to tell whether a loop has come back to it.
const posed = (page, i) =>
  page.locator('.more .tile__art').nth(i).evaluate((art) =>
    // A winner that is not showing is not part of the picture; nor is the group the badge pops in.
    [...art.querySelectorAll('svg *:not(g):not([opacity="0"])')].map((el) => {
      const box = el.getBoundingClientRect()
      return [box.x, box.y, box.width, box.height].map(Math.round).join()
    }),
  )

test('each tile is one link named after its project', async ({ page }) => {
  await open(page)
  for (const name of names) {
    const tile = page.locator('.more .tile', { hasText: name })
    await expect(tile.getByRole('link')).toHaveCount(1)
    await expect(tile.getByRole('link', { name })).toHaveCount(1)
  }
  await show(page)
  // A click anywhere on the tile reaches the link, marker or not.
  const art = await page.locator('.more .tile__art').first().boundingBox()
  const hit = await page.evaluate(([x, y]) => document.elementFromPoint(x, y).closest('a')?.textContent, [art.x + art.width / 2, art.y + art.height / 2])
  expect(hit).toBe(names[0])
})

test('the dot rests in the first tile and follows the pointer and the keyboard', async ({ page }) => {
  await open(page)
  await show(page)
  await expect(page.locator('.dot')).toBeHidden()
  expect(await orange(page)).toEqual([0])
  await page.locator('.more .tile').nth(1).hover()
  await expect.poll(() => orange(page)).toEqual([1])
  await page.getByRole('link', { name: names[2] }).focus()
  await expect.poll(() => orange(page)).toEqual([2])
})

test('racing across the tiles never leaves it stuck or doubled', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 1200 }) // all four on screen
  await open(page)
  await show(page, 0)
  const tiles = page.locator('.more .tile')
  const points = []
  for (let i = 0; i < 4; i++) {
    const box = await tiles.nth(i).boundingBox()
    points.push([box.x + box.width / 2, box.y + 40])
  }
  for (const i of [1, 2, 3, 0, 1, 3, 2, 0, 3]) {
    await page.mouse.move(...points[i])
    await wait(page, 40)
    expect((await orange(page)).length).toBe(1)
  }
  await expect.poll(() => orange(page)).toEqual([3])
})

test('every loop ends on the drawing it started from', async ({ page }) => {
  await open(page)
  for (let i = 0; i < 4; i++) {
    await show(page, i)
    await page.mouse.move(2, 2)
    const before = await posed(page, i)
    await page.locator('.more .tile').nth(i).hover({ position: { x: 100, y: 60 } })
    await wait(page, 500)
    expect(await posed(page, i)).not.toEqual(before)
    await expect.poll(() => posed(page, i), { timeout: 5000 }).toEqual(before)
  }
})

test('two tiles by two on a desktop', async ({ page }) => {
  for (const width of [1024, 1280]) {
    await page.setViewportSize({ width, height: 800 })
    await open(page)
    const boxes = await page.locator('.more .tile').evaluateAll((tiles) => tiles.map((t) => [t.offsetLeft, t.offsetTop]))
    expect(new Set(boxes.map(([x]) => x)).size).toBe(2)
    expect(new Set(boxes.map(([, y]) => y)).size).toBe(2)
  }
})

test('with reduced motion the orange still follows, at once', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await open(page)
  await show(page)
  expect(await orange(page)).toEqual([0])
  await page.locator('.more .tile').nth(1).hover()
  expect(await orange(page)).toEqual([1])
})

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })

  test('the dot goes to whichever tile is being read', async ({ page }) => {
    await open(page)
    for (let i = 0; i < 4; i++) {
      await show(page, i)
      await expect.poll(() => orange(page)).toEqual([i])
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
  })
})
