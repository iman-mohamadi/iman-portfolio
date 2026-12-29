import { chromium } from '@playwright/test'
import { serve } from './scripts/serve.js'
import fs from 'node:fs'
const server = await serve(4319)
const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] })
fs.mkdirSync('.shots/cinema', { recursive: true })
for (const [name, vp, cols, width] of [['desktop', { width: 1440, height: 800 }, 4, 1800], ['phone', { width: 390, height: 844 }, 6, 1700]]) {
  const p = await b.newPage({ viewport: vp })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message)); p.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  await p.addInitScript(() => sessionStorage.setItem('intro', '1'))
  await p.goto('http://127.0.0.1:4319/', { waitUntil: 'networkidle' }); await p.waitForTimeout(1200)
  const get = () => p.evaluate(() => { const r = document.querySelector('.skills').getBoundingClientRect(); return { top: r.top + scrollY, height: r.height } })
  let y = 0, s0 = await get()
  while (y + 700 < s0.top - 900) { y += 700; await p.evaluate((v) => scrollTo(0, v), y); await p.waitForTimeout(80) }
  const shots = []
  for (const t of [-0.1, 0.25, 0.7, 1.08, 1.5, 1.9, 2.35, 2.8, 3.3, 3.8, 4.35, 4.85, 5.4, 5.9, 6.3]) {
    s0 = await get()
    const v = t < 0 ? s0.top + vp.height * t * 3 : s0.top + ((s0.height - vp.height) * Math.min(t, 6)) / 6 + (t > 6 ? vp.height * (t - 6) : 0)
    await p.evaluate((v) => scrollTo(0, v), v); await p.waitForTimeout(700)
    shots.push([t, (await p.screenshot()).toString('base64')])
  }
  const s = await b.newPage({ viewport: { width, height: 100 } })
  await s.setContent(`<body style="margin:0;background:#c0f;display:grid;gap:6px;grid-template-columns:repeat(${cols},1fr);font:700 18px sans-serif">` + shots.map(([label, x]) => `<figure style="margin:0;position:relative"><img style="width:100%;display:block" src="data:image/png;base64,${x}"><figcaption style="position:absolute;right:0;top:0;background:#c0f;color:#fff;padding:2px 8px">${label}</figcaption></figure>`).join(''))
  await s.screenshot({ path: `.shots/cinema/${name}.png`, fullPage: true }); await s.close()
  console.log(name, errors.slice(0, 5), await p.evaluate(() => document.documentElement.scrollWidth))
  await p.close()
}
await b.close(); server.close()
