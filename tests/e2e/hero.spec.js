import { test, expect } from '@playwright/test'
import { profile } from '../../src/content/site.js'

const html = (page) => page.locator('html')
const centre = (page, selector) =>
  page.locator(selector).evaluate((el) => {
    const r = el.getBoundingClientRect()
    return { x: r.x + r.width / 2, y: r.y + r.height / 2, size: r.width }
  })
const away = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)
const hero = '[data-station="hero"]'
const visible = (page, selector) => page.locator(selector).evaluate((el) => getComputedStyle(el).visibility === 'visible')
const atHome = async (page) => (await visible(page, hero)) && !(await visible(page, '.dot'))

async function ready(page) {
  await page.addInitScript(() => sessionStorage.setItem('intro', '1'))
  await page.goto('/', { waitUntil: 'networkidle' })
  await page.evaluate(() => document.fonts.ready)
  await expect.poll(() => visible(page, '.grab')).toBe(true)
}

test.describe('intro', () => {
  test('plays once per session, lasts 1.2s and ends on the finished page', async ({ page }) => {
    await page.goto('/')
    await expect(html(page)).toHaveClass(/is-intro/)
    const longest = await page.evaluate(() =>
      Math.max(...document.getAnimations().map((a) => a.effect.getComputedTiming().endTime)))
    expect(longest).toBeGreaterThan(1100)
    expect(longest).toBeLessThanOrEqual(1201)
    await expect(html(page)).not.toHaveClass(/is-intro/, { timeout: 2500 })

    await page.reload()
    await expect(html(page)).not.toHaveClass(/is-intro/)
  })

  test('does not delay the largest contentful paint', async ({ page }) => {
    await page.goto('/')
    await expect(html(page)).not.toHaveClass(/is-intro/, { timeout: 2500 })
    const late = await page.evaluate(() => new Promise((done) => {
      new PerformanceObserver((list) => {
        const paint = performance.getEntriesByName('first-contentful-paint')[0]
        done(list.getEntries().at(-1).startTime - paint.startTime)
      }).observe({ type: 'largest-contentful-paint', buffered: true })
    }))
    expect(late).toBeLessThan(300)
  })

  for (const [input, act] of [
    ['a key', (page) => page.keyboard.press('Shift')],
    ['a click', (page) => page.mouse.click(5, 500)],
    ['scrolling', (page) => page.mouse.wheel(0, 100)],
  ]) {
    test(`${input} finishes it at once`, async ({ page }) => {
      // Stretch the timers, so only the input can be what ended it.
      await page.goto('/')
      await page.addStyleTag({ content: '*, *::before { animation-duration: 30s !important }' })
      await expect(html(page)).toHaveClass(/is-intro/)
      await act(page)
      await expect(html(page)).not.toHaveClass(/is-intro/, { timeout: 500 })
      expect(await page.evaluate(() => document.getAnimations().length)).toBe(0)
    })
  }

  test('does not play with reduced motion, on a deep link, or hide the name from the HTML', async ({ page, request }) => {
    expect(await (await request.get('/')).text()).toContain(`>${profile.name}</span>`)
    await page.goto('/#contact')
    await expect(html(page)).not.toHaveClass(/is-intro/)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/')
    await expect(html(page)).not.toHaveClass(/is-intro/)
  })
})

