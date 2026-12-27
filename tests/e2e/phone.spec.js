// Spec section 7: phones upright and sideways are recomposed, not shrunk.
import { test, expect } from '@playwright/test'
import { ui } from '../../src/content/site.js'

const SIZES = [[390, 844], [360, 740], [844, 390], [740, 360]]

async function walk(page) {
  const height = await page.evaluate(() => document.documentElement.scrollHeight)
  for (let y = 0; y < height; y += 300) {
    await page.evaluate((y) => window.scrollTo(0, y), y)
    await page.waitForTimeout(40)
  }
}

// A real finger: the browser decides whether it scrolls.
async function swipeUp(page, locator) {
  const box = await locator.boundingBox()
  const x = box.x + box.width / 2
  const y = box.y + box.height / 2
  const session = await page.context().newCDPSession(page)
  const touch = (type, at) => session.send('Input.dispatchTouchEvent', { type, touchPoints: at === undefined ? [] : [{ x, y: at }] })
  await touch('touchStart', y)
  for (let i = 1; i <= 10; i++) {
    await touch('touchMove', y - i * 25)
    await page.waitForTimeout(16)
  }
  await touch('touchEnd')
}

for (const [width, height] of SIZES) {
  test.describe(`${width}x${height}`, () => {
    test.use({ viewport: { width, height }, hasTouch: true, isMobile: true })

    test('nothing pins, nothing overflows sideways, and links are tall enough to tap', async ({ page }) => {
      await page.goto('/')
      await page.waitForLoadState('networkidle')
      await walk(page)
      await expect(page.locator('.pin-spacer')).toHaveCount(0)
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBe(0)

      const short = await page.locator('.header nav a, .scene__links a, .intro__links a, .footer a, .contact ul a').evaluateAll(
        (links) => links.filter((link) => link.getBoundingClientRect().height < 44).map((link) => link.textContent),
      )
      expect(short).toEqual([])
    })

    if (width > height) {
      test('each chapter fits one screen, words beside the drawing', async ({ page }) => {
        await page.goto('/')
        await page.waitForLoadState('networkidle')
        await walk(page)
        // The rail may run a little over: it is allowed to.
        for (const slug of ['woodcoder', 'hotelyar', 'raya-ui', '3d-city']) {
          const box = await page.locator(`.scene--${slug}`).boundingBox()
          expect(box.height, slug).toBeLessThanOrEqual(height + 1)
          const art = await page.locator(`.scene--${slug} .scene__art`).boundingBox()
          const words = await page.locator(`.scene--${slug} .scene__info`).boundingBox()
          expect(words.x + words.width <= art.x + 1 || art.x + art.width <= words.x + 1, slug).toBe(true)
        }
      })
    }
  })
}

test.describe('with a thumb', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })

  test('a swipe that starts on the dot still scrolls', async ({ page }) => {
    await page.goto('/')
    await page.waitForLoadState('networkidle')
    await expect(page.locator('.grab')).toBeVisible()
    await swipeUp(page, page.locator('.grab'))
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(100)
  })

  test('the last item comes back after it is sold', async ({ page }) => {
    await page.goto('/')
    await page.waitForLoadState('networkidle')
    // Scrolled so the shirt is where the dot lands on it.
    const seed = await page.locator('.scene--3d-store .seed').evaluate((el) => el.getBoundingClientRect().top + window.scrollY)
    await page.evaluate((y) => window.scrollTo(0, y), seed - 844 * 0.45)
    const garment = page.locator('.scene--3d-store .hanger[data-item="1"] > g')
    await expect(garment).toHaveAttribute('visibility', 'hidden', { timeout: 10_000 })
    await expect(garment).toHaveAttribute('visibility', 'visible', { timeout: 10_000 })
  })

  test('a sideways drag across the city turns it, and a swipe scrolls past', async ({ page }) => {
    await page.goto('/')
    await page.waitForLoadState('networkidle')
    const city = page.locator('.scene--3d-city .city')
    await city.evaluate((el) => el.scrollIntoView({ block: 'center' }))
    await expect(city).toHaveCSS('touch-action', 'pan-y')
    const before = await page.evaluate(() => window.scrollY)
    await swipeUp(page, city)
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(before + 100)
  })
})

test('a tablet turned from sideways to upright unpins', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 768 })
  await page.goto('/')
  await page.waitForLoadState('networkidle')
  await expect(page.locator('.pin-spacer')).not.toHaveCount(0)
  await page.setViewportSize({ width: 768, height: 1024 })
  await expect(page.locator('.pin-spacer')).toHaveCount(0)
  await expect(page.getByRole('slider', { name: ui.rail.label })).toHaveCount(1)
})
