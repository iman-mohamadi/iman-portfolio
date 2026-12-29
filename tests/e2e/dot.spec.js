import { test, expect } from '@playwright/test'

const IDS = ['hero', 'statement', 'woodcoder', 'hotelyar', 'raya', 'store', 'city', 'more', 'experience', 'ai', 'skills', 'contact']

// Waits for the engine to have drawn the current scroll position, then reads what is on screen.
const snapshot = (page, scrollY) =>
  page.evaluate(
    async ([scrollY, ids]) => {
      window.scrollTo(0, scrollY)
      for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame)
      const box = (el) => {
        const r = el.getBoundingClientRect()
        return { x: r.x, y: r.y, width: r.width, height: r.height }
      }
      const dot = document.querySelector('.dot')
      const stations = ids.map((id) => document.querySelector(`[data-station="${id}"]`))
      const shown = stations.filter((el) => getComputedStyle(el).visibility === 'visible')
      return {
        flying: getComputedStyle(dot).visibility === 'visible',
        at: shown.map((el) => el.dataset.station),
        dot: box(dot),
        stations: Object.fromEntries(stations.map((el) => [el.dataset.station, box(el)])),
      }
    },
    [scrollY, IDS],
  )

const gap = (a, b) => Math.max(...['x', 'y', 'width', 'height'].map((key) => Math.abs(a[key] - b[key])))
const maxScroll = (page) => page.evaluate(() => document.documentElement.scrollHeight - innerHeight)

async function open(page, url = '/') {
  await page.goto(url, { waitUntil: 'networkidle' })
  await expect(page.locator('html')).not.toHaveClass(/is-intro/)
  await page.evaluate(() => document.fonts.ready)
  await page.waitForFunction(() => getComputedStyle(document.querySelector('[data-station="statement"]')).visibility === 'hidden')
}

for (const [width, height] of [[1440, 900], [390, 844]]) {
  test(`every hand-over is exact at ${width}px, going down and back up`, async ({ page }) => {
    test.setTimeout(90_000)
    await page.setViewportSize({ width, height })
    await open(page)

    const max = await maxScroll(page)
    const down = Array.from({ length: Math.ceil(max / 40) + 1 }, (_, i) => Math.min(i * 40, max))
    const handOvers = []
    let previous

    for (const y of [...down, ...[...down].reverse()]) {
      const now = await snapshot(page, y)
      // Never two orange things, never none.
      expect(now.at.length + Number(now.flying), `at ${y}`).toBe(1)

      if (previous && previous.now.flying !== now.flying) {
        // Narrow it to the two neighbouring pixels either side of the hand-over.
        let [a, b] = [previous, { y, now }]
        while (Math.abs(b.y - a.y) > 1) {
          const middle = Math.round((a.y + b.y) / 2)
          const shot = { y: middle, now: await snapshot(page, middle) }
          if (shot.now.flying === a.now.flying) a = shot
          else b = shot
        }
        const [flight, rest] = a.now.flying ? [a.now, b.now] : [b.now, a.now]
        const id = rest.at[0]
        // In the hand-over frame the hidden dot sits exactly on the element that replaced it,
        expect(gap(rest.dot, rest.stations[id]), `hand-over to ${id} near ${y}`).toBeLessThanOrEqual(1)
        // and one pixel of scroll earlier it was already all but there.
        expect(gap(flight.dot, flight.stations[id]), `approach to ${id} near ${y}`).toBeLessThanOrEqual(5)
        handOvers.push(id)
      }
      previous = { y, now }
    }

    expect(handOvers).toEqual(['hero', 'statement', 'statement', 'woodcoder', 'woodcoder', 'hotelyar', 'hotelyar', 'raya', 'raya', 'store', 'store', 'city', 'city', 'more', 'more', 'experience', 'experience', 'ai', 'ai', 'skills', 'skills', 'contact', 'contact', 'skills', 'skills', 'ai', 'ai', 'experience', 'experience', 'more', 'more', 'city', 'city', 'store', 'store', 'raya', 'raya', 'hotelyar', 'hotelyar', 'woodcoder', 'woodcoder', 'statement', 'statement', 'hero'])
  })
}

test('resizing in the middle of a hop leaves the dot where a fresh load would put it', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await open(page)
  const before = await snapshot(page, 500)
  expect(before.flying).toBe(true)

  await page.setViewportSize({ width: 1000, height: 700 })
  await page.waitForTimeout(800)
  const scrollY = await page.evaluate(() => Math.round(scrollY))
  const resized = await snapshot(page, scrollY)

  await open(page)
  await snapshot(page, scrollY)
  await page.waitForTimeout(500)
  const fresh = await snapshot(page, scrollY)

  expect(resized.flying).toBe(true)
  expect(gap(resized.dot, before.dot)).toBeGreaterThan(20) // it did move with the layout
  expect(gap(resized.dot, fresh.dot)).toBeLessThanOrEqual(1)
})

test('with reduced motion there is no dot and every station shows', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/', { waitUntil: 'networkidle' })
  await expect(page.locator('.dot')).toBeHidden()
  for (const id of IDS.filter((id) => !['city', 'contact', 'skills'].includes(id))) await expect(page.locator(`[data-station="${id}"]`)).toBeVisible()
  await expect(page.locator('.city [data-part="car"]')).toHaveCSS('opacity', '1')
})

test('?debug=dot outlines the stations and reports the hop', async ({ page }) => {
  await open(page, '/?debug=dot')
  await snapshot(page, 500)
  await expect(page.locator('svg[data-dot-debug] rect')).toHaveCount(12)
  await expect(page.locator('svg[data-dot-debug] polyline')).toHaveCount(11)
  await expect(page.locator('pre[data-dot-debug]')).toContainText(/hop hero -> statement\nprogress 0\.\d{3}/)
})
