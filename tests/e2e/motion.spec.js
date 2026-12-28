import { test, expect } from '@playwright/test'
import { ui } from '../../src/content/site.js'

const running = (page) => page.evaluate(() => window.__motion?.())
const scrollY = (page) => page.evaluate(() => Math.round(window.scrollY))
const masks = (page) => page.locator('.reveal-line-mask')

// Lenis is up and the headings below the screen have been split.
async function settled(page) {
  await page.waitForFunction(() => window.__motion?.().lenis)
  await expect.poll(() => masks(page).count()).toBeGreaterThan(0)
}

// Gone back to: everything is shown as it was left, so nothing is split to reveal again.
async function returned(page) {
  await expect(page.locator('.hero')).toBeVisible()
  await page.waitForFunction(() => window.__motion?.().lenis)
  await expect(masks(page)).toHaveCount(0)
}

const follow = (page, href) => page.evaluate((href) => document.querySelector(`a[href="${href}"]`).click(), href)

test('visiting a case page five times leaves nothing behind', async ({ page }) => {
  await page.goto('/?debug=motion')
  await settled(page)

  // The 3D stage is one for the whole site and stays, so load it before counting.
  await follow(page, '/work/woodcoder')
  await expect(page.locator('.show .drawing')).toHaveClass(/is-3d/)
  await page.goBack()
  await returned(page)
  await page.waitForTimeout(500)

  const home = await running(page)
  expect(home.triggers).toBeGreaterThan(0)
  let project

  for (let visit = 1; visit <= 5; visit++) {
    await follow(page, '/work/woodcoder')
    await expect(page).toHaveURL(/woodcoder/)
    await settled(page)
    project ??= await running(page)
    expect(await running(page), `case page, visit ${visit}`).toEqual(project)

    await page.goBack()
    await returned(page)
    await expect.poll(() => running(page), `home, visit ${visit}`).toEqual(home)
  }
})

test('with reduced motion there is no Lenis and no heading is hidden', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/?debug=motion', { waitUntil: 'networkidle' })
  await page.evaluate(() => document.fonts.ready)

  expect(await running(page)).toMatchObject({ lenis: false, triggers: 0 })
  await expect(page.locator('html')).not.toHaveClass(/lenis/)
  await expect(masks(page)).toHaveCount(0)
  for (const heading of await page.locator('h1, h2, h3').all()) await expect(heading).toBeVisible()
})

test('headings reveal when scrolled to and end as plain text', async ({ page }) => {
  await page.goto('/?debug=motion')
  await settled(page)
  const height = await page.evaluate(() => document.documentElement.scrollHeight)
  for (let y = 0; y < height; y += 500) {
    await page.mouse.wheel(0, 500)
    await page.waitForTimeout(60)
  }
  await expect(masks(page)).toHaveCount(0, { timeout: 10_000 })
  await expect(page.getByRole('heading', { name: ui.headings.skills })).toBeVisible()
})

test('a heading is split again when the window is resized', async ({ page }) => {
  // Both widths are in the phone case, so only the re-split can change the line count.
  await page.setViewportSize({ width: 800, height: 700 })
  await page.goto('/?debug=motion')
  await settled(page)
  const lines = page.locator('.scene--3d-store .reveal-line')
  const wide = await lines.count()
  await page.setViewportSize({ width: 390, height: 700 })
  await expect.poll(() => lines.count()).toBeGreaterThan(wide)
})

test('wheel, keyboard and anchor links all scroll, and back returns to the same place', async ({ page }) => {
  await page.goto('/?debug=motion')
  await settled(page)
  const max = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)

  await page.mouse.wheel(0, 600)
  await expect.poll(() => scrollY(page)).toBe(600)

  await page.keyboard.press('End')
  await expect.poll(() => scrollY(page)).toBeGreaterThan(max - 2)
  await page.keyboard.press('Home')
  await expect.poll(() => scrollY(page)).toBe(0)

  // A key pressed while the wheel is still gliding wins.
  await page.mouse.wheel(0, 3000)
  await page.waitForTimeout(80)
  await page.keyboard.press('Home')
  await page.waitForTimeout(1500)
  expect(await scrollY(page)).toBe(0)

  const contact = page.getByRole('navigation').getByRole('link', { name: ui.nav.contact })
  const contactTop = () => page.evaluate(() => Math.abs(Math.round(document.getElementById('contact').getBoundingClientRect().top)))
  await contact.click()
  await expect.poll(contactTop).toBeLessThan(2)

  // The same link again, after scrolling away.
  await page.keyboard.press('Home')
  await expect.poll(() => scrollY(page)).toBe(0)
  await contact.click()
  await expect.poll(contactTop).toBeLessThan(2)

  // "Back to top" during a glide.
  await page.mouse.wheel(0, -400)
  await page.waitForTimeout(80)
  await follow(page, '#top')
  await page.waitForTimeout(1500)
  expect(await scrollY(page)).toBe(0)

  await page.mouse.wheel(0, 2000)
  await expect.poll(() => scrollY(page)).toBe(2000)
  await follow(page, '/work/woodcoder')
  await expect(page).toHaveURL(/woodcoder/)
  await expect.poll(() => scrollY(page)).toBe(0)
  await page.goBack()
  await expect.poll(() => scrollY(page)).toBe(2000)
})
