import { test, expect } from '@playwright/test'
import { ui } from '../../src/content/site.js'

const scene = '.scene--hotelyar'
const hotel = `${scene} .hotel`

const wait = (page, ms = 400) => page.waitForTimeout(ms)
const scrollTo = async (page, y) => {
  await page.evaluate((y) => window.scrollTo(0, y), Math.round(y))
  await wait(page)
}
const sceneTop = (page) =>
  page.evaluate((s) => {
    const el = document.querySelector(s)
    const box = el.parentElement.classList.contains('pin-spacer') ? el.parentElement : el
    return Math.round(box.getBoundingClientRect().top + scrollY)
  }, scene)
// The booked nights, as "floor:night".
const booked = (page) =>
  page.locator(`${hotel} [aria-selected="true"]`).evaluateAll((cells) => cells.map((c) => c.dataset.cell))
const rangeWidth = (page) => page.locator(`${hotel} clipPath rect`).evaluate((r) => Math.round(Number(r.getAttribute('width'))))
const at = (page, x, y) =>
  page.locator(`${hotel} .layer`).evaluate((svg, [x, y]) => {
    const m = svg.getScreenCTM()
    return [x * m.a + m.e, y * m.d + m.f]
  }, [x, y])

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
  return (next) => scrollTo(page, top + height * 1.2 * next)
}

test('the page turns to night from the ground up, and the words follow', async ({ page }) => {
  await open(page)
  const top = await sceneTop(page)
  const height = page.viewportSize().height
  const ink = () => page.locator(scene).evaluate((s) => parseFloat(s.style.getPropertyValue('--ink-top')) / s.offsetHeight)
  await scrollTo(page, top - height)
  expect(await ink()).toBe(1)
  await scrollTo(page, top - height * 0.3)
  expect(await ink()).toBeGreaterThan(0)
  expect(await ink()).toBeLessThan(1)
  await scrollTo(page, top)
  expect(await ink()).toBe(0)
  await expect(page.locator(`${scene} .scene__info`)).toHaveCSS('mix-blend-mode', 'difference')
})

test('the dot lands as one night, stretches to four, and draws back', async ({ page }) => {
  const to = await pinned(page, 0.17)
  await expect(page.locator(`${hotel} [data-station]`)).toBeVisible()
  await expect(page.locator('.dot')).toBeHidden()
  expect(await rangeWidth(page)).toBe(26)
  await to(0.7)
  await expect.poll(() => rangeWidth(page)).toBe(134)
  expect(await booked(page)).toEqual(['1-2', '1-3', '1-4', '1-5'])
  await to(1)
  await expect.poll(() => rangeWidth(page)).toBe(26)
})

test('dragging chooses nights on any floor, and the scroll leaves them alone', async ({ page }) => {
  const to = await pinned(page, 0.65)
  await page.mouse.move(...(await at(page, 136, 143)))
  await page.mouse.down()
  await page.mouse.move(...(await at(page, 272, 150)), { steps: 5 })
  await page.mouse.up()
  expect(await booked(page)).toEqual(['2-1', '2-2', '2-3', '2-4', '2-5'])
  await expect.poll(() => rangeWidth(page)).toBe(168)
  await to(0.7)
  expect(await booked(page)).toHaveLength(5)
  expect(await rangeWidth(page)).toBe(168)
})

test('the windows are a keyboard grid: arrows move, Shift selects', async ({ page }) => {
  await pinned(page, 0.65)
  const grid = page.getByRole('grid', { name: ui.booking.label })
  await expect(grid.getByRole('gridcell')).toHaveCount(32)
  // One tab stop for the whole grid.
  await expect(grid.locator('[tabindex="0"]')).toHaveCount(1)

  await grid.locator('[tabindex="0"]').focus()
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('ArrowRight')
  await expect(grid.locator(':focus')).toHaveAccessibleName(`${ui.booking.floor} 2, ${ui.booking.night} 4`)
  expect(await booked(page)).toEqual(['1-2', '1-3', '1-4', '1-5']) // moving selects nothing

  await page.keyboard.press('Enter')
  expect(await booked(page)).toEqual(['2-3'])
  await page.keyboard.press('Shift+ArrowRight')
  await page.keyboard.press('Shift+ArrowRight')
  expect(await booked(page)).toEqual(['2-3', '2-4', '2-5'])
  await page.keyboard.press('Shift+ArrowLeft')
  expect(await booked(page)).toEqual(['2-3', '2-4'])
})

for (const [width, height] of [[834, 600], [1280, 640], [1440, 900], [2560, 1300], [390, 844], [834, 1194]]) {
  test(`the words and the hotel never overlap at ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await open(page)
    const hits = await page.evaluate((s) => {
      const root = document.querySelector(s)
      const building = root.querySelector('.drawing rect[width="288"]').getBoundingClientRect()
      return [...root.querySelectorAll('.scene__name, .scene__info p, .scene__info a')]
        .filter((e) => {
          const range = document.createRange()
          range.selectNode(e.firstChild) // the words seen: a hidden project name may follow them
          const w = range.getBoundingClientRect()
          return w.left < building.right && w.right > building.left && w.top < building.bottom && w.bottom > building.top
        })
        .map((e) => e.textContent)
    }, scene)
    expect(hits).toEqual([])
  })
}

test('with reduced motion the night is already there, booked and usable', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await open(page)
  await expect(page.locator(scene)).not.toHaveClass(/is-turning/)
  await expect(page.locator(scene)).toHaveCSS('background-color', 'rgb(22, 22, 22)')
  expect(await rangeWidth(page)).toBe(134)
  await page.locator(`${hotel} [data-cell="0-0"]`).click()
  expect(await booked(page)).toEqual(['0-0'])
})

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })

  test('nothing pins, a tap books a night, and swiping up still scrolls', async ({ page }) => {
    await open(page)
    await scrollTo(page, (await sceneTop(page)) + 100)
    await wait(page, 2200)
    await expect(page.locator(`${scene} .pin-spacer`)).toHaveCount(0)
    await expect(page.locator(`${hotel} .layer`)).toHaveCSS('touch-action', 'pan-y')
    await page.touchscreen.tap(...(await at(page, 102, 63)))
    expect(await booked(page)).toEqual(['0-0'])
  })
})
