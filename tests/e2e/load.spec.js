// Plan step 20: scripts take over the prerendered page instead of building it again,
// which would paint the largest text a second time.
import { test, expect } from '@playwright/test'
import { pagePaths } from '../../scripts/routes.js'

for (const path of pagePaths) {
  test(`${path} keeps its prerendered HTML when scripts start`, async ({ page }) => {
    await page.addInitScript(() => document.addEventListener('readystatechange', () => (window.heading ??= document.querySelector('h1')), { once: true }))
    await page.goto(path)
    await page.waitForLoadState('networkidle')
    expect(await page.evaluate(() => window.heading === document.querySelector('h1'))).toBe(true)
  })
}
