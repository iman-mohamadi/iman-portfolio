import { copyFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { chunkModules } from './scripts/chunks.js'
import { pagePaths } from './scripts/routes.js'

export default defineConfig({
  plugins: [vue(), chunkModules()],
  // Known up front, so the dev server never reloads a page when the 3D code is first asked for.
  optimizeDeps: {
    include: ['three', 'three/addons/lines/LineMaterial.js', 'three/addons/lines/LineSegments2.js', 'three/addons/lines/LineSegmentsGeometry.js'],
  },
  ssgOptions: {
    dirStyle: 'nested',
    includedRoutes: () => pagePaths,
    // Static hosts look for /404.html.
    onFinished: () => copyFileSync('dist/404/index.html', 'dist/404.html'),
  },
  test: { include: ['tests/unit/**/*.test.js'] },
})