test.describe('throwing the dot', () => {
  test('follows the pointer, flies on, stays on screen and comes home exactly', async ({ page }) => {
    await ready(page)
    const home = await centre(page, hero)

    await page.mouse.move(home.x, home.y)
    await expect(page.locator('.grab')).toHaveCSS('cursor', 'grab')
    await page.mouse.down()
    await page.mouse.move(home.x - 300, home.y + 100, { steps: 5 })
    await expect.poll(async () => away(await centre(page, '.dot'), { x: home.x - 300, y: home.y + 100 })).toBeLessThan(2)
    expect(await visible(page, hero)).toBe(false)

    // Release on the move, and watch every frame of the flight.
    await page.evaluate(() => {
      window.flight = []
      const look = () => {
        const r = document.querySelector('.dot').getBoundingClientRect()
        const out = getComputedStyle(document.querySelector('.dot')).visibility === 'visible'
        if (out) flight.push([r.x + r.width / 2, r.y + r.height / 2])
        requestAnimationFrame(look)
      }
      look()
    })
    await page.mouse.move(home.x - 600, home.y - 200, { steps: 4 })
    await page.mouse.up()

    await expect.poll(() => atHome(page), { timeout: 8000 }).toBe(true)
    const { flight, width, height } = await page.evaluate(() => ({ flight: window.flight, width: innerWidth, height: innerHeight }))
    expect(Math.min(...flight.map(([x]) => x))).toBeGreaterThanOrEqual(0)
    expect(Math.min(...flight.map(([, y]) => y))).toBeGreaterThanOrEqual(0)
    expect(Math.max(...flight.map(([x]) => x))).toBeLessThanOrEqual(width)
    expect(Math.max(...flight.map(([, y]) => y))).toBeLessThanOrEqual(height)
    expect(away(await centre(page, '.dot'), await centre(page, hero))).toBeLessThanOrEqual(1)
  })

  test('scrolling while it is away joins the path without a jump', async ({ page }) => {
    await ready(page)
    const home = await centre(page, hero)
    await page.mouse.move(home.x, home.y)
    await page.mouse.down()
    await page.mouse.move(200, 600, { steps: 3 })
    await page.waitForTimeout(300) // held still, so it drops rather than flies
    await page.mouse.up()
    // Scroll far away and record every frame of the way back to the path.
    const path = await page.evaluate(async () => {
      const points = []
      const dot = document.querySelector('.dot')
      const frame = () => new Promise(requestAnimationFrame)
      const note = () => {
        const r = dot.getBoundingClientRect()
        points.push([r.x + r.width / 2, r.y + r.height / 2])
      }
      note()
      window.scrollTo(0, 1500)
      const end = performance.now() + 2000
      while (performance.now() < end) {
        await frame()
        note()
      }
      return points
    })
    const span = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])
    const total = span(path[0], path.at(-1))
    expect(total).toBeGreaterThan(300)
    // A teleport would cover the whole distance at once. The spring takes many frames.
    const steps = path.slice(1).map((point, i) => span(point, path[i]))
    expect(Math.max(...steps)).toBeLessThan(total * 0.6)
    expect(steps.filter((step) => step > 2).length).toBeGreaterThan(5)
    expect(await visible(page, '.grab')).toBe(false) // only grabbable in the hero
  })

  test('leans once toward a pointer that comes near', async ({ page }) => {
    await ready(page)
    const home = await centre(page, hero)
    await page.mouse.move(home.x - 90, home.y)
    await expect.poll(async () => home.x - (await centre(page, '.dot')).x, { intervals: [16] }).toBeGreaterThan(4)
    await expect.poll(() => atHome(page)).toBe(true)
    await page.mouse.move(home.x - 500, home.y)
    await page.mouse.move(home.x - 90, home.y)
    await page.waitForTimeout(150)
    expect(await atHome(page)).toBe(true)
  })

  test('a finger can throw it without scrolling the page', async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })
    const page = await context.newPage()
    await ready(page)
    const home = await centre(page, hero)
    expect((await centre(page, '.grab')).size).toBeGreaterThanOrEqual(48)

    const cdp = await context.newCDPSession(page)
    const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] })
    await touch('touchStart', home.x, home.y + 15) // a little off the dot: the target is bigger
    for (let i = 1; i <= 6; i++) await touch('touchMove', home.x - i * 30, home.y + 15 + i * 40)
    await expect.poll(async () => away(await centre(page, '.dot'), home)).toBeGreaterThan(150)
    await touch('touchEnd')
    expect(await page.evaluate(() => scrollY)).toBe(0)
    await expect.poll(() => atHome(page), { timeout: 8000 }).toBe(true)
    await context.close()
  })

  test('with reduced motion there is nothing to grab', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/', { waitUntil: 'networkidle' })
    await expect(page.locator('.grab')).toBeHidden()
    await expect(page.locator(hero)).toBeVisible()
  })
})
