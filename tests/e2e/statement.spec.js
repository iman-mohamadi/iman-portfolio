import { test, expect } from '@playwright/test'
import { profile } from '../../src/content/site.js'

const frames = (page) => page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))))
const lit = (page) =>
  page.locator('.statement .word').evaluateAll((words) => words.map((w) => Number(getComputedStyle(w, '::after').opacity)))
const scrollTo = async (page, y) => {
  await page.evaluate((y) => window.scrollTo(0, y), y)
  await frames(page)
}

async function open(page) {
  await page.addInitScript(() => sessionStorage.setItem('intro', '1'))
  await page.goto('/', { waitUntil: 'networkidle' })
  await page.evaluate(() => document.fonts.ready)
  await expect(page.locator('.statement h2')).toHaveClass(/is-scrubbed/)
}

test('words darken one after another, and the last is dark when the dot lands', async ({ page }) => {
  await open(page)
  expect(Math.max(...(await lit(page)))).toBe(0)
  const landing = await page.evaluate(() => {
    const stop = document.querySelector('[data-station="statement"]').getBoundingClientRect()
    return Math.round(stop.top + stop.height / 2 + scrollY - innerHeight * 0.6)
  })
  for (let y = 200; y <= landing; y += 100) {
    await scrollTo(page, y)
    const now = await lit(page)
    // Never a dark word after a lighter one.
    now.slice(1).forEach((value, i) => expect(value, `word ${i + 1} at ${y}`).toBeLessThanOrEqual(now[i]))
  }
  await scrollTo(page, landing + 40)
  expect(Math.min(...(await lit(page)))).toBeGreaterThan(0.95)
  await expect(page.locator('[data-station="statement"]')).toBeVisible()
})

test('the landing pushes the last word and it springs back', async ({ page }) => {
  await open(page)
  const word = page.locator('.statement .keep .word')
  const shift = () => word.evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).m41)
  // Just past the landing, and before the dot leaves again.
  await page.evaluate(() => {
    const stop = document.querySelector('[data-station="statement"]').getBoundingClientRect()
    window.scrollTo(0, stop.top + stop.height / 2 + scrollY - innerHeight * 0.5)
  })
  await expect.poll(shift, { intervals: [16] }).toBeLessThan(-2)
  await expect.poll(shift).toBe(0)
})

test('the sentence reads once, as one sentence', async ({ page }) => {
  await open(page)
  // The hidden full stop is announced after a space.
  const name = new RegExp(`^${profile.statement.replace(/\.$/, ' ?\\.')}$`)
  await expect(page.getByRole('heading', { name })).toHaveCount(1)
})

test('with reduced motion every word is simply ink', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await expect(page.locator('.statement h2')).not.toHaveClass(/is-scrubbed/)
  await expect(page.locator('.statement .word').first()).toHaveCSS('color', 'rgb(22, 22, 22)')
})
