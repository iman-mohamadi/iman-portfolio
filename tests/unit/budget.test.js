import { describe, expect, it } from 'vitest'
import { firstChunks, hasThree } from '../../scripts/budget.js'

const chunks = {
  'assets/app.js': { imports: ['assets/vendor.js'], modules: ['/src/main.js'] },
  'assets/vendor.js': { imports: [], modules: ['/node_modules/vue/index.js'] },
  'assets/stage.js': { imports: [], modules: ['/node_modules/three/build/three.module.js'] },
}
const html = '<script type="module" src="/assets/app.js"></script>'

describe('first bundle', () => {
  it('follows static imports and leaves lazy chunks out', () => {
    expect(firstChunks(html, chunks).sort()).toEqual(['assets/app.js', 'assets/vendor.js'])
    expect(hasThree(firstChunks(html, chunks), chunks)).toBe(false)
  })

  it('catches Three.js, preloaded or imported', () => {
    const preloaded = html + '<link rel="modulepreload" href="/assets/stage.js">'
    expect(hasThree(firstChunks(preloaded, chunks), chunks)).toBe(true)
  })
})
