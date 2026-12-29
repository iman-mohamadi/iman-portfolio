import { test, expect } from '@playwright/test'
import { jobs, projects } from '../../src/content/site.js'

const wait = (page, ms = 500) => page.waitForTimeout(ms)
const scrollTo = async (page, y, ms) => {
  await page.evaluate((y) => window.scrollTo(0, y), Math.round(y))
  await wait(page, ms)
}
const topOf = (page, selector) => page.locator(selector).first().evaluate((el) => el.getBoundingClientRect().top + scrollY)

async function open(page) {
  await page.addInitScript(() => sessionStorage.setItem('intro', '1'))
  await page.goto('/', { waitUntil: 'networkidle' })
  await page.evaluate(() => document.fonts.ready)
}
// Scroll so the timeline is `share` of the way down the screen.
async function line(page, share) {
  const top = await topOf(page, '.experience ol')
  await scrollTo(page, top - page.viewportSize().height * share, 900)
}
const marker = (page) =>
  page.evaluate(() => {
    const list = document.querySelector('.experience ol').getBoundingClientRect()
    const dot = document.querySelector('.experience .marker').getBoundingClientRect()
    const x = dot.left + dot.width / 2 - list.left
    return { along: x / list.width, turn: document.querySelector('.experience .marker span').style.transform }
  })
const ahead = (page) => page.locator('.experience li.is-ahead')

test('the dot rolls from 2017 to now and each job comes to ink as it gets there', async ({ page }) => {
  await open(page)
  await line(page, 0.9)
  await line(page, 0.6)
  await expect(page.locator('.dot')).toBeHidden()
  expect((await marker(page)).along).toBeLessThan(0.1)
  await expect(ahead(page)).toHaveCount(jobs.length - 1)
  await line(page, 0.43)
  const middle = await marker(page)
  expect(middle.along).toBeGreaterThan(0.35)
  expect(middle.along).toBeLessThan(0.65)
  expect(middle.turn).toMatch(/rotate\(\d/)
  await expect(ahead(page)).toHaveCount(1)
  await line(page, 0.2)
  expect((await marker(page)).along).toBeCloseTo(1, 1)
  await expect(ahead(page)).toHaveCount(0)
})

test('the dot ends the AI title', async ({ page }) => {
  await open(page)
  const heading = page.getByRole('heading', { name: /I plan\. Agents build\. Tests decide/ })
  await expect(heading).toHaveCount(1)
  const top = await topOf(page, '[data-station="ai"]')
  await scrollTo(page, top - page.viewportSize().height * 0.9, 900)
  await scrollTo(page, top - page.viewportSize().height * 0.4, 900)
  await expect(page.locator('[data-station="ai"]')).toBeVisible()
  await expect(page.locator('.dot')).toBeHidden()
})

// Holds the skills scene on one group's act, numbered from 0.
const act = (page, i) =>
  page.evaluate((i) => {
    const section = document.querySelector('.skills')
    const travel = section.offsetHeight - innerHeight
    scrollTo(0, section.getBoundingClientRect().top + scrollY + ((i + 0.85) / 6) * travel)
  }, i)

const lit = (page, list) => page.locator(`.skills ${list} .is-lit`).allTextContents()

test('a skill lights its projects and a project lights its skills', async ({ page }) => {
  await open(page)
  await act(page, 3)
  await page.getByRole('button', { name: 'Three.js', exact: true }).hover({ force: true }) // it is in orbit
  expect(await lit(page, '.projects')).toEqual(projects.filter((p) => p.stack.includes('Three.js')).map((p) => p.name))
  await page.getByRole('button', { name: 'Hotelyar' }).hover()
  expect(await lit(page, '.groups')).toEqual(['Nuxt', 'Tailwind CSS'])
  await page.mouse.move(2, 2)
  await expect(page.locator('.skills .is-lit, .skills .is-dim')).toHaveCount(0)
})

test('the same from the keyboard, said out loud too', async ({ page }) => {
  await open(page)
  await page.getByRole('button', { name: 'Hotelyar' }).focus()
  expect(await lit(page, '.groups')).toEqual(['Nuxt', 'Tailwind CSS'])
  await expect(page.locator('.skills [aria-live]')).toHaveText('Nuxt, Tailwind CSS')
  await page.keyboard.press('Escape')
  await expect(page.locator('.skills .is-lit')).toHaveCount(0)
})

test('with reduced motion every job is in ink and the dot waits at now', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await open(page)
  await line(page, 0.6)
  await expect(ahead(page)).toHaveCount(0)
  expect((await marker(page)).along).toBeCloseTo(1, 1)
})

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })

  test('the line runs down, and a tap picks a project', async ({ page }) => {
    await open(page)
    await line(page, 0.9)
    await line(page, 0.5)
    const early = await page.locator('.experience .marker').evaluate((el) => el.style.transform)
    await line(page, 0.1)
    const later = await page.locator('.experience .marker').evaluate((el) => el.style.transform)
    const down = (value) => Number(/translateY\(([\d.]+)px/.exec(value)[1])
    expect(down(later)).toBeGreaterThan(down(early) + 200)
    await act(page, 0)
    await page.getByRole('button', { name: 'Tricup' }).tap()
    expect(await lit(page, '.groups')).toEqual(['Next.js', 'Tailwind CSS'])
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
  })
})
