import { test, expect } from '@playwright/test'
import { projects, ui } from '../../src/content/site.js'

const chapters = projects.filter((p) => p.chapter)

const errorsOf = (page) => {
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()))
  return errors
}
const scrollY = (page) => page.evaluate(() => Math.round(window.scrollY))
const flight = (page) => page.locator('.flight')
const link = (page, slug) => page.locator(`.scene--${slug} a[href="/work/${slug}"]`)

// Home, scrolled into a project's scene, with its transition code fetched.
async function at(page, slug) {
  await page.waitForFunction(() => window.__motion?.().lenis)
  await page.waitForLoadState('networkidle')
  await page.evaluate((slug) => {
    const scene = document.querySelector(`.scene--${slug}`)
    const box = scene.closest('.pin-spacer') ?? scene
    window.scrollTo(0, box.getBoundingClientRect().top + window.scrollY + (box.offsetHeight - scene.offsetHeight) * 0.5)
  }, slug)
  await page.waitForTimeout(800)
}

for (const { slug, name } of chapters) {
  test(`${slug}: the scene travels to its case page, and back returns to the same place`, async ({ page }) => {
    const errors = errorsOf(page)
    await page.goto('/?debug=motion')
    await at(page, slug)
    const before = await scrollY(page)

    await link(page, slug).click()
    await expect(flight(page)).toHaveCount(1)
    await expect(flight(page)).toHaveCount(0)
    await expect(page).toHaveURL(new RegExp(`/work/${slug}$`))
    await expect(page.locator('h1')).toHaveText(name)
    await expect(page.locator('h1')).toBeFocused()
    await expect(page.locator('[aria-live]').filter({ hasText: name })).toHaveCount(1)
    await expect(page.locator('.show__art')).toHaveCSS('opacity', '1')
    expect(await scrollY(page)).toBe(0)

    await page.goBack()
    await expect(page.locator('.hero')).toHaveCount(1)
    await expect.poll(() => scrollY(page)).toBe(before)
    await expect(flight(page)).toHaveCount(0)
    expect(errors).toEqual([])
  })
}

test('the next project takes the dot, and its drawing travels to the top', async ({ page }) => {
  await page.goto('/work/woodcoder?debug=motion')
  await page.waitForLoadState('networkidle')
  const preview = page.locator('.preview')
  await expect(preview).toHaveClass(/is-waiting/)
  await page.keyboard.press('End')
  await expect(preview).not.toHaveClass(/is-waiting/)

  await page.locator('a.next').click()
  await expect(flight(page)).toHaveCount(1)
  await expect(flight(page)).toHaveCount(0)
  await expect(page.locator('h1')).toHaveText(chapters[1].name)
  await expect(page.locator('h1')).toBeFocused()
  expect(await scrollY(page)).toBe(0)
})

test('the scenes still work on their case pages', async ({ page }) => {
  await page.goto('/work/hotelyar')
  const cell = page.locator('[data-cell="0-0"]')
  await cell.click()
  await expect(cell).toHaveAttribute('aria-selected', 'true')

  await page.goto('/work/raya-ui')
  const dark = page.getByRole('switch', { name: ui.raya.dark })
  await dark.click()
  await expect(page.locator('.show')).toHaveClass(/is-inverted/)

  await page.goto('/work/woodcoder')
  const slider = page.getByRole('slider', { name: ui.resize.label })
  await slider.focus()
  await page.keyboard.press('ArrowRight')
  await expect(slider).toHaveValue('1')

  await page.goto('/work/3d-store')
  const rail = page.getByRole('slider', { name: ui.rail.label })
  await rail.focus()
  await page.keyboard.press('ArrowRight')
  await expect(rail).toHaveAttribute('aria-valuetext', ui.rail.items[2])

  await page.goto('/work/3d-city')
  await expect(page.getByRole('link', { name: chapters[4].drive.label })).toHaveAttribute('href', chapters[4].drive.url)
})

test('fast clicking during a transition breaks nothing', async ({ page }) => {
  const errors = errorsOf(page)
  await page.goto('/?debug=motion')
  await at(page, 'woodcoder')

  // Twice on the same link, then away again while the copy is still moving.
  await link(page, 'woodcoder').dblclick()
  await page.locator('.header__name').click()
  await expect(flight(page)).toHaveCount(0)
  await expect(page.locator('.hero')).toHaveCount(1)

  await at(page, 'hotelyar')
  await link(page, 'hotelyar').click()
  await page.goBack()
  await page.goForward()
  await expect(page).toHaveURL(/hotelyar/)
  await page.locator('a.next').evaluate((a) => (a.click(), a.click()))
  await page.locator('a.next').evaluate((a) => a.click())

  await expect(flight(page)).toHaveCount(0)
  await expect(page.locator('h1')).toHaveCount(1)
  await expect(page.locator('.show__art')).toHaveCSS('opacity', '1')
  await page.goBack()
  await page.goBack()
  await expect(page.locator('h1')).toHaveCount(1)
  expect(errors).toEqual([])
})

test('a case page opened directly has no transition, and reduced motion never has one', async ({ page }) => {
  await page.goto('/work/3d-city?debug=motion')
  await expect(page.locator('h1')).toBeVisible()
  await expect(flight(page)).toHaveCount(0)
  await expect(page.locator('h1')).not.toBeFocused()

  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await page.waitForLoadState('networkidle')
  await link(page, 'woodcoder').click()
  await expect(page).toHaveURL(/woodcoder/)
  await expect(flight(page)).toHaveCount(0)
  await expect(page.locator('h1')).toBeFocused()
  await expect(page.locator('.preview')).not.toHaveClass(/is-waiting/)
})

test('on the 404 page the dot is the zero, and can be thrown out of it', async ({ page }) => {
  await page.goto('/nothing-here')
  const zero = page.locator('.lost__zero')
  await expect(zero).toBeVisible()
  await page.waitForTimeout(1600) // it drops in first
  const box = await zero.boundingBox()
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await page.mouse.down()
  await page.mouse.move(box.x + 500, box.y - 100, { steps: 4 })
  await expect(zero).toBeHidden()
  await page.mouse.up()
  await expect(zero).toBeVisible({ timeout: 10_000 }) // it comes back
})
