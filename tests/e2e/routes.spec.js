import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { pagePaths } from '../../scripts/routes.js'
import { notFound, profile } from '../../src/content/site.js'

function collectErrors(page) {
  const errors = []
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()))
  page.on('pageerror', (error) => errors.push(error.message))
  return errors
}

for (const path of pagePaths) {
  test(`${path} loads cleanly`, async ({ page }) => {
    const errors = collectErrors(page)
    const response = await page.goto(path, { waitUntil: 'networkidle' })

    expect(response.status()).toBe(200)
    await expect(page.locator('html')).not.toHaveClass(/is-intro/) // audit the finished page
    await expect(page.locator('h1')).toHaveCount(1)
    expect(await page.title()).not.toBe('')
    const { violations } = await new AxeBuilder({ page }).analyze()
    expect(violations).toEqual([])
    expect(errors).toEqual([])
  })
}

test('an unknown address gets the 404 page', async ({ page }) => {
  const response = await page.goto('/work/nothing-here')
  expect(response.status()).toBe(404)
  await expect(page.locator('h1')).toHaveText(notFound.title)
})

test('the home page is real text before any JavaScript runs', async ({ request }) => {
  const html = await (await request.get('/')).text()
  expect(html.replace(/<!--.*?-->|<[^>]+>/g, '')).toContain(profile.statement)
})
