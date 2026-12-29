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

  test(`each skill group gets the whole screen at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await open(page)
    const section = page.locator('.skills')
    await expect(section).toHaveClass(/is-scene/)
    const act = (i) =>
      page.evaluate((i) => {
        const el = document.querySelector('.skills')
        scrollTo(0, el.getBoundingClientRect().top + scrollY + ((i + 0.85) / 6) * (el.offsetHeight - innerHeight))
      }, i)

    for (const [i, set] of skills.entries()) {
      await act(i)
      await expect(section.locator('.row.is-on')).toHaveCount(1)
      await expect(section.locator('.row.is-on h3')).toHaveText(set.group)
      await expect(page.locator('.dot')).toBeHidden() // the scene's dot is the only one
      await expect(page.locator('[data-station="skills"]')).toBeVisible()
      // Every word of the act is whole on the screen.
      for (const item of set.items) await expect(section.locator('.row.is-on').getByText(item, { exact: true })).toBeInViewport({ ratio: 0.99 })
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
  })
}

test('with reduced motion both sections are the plain words', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/', { waitUntil: 'networkidle' })
  await expect(page.locator('.ai')).not.toHaveClass(/is-cinema/)
  await expect(page.locator('.world')).toHaveCount(0)
  for (const point of ai.points) await expect(page.getByText(point)).toBeVisible()
  await expect(page.locator('.skills')).not.toHaveClass(/is-scene/)
  await expect(page.locator('[data-station="skills"]')).toBeHidden()
  await expect(page.getByRole('heading', { name: skills.at(-1).group })).toBeVisible()
})
