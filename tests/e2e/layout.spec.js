import { test, expect } from '@playwright/test'
import { pagePaths } from '../../scripts/routes.js'
import { projects, skills } from '../../src/content/site.js'

for (const width of [320, 390, 834, 1440, 2560]) {
  test(`nothing scrolls sideways and the name fills the page at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await page.emulateMedia({ reducedMotion: 'reduce' }) // measure the still page
    for (const path of pagePaths) {
      await page.goto(path)
      await page.evaluate(() => document.fonts.ready)
      // clip and hidden would hide an overflow from the document, so check the text boxes too.
      const spill = await page.evaluate(() => {
        const limit = document.documentElement.clientWidth
        const wide = [...document.querySelectorAll('h1, h2, h3, p, li, a:not(.next), dd')].filter((el) => {
          const box = el.getBoundingClientRect()
          return box.right > limit + 1 || el.scrollWidth > el.clientWidth + 1 && el.clientWidth > 1 && el.tagName !== 'A'
        })
        return { page: document.documentElement.scrollWidth - limit, wide: wide.map((el) => el.textContent.trim().slice(0, 40)) }
      })
      expect(spill, path).toEqual({ page: 0, wide: [] })
    }

    await page.goto('/')
    await page.evaluate(() => document.fonts.ready)
    const gap = await page.evaluate(() => {
      const line = document.querySelector('.name .dotted-i')
      const size = parseFloat(getComputedStyle(line).fontSize)
      const box = document.querySelector('.name').getBoundingClientRect()
      // The ink of ı ends 0.1875em after the pen; its box also includes the -0.055em tracking.
      const inkRight = line.getBoundingClientRect().left + 0.1875 * size
      return Math.abs(box.right - inkRight)
    })
    expect(gap).toBeLessThan(1.5)
  })
}

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false })

  test('the home page is complete', async ({ page }) => {
    await page.goto('/')
    for (const project of projects) await expect(page.getByRole('heading', { name: project.name, exact: true })).toBeVisible()
    for (const set of skills) await expect(page.getByRole('heading', { name: set.group, exact: true })).toBeVisible()
    await expect(page.locator('.drawing svg')).toHaveCount(projects.length - 1) // Raya UI is real controls, not a drawing
    await expect(page.locator('.scene--raya-ui .part')).toHaveCount(7)
  })
})

test('the email address never breaks in two', async ({ page }) => {
  for (const width of [390, 700, 834, 1023, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/')
    await page.evaluate(() => document.fonts.ready)
    const lines = await page.locator('a[href^="mailto:"]').evaluateAll((links) => links.map((a) => a.getClientRects().length))
    expect(lines, `${width}px`).toEqual([1, 1])
    const heights = await page.locator('a[href^="mailto:"]').evaluateAll((links) =>
      links.map((a) => a.offsetHeight / parseFloat(getComputedStyle(a).lineHeight)))
    expect(Math.max(...heights), `${width}px`).toBeLessThan(1.5)
  }
})
