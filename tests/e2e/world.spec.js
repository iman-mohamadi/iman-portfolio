import { test, expect } from '@playwright/test'
import { ai, skills } from '../../src/content/site.js'

// How far through the world the page is, 0 to 1.
const travel = (page, share) =>
  page.evaluate((share) => {
    const box = document.querySelector('.ai').getBoundingClientRect()
    scrollTo(0, box.top + scrollY - innerHeight * 0.5 + (box.height - innerHeight * 0.25) * share)
  }, share)

async function open(page) {
  await page.addInitScript(() => sessionStorage.setItem('intro', '1'))
  await page.goto('/', { waitUntil: 'networkidle' })
  await travel(page, 0)
}

for (const [width, height] of [[1440, 900], [390, 844]]) {
  test(`the world opens from a full stop and closes again at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await open(page)
    const world = page.locator('.world')
    await expect(world).toBeAttached()
    await expect(world).toBeHidden()
    await expect(page.locator('.ai ul')).toHaveCSS('opacity', '0') // the words are only in the world

    await travel(page, 0.5)
    await expect(world).toBeVisible()
    await expect(world.locator('p').first()).toHaveText(/Agents build\./)
    await expect(page.locator('.dot')).toBeHidden() // the only orange one is inside the world

    await travel(page, 1)
    await expect(world).toBeHidden()
  })

  test(`the skills fly into their places at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await open(page)
    const word = page.locator('.skills .items li').last()
    const moved = () => word.evaluate((el) => el.style.transform !== '')
    await page.evaluate(() => scrollTo(0, document.querySelector('.skills').offsetTop - innerHeight))
    await expect.poll(moved).toBe(true)
    await word.evaluate((el) => scrollTo(0, el.getBoundingClientRect().top + scrollY - innerHeight * 0.2))
    await expect.poll(moved).toBe(false)
    await expect(word).toHaveText(skills.at(-1).items.at(-1))
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
  })
}

test('with reduced motion both sections are the plain words', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/', { waitUntil: 'networkidle' })
  await expect(page.locator('.ai')).not.toHaveClass(/is-cinema/)
  await expect(page.locator('.world')).toHaveCount(0)
  for (const point of ai.points) await expect(page.getByText(point)).toBeVisible()
  await page.locator('.skills').scrollIntoViewIfNeeded()
  await expect(page.locator('.skills [style*="transform"]')).toHaveCount(0)
})
