import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { projects, ui } from '../../src/content/site.js'

const project = projects.find((p) => p.slug === 'raya-ui')
const text = ui.raya
const scene = '.scene--raya-ui'

const wait = (page, ms = 400) => page.waitForTimeout(ms)
const scrollTo = async (page, y) => {
  await page.evaluate((y) => window.scrollTo(0, y), Math.round(y))
  await wait(page)
}
const sceneTop = (page) =>
  page.evaluate((s) => {
    const el = document.querySelector(s)
    const box = el.parentElement.classList.contains('pin-spacer') ? el.parentElement : el
    return Math.round(box.getBoundingClientRect().top + scrollY)
  }, scene)
const rect = (page, selector) =>
  page.locator(selector).evaluate((e) => {
    const r = e.getBoundingClientRect()
    return [r.x, r.y, r.width].map(Math.round)
  })

async function open(page) {
  await page.addInitScript(() => sessionStorage.setItem('intro', '1'))
  await page.goto('/', { waitUntil: 'networkidle' })
  await page.evaluate(() => document.fonts.ready)
}
// Scroll into the pinned scene, at `p` of its 140vh.
async function pinned(page, p) {
  await open(page)
  const height = page.viewportSize().height
  const top = await sceneTop(page)
  await scrollTo(page, top + height * 1.4 * p)
  return (next) => scrollTo(page, top + height * 1.4 * next)
}
// The colour actually painted in a corner of the screen, below the header.
async function corner(page) {
  const shot = (await page.screenshot({ clip: { x: page.viewportSize().width - 40, y: 80, width: 2, height: 2 } })).toString('base64')
  return page.evaluate(async (data) => {
    const image = new Image()
    image.src = `data:image/png;base64,${data}`
    await image.decode()
    const context = new OffscreenCanvas(2, 2).getContext('2d')
    context.drawImage(image, 0, 0)
    return [...context.getImageData(0, 0, 1, 1).data.slice(0, 3)].join()
  }, shot)
}

test('the dot floods the screen and draws back into the switch', async ({ page }) => {
  const to = await pinned(page, 0.02)
  const anchor = page.locator(`${scene} .raya__anchor`)
  await expect(anchor).toBeVisible()
  await expect(page.locator('.dot')).toBeHidden()
  expect(await corner(page)).toBe('255,255,255')

  await to(0.45)
  await expect(anchor).toHaveCSS('opacity', '0')
  expect(await corner(page)).toBe('255,75,18')

  await to(0.96)
  expect(await corner(page)).toBe('255,255,255')
  await expect(anchor).toHaveCSS('opacity', '1')
  expect(await rect(page, `${scene} .raya__anchor`)).toEqual(await rect(page, `${scene} .knob`))
})

for (const [width, height] of [[1280, 640], [1024, 768], [2560, 1300]]) {
  test(`the orange ends on the knob at ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await pinned(page, 0.97)
    expect(await rect(page, `${scene} .raya__anchor`)).toEqual(await rect(page, `${scene} .knob`))
  })
}

test('no frame is dropped or flashes while the screen fills', async ({ page }) => {
  const to = await pinned(page, 0.04)
  // Sweep the whole flood, one scroll step per frame, and time the frames.
  const top = await page.evaluate(() => scrollY)
  const slow = await page.evaluate(async (from) => {
    const times = []
    let last = performance.now()
    for (let i = 0; i <= 90; i++) {
      window.scrollTo(0, from + i * 4)
      await new Promise(requestAnimationFrame)
      const now = performance.now()
      times.push(now - last)
      last = now
    }
    return times.slice(1).filter((t) => t > 50).length
  }, top)
  expect(slow).toBeLessThanOrEqual(2)
  await to(0.3)
  expect(await corner(page)).toBe('255,75,18')
})

test('every control works', async ({ page }) => {
  await pinned(page, 0.96)
  const root = page.locator(`${scene} .raya`)

  await root.getByRole('checkbox', { name: text.check }).click()
  await expect(root.getByRole('checkbox')).not.toBeChecked()
  await root.getByRole('slider', { name: text.slider }).focus()
  await page.keyboard.press('ArrowUp')
  await expect(root.getByRole('slider')).toHaveValue('51')
  await root.getByRole('textbox', { name: text.input }).fill('hello')
  await root.getByRole('radio', { name: text.options[2] }).click()
  await expect(root.getByRole('radio', { name: text.options[2] })).toBeChecked()

  for (let i = 0; i < text.tabNames.length; i++) {
    await root.getByRole('tab', { name: text.tabNames[i] }).click()
    await expect(root.getByRole('tabpanel')).toHaveText(project.details[i])
  }
  await page.keyboard.press('ArrowRight')
  await expect(root.getByRole('tab', { name: text.tabNames[0] })).toBeFocused()
})

test('the button copies the install command', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await pinned(page, 0.96)
  await page.getByRole('button', { name: text.copy }).click()
  await expect(page.locator(`${scene} [role="status"]`)).toHaveText(text.copied)
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('npx raya-ui@latest add wheel-picker')
  await expect(page.locator(`${scene} code`)).toHaveText(project.install)
})

test('the switch turns the section to ink, readably, and the knob stays orange', async ({ page }) => {
  await pinned(page, 0.96)
  const toggle = page.getByRole('switch', { name: text.dark })
  await toggle.click()
  await expect(toggle).toHaveAttribute('aria-checked', 'true')
  await expect(page.locator(scene)).toHaveCSS('background-color', 'rgb(22, 22, 22)')
  await wait(page)
  expect(await rect(page, `${scene} .raya__anchor`)).toEqual(await rect(page, `${scene} .knob`))
  const { violations } = await new AxeBuilder({ page }).include(scene).analyze()
  expect(violations).toEqual([])
  await toggle.click()
  await expect(page.locator(scene)).toHaveCSS('background-color', 'rgb(255, 255, 255)')
})

test('with reduced motion the parts are simply there, with an orange knob', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await open(page)
  await expect(page.locator(`${scene} .knob`)).toHaveCSS('background-color', 'rgb(255, 75, 18)')
  await expect(page.locator(`${scene} .raya__flood`)).toBeHidden()
  for (const part of await page.locator(`${scene} .part`).all()) await expect(part).toHaveCSS('opacity', '1')
})

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })

  test('nothing pins, it plays once, and every target is big enough', async ({ page }) => {
    await open(page)
    await scrollTo(page, (await sceneTop(page)) + 40)
    await expect.poll(() => page.locator(`${scene} .raya__anchor`).evaluate((e) => e.style.opacity), { timeout: 8000 }).toBe('1')
    await wait(page, 1500)
    await expect(page.locator(`${scene} .pin-spacer`)).toHaveCount(0)
    expect(await rect(page, `${scene} .raya__anchor`)).toEqual(await rect(page, `${scene} .knob`))

    const small = await page.locator(`${scene} .board :is(button, input)`).evaluateAll((all) =>
      all
        .map((e) => [e.getAttribute('aria-label') ?? e.textContent.trim(), e.getBoundingClientRect()])
        .filter(([, r]) => r.width < 48 || r.height < 48)
        .map(([name, r]) => `${name} ${Math.round(r.width)}x${Math.round(r.height)}`),
    )
    expect(small).toEqual([])
    const [x, , width] = await rect(page, `${scene} .board`)
    expect(x).toBeGreaterThanOrEqual(16)
    expect(x + width).toBeLessThanOrEqual(374)
  })
})
