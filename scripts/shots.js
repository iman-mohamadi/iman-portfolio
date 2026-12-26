// Full-page screenshots of every route, saved to .shots/.
import { mkdir, rm } from 'node:fs/promises'
import { chromium } from '@playwright/test'
import { pagePaths } from './routes.js'
import { serve } from './serve.js'

const widths = { 390: 844, 834: 1112, 1440: 900 }
const port = 4318

await rm('.shots', { recursive: true, force: true })
await mkdir('.shots')
const server = await serve(port)
const browser = await chromium.launch()

for (const [width, height] of Object.entries(widths)) {
  const page = await browser.newPage({ viewport: { width: Number(width), height }, reducedMotion: 'reduce' })
  for (const path of pagePaths) {
    await page.goto(`http://127.0.0.1:${port}${path}`, { waitUntil: 'networkidle' })
    await page.evaluate(() => document.fonts.ready)
    const name = path === '/' ? 'home' : path.slice(1).replaceAll('/', '-')
    await page.screenshot({ path: `.shots/${name}-${width}.png`, fullPage: true })
  }
  await page.close()
}

await browser.close()
server.close()
console.log(`Saved ${pagePaths.length * Object.keys(widths).length} screenshots to .shots/`)
