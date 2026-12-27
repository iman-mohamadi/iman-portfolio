// Plan step 19: axe in every state, the whole page by keyboard, zoom, and no JavaScript.
import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { projects, ui } from '../../src/content/site.js'
import { pagePaths } from '../../scripts/routes.js'

const STATES = {
  'reduced motion': { reducedMotion: 'reduce' },
  '200% zoom': { viewport: { width: 640, height: 360 } },
  '400% zoom': { viewport: { width: 320, height: 256 } },
  'forced colours': { forcedColors: 'active' },
}

async function walk(page) {
  const height = await page.evaluate(() => document.documentElement.scrollHeight)
  const step = await page.evaluate(() => window.innerHeight)
  for (let y = 0; y < height; y += step) {
    await page.evaluate((y) => window.scrollTo(0, y), y)
    await page.waitForTimeout(40)
  }
}

for (const [name, use] of Object.entries(STATES)) {
  test.describe(name, () => {
    test.use(use)
    for (const path of pagePaths) {
      test(`${path} passes axe and never scrolls sideways`, async ({ page }) => {
        await page.goto(path)
        await page.waitForLoadState('networkidle')
        await walk(page)
        await page.waitForTimeout(1500) // let what plays once finish
        expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0)
        const axe = new AxeBuilder({ page })
        // axe reads the authored colours, not the ones forced over them.
        if (name === 'forced colours') axe.disableRules('color-contrast')
        expect((await axe.analyze()).violations).toEqual([])
      })
    }
  })
}

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false })
  for (const path of pagePaths) {
    test(`${path} is complete, with no control that does nothing`, async ({ page }) => {
      await page.goto(path)
      await expect(page.locator('h1')).toHaveCount(1)
      await expect(page.locator('button:not(:disabled), [tabindex="0"]:not(:disabled), input[type="range"].sr-only')).toHaveCount(0)
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0)
    })
  }
})

// Tabs through the page and notes anything focused that cannot be seen.
async function tabThrough(page) {
  const names = []
  const unseen = []
  for (let i = 0; i < 120; i++) {
    await page.keyboard.press('Tab')
    await page.waitForTimeout(60)
    const at = await page.evaluate(() => {
      const element = document.activeElement
      if (!element || element === document.body) return null
      const box = element.getBoundingClientRect()
      const name = (element.getAttribute('aria-label') || element.textContent).trim().replace(/\s+/g, ' ')
      const header = document.querySelector('.header').getBoundingClientRect()
      const under = !element.closest('.header') && !element.classList.contains('skip-link') && box.bottom <= header.bottom
      return { name, seen: box.bottom > 0 && box.top < window.innerHeight && !under }
    })
    if (!at) break
    names.push(at.name)
    if (!at.seen) unseen.push(at.name)
  }
  return { names, unseen }
}

test('the whole home page works from the keyboard, and focus is always in view', async ({ page }) => {
  await page.goto('/')
  await page.waitForLoadState('networkidle')
  const { names, unseen } = await tabThrough(page)

  for (const label of [ui.toss, ui.resize.label, ui.raya.dark, ui.rail.label, ui.contact.copy, ui.backToTop]) {
    expect(names).toContain(label)
  }
  for (const { name, chapter } of projects) expect(names.join('|')).toContain(chapter ? `${ui.viewProject}: ${name}` : name)
  expect(unseen).toEqual([])
})

test('a drawer opens from the keyboard', async ({ page }) => {
  await page.goto('/work/woodcoder')
  await expect(page.locator('.show .drawing')).toHaveClass(/is-3d/)
  const slider = page.getByRole('slider', { name: ui.resize.label })
  await slider.focus()
  await expect(slider).toHaveAccessibleDescription(ui.resize.open)
  const shot = () => page.locator('.show').screenshot()
  await page.waitForTimeout(500)
  const shut = await shot()
  await page.keyboard.press('Enter')
  await page.waitForTimeout(500)
  expect(Buffer.compare(shut, await shot())).not.toBe(0)
})

test('the toss button throws the dot, and it comes home', async ({ page }) => {
  await page.goto('/')
  await page.waitForLoadState('networkidle')
  await page.waitForTimeout(1500)
  const toss = page.getByRole('button', { name: ui.toss }).first()
  await toss.focus()
  await expect(toss).toBeInViewport()
  await page.keyboard.press('Enter')
  await expect(page.locator('.dot')).toBeVisible()
  await expect(page.locator('.dot')).toBeHidden({ timeout: 10_000 })
})

test('the header stays on top, under the dot, over all three fields', async ({ page }) => {
  await page.goto('/')
  await page.waitForLoadState('networkidle')
  const header = page.locator('.header')
  await walk(page)
  await expect(header).toBeInViewport()
  await expect(header).toHaveCSS('background-color', 'rgb(255, 255, 255)')
  const layer = (selector) => page.locator(selector).evaluate((element) => Number(getComputedStyle(element).zIndex))
  expect(await layer('.dot')).toBeGreaterThan(await layer('.header'))
})

for (const [width, height] of [[1280, 640], [1280, 720], [1440, 900]]) {
  test(`at the very end the title is clear of the header at ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await page.goto('/')
    await page.waitForLoadState('networkidle')
    await walk(page)
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
    const top = (selector) => page.locator(selector).evaluate((element) => element.getBoundingClientRect().top)
    const header = await page.locator('.header').evaluate((element) => element.getBoundingClientRect().bottom)
    await expect.poll(() => top('.contact h2')).toBeGreaterThanOrEqual(header)
  })
}

test('going back returns focus to the link that was followed', async ({ page }) => {
  await page.goto('/')
  await page.waitForLoadState('networkidle')
  const link = page.locator('.scene--hotelyar a[href="/work/hotelyar"]')
  await link.focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('h1')).toBeFocused()
  await page.goBack()
  await expect(link).toBeFocused()
})
