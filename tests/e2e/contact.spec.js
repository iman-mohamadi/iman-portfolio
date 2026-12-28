import { test, expect } from '@playwright/test'
import { contact, profile, ui } from '../../src/content/site.js'

const wait = (page, ms = 500) => page.waitForTimeout(ms)
const scrollTo = async (page, y, ms) => {
  await page.evaluate((y) => window.scrollTo(0, y), Math.round(y))
  await wait(page, ms)
}
const sectionTop = (page) => page.locator('#contact').evaluate((el) => el.getBoundingClientRect().top + scrollY)
const bottom = (page) => page.evaluate(() => document.documentElement.scrollHeight - innerHeight)

async function open(page) {
  await page.addInitScript(() => sessionStorage.setItem('intro', '1'))
  await page.goto('/', { waitUntil: 'networkidle' })
  await page.evaluate(() => document.fonts.ready)
}
// Down to the contact section with the dot waiting, not yet flooding.
async function approach(page) {
  await open(page)
  const { height } = page.viewportSize()
  await scrollTo(page, (await sectionTop(page)) - height, 900)
  await scrollTo(page, (await sectionTop(page)) - height * 0.6, 700)
}
async function toEnd(page) {
  await approach(page)
  await scrollTo(page, await bottom(page), 3000)
}
const ball = (page) =>
  page.evaluate(() => {
    const centre = (el) => {
      const r = el.getBoundingClientRect()
      return [r.x + r.width / 2, r.y + r.height / 2, r.width]
    }
    const dot = document.querySelector('.contact__ball')
    const gap = (other) => Math.max(...centre(dot).map((v, i) => Math.abs(v - centre(document.querySelector(other))[i])))
    return {
      shown: getComputedStyle(dot).visibility === 'visible',
      ink: Number(dot.firstElementChild.style.opacity),
      flooded: getComputedStyle(document.querySelector('.contact__flood')).visibility === 'visible',
      fromSeed: gap('.contact__seed'),
      fromI: gap('.contact .dotted-i__dot'),
    }
  })

test('the dot floods the page, turns ink and lands on the i, and takes it all back', async ({ page }) => {
  await approach(page)
  const waiting = await ball(page)
  expect(waiting).toMatchObject({ shown: true, ink: 0, flooded: false })
  expect(waiting.fromSeed).toBeLessThan(1)
  await expect(page.locator('.dot')).toBeHidden()

  await scrollTo(page, await bottom(page), 3000)
  const home = await ball(page)
  expect(home).toMatchObject({ shown: true, ink: 1, flooded: true })
  expect(home.fromI).toBeLessThan(1)
  // The orange reaches the very end of the page.
  const [floodEnd, pageEnd] = await page.evaluate(() => [
    document.querySelector('.contact__flood').getBoundingClientRect().bottom + scrollY,
    document.documentElement.scrollHeight,
  ])
  expect(Math.abs(floodEnd - pageEnd)).toBeLessThanOrEqual(2) // scrollHeight is a whole number

  await scrollTo(page, (await sectionTop(page)) - page.viewportSize().height * 0.6, 3000)
  const back = await ball(page)
  expect(back).toMatchObject({ shown: true, ink: 0, flooded: false })
  expect(back.fromSeed).toBeLessThan(1)
})

for (const [width, height] of [[1280, 640], [1280, 720], [1440, 900], [390, 667]]) {
  test(`at the end the whole title and its dot are on screen at ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await toEnd(page)
    expect((await page.locator('.contact h2').boundingBox()).y).toBeGreaterThanOrEqual(0)
    expect((await page.locator('.contact__ball').boundingBox()).y).toBeGreaterThanOrEqual(0)
  })
}

test('at the end it can be thrown, in ink, and comes home', async ({ page }) => {
  await toEnd(page)
  const box = await page.locator('.contact__ball').boundingBox()
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await page.mouse.down()
  await page.mouse.move(box.x + 100, box.y - 90, { steps: 5 })
  await page.mouse.move(box.x + 280, box.y - 220, { steps: 4 })
  await page.mouse.up()
  await wait(page, 100)
  await expect(page.locator('.dot.is-ink')).toBeVisible()
  expect((await ball(page)).flooded).toBe(true)
  await expect(page.locator('.dot')).toBeHidden({ timeout: 8000 })
  expect((await ball(page)).fromI).toBeLessThan(1)
})

test('the email is a mailto link with a button that copies it and says so', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await toEnd(page)
  const section = page.locator('#contact')
  await expect(section.getByRole('link', { name: profile.email })).toHaveAttribute('href', `mailto:${profile.email}`)
  await section.getByRole('button', { name: ui.contact.copy }).click()
  await expect(section.getByRole('button', { name: ui.contact.copied })).toBeVisible()
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(profile.email)
  await expect(section.getByRole('button', { name: ui.contact.copy })).toBeVisible({ timeout: 5000 })
  await expect(section.getByRole('heading', { name: contact.title })).toHaveCount(1)
  for (const link of profile.links) await expect(section.getByRole('link', { name: link.label })).toHaveAttribute('href', link.url)
  expect(await page.locator('body').innerText()).not.toMatch(/(\+98|\b09\d{9}\b)/)
})

test('back to top travels home in about a second and a half', async ({ page }) => {
  await toEnd(page)
  await page.getByRole('link', { name: ui.backToTop }).click()
  await wait(page, 600)
  const midway = await page.evaluate(() => scrollY)
  expect(midway).toBeGreaterThan(500)
  expect(midway).toBeLessThan((await bottom(page)) - 500)
  await expect.poll(() => page.evaluate(() => scrollY), { timeout: 3000 }).toBe(0)
  await wait(page)
  await expect(page.locator('.hero .dotted-i__dot')).toBeVisible()
  await expect(page.locator('.dot')).toBeHidden()
})

test('with reduced motion the page is already orange and back to top jumps', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await open(page)
  await scrollTo(page, await bottom(page), 300)
  await expect(page.locator('.contact .dotted-i__dot')).toBeVisible()
  await expect(page.locator('.contact__ball')).toBeHidden()
  await expect(page.locator('.footer')).toHaveCSS('background-color', 'rgb(255, 75, 18)')
  await page.getByRole('link', { name: ui.backToTop }).click()
  expect(await page.evaluate(() => scrollY)).toBe(0)
})
