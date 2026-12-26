// Fails when the first JavaScript is over budget (spec section 9) or contains Three.js.
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { gzipSync } from 'node:zlib'
import { pagePaths } from './routes.js'

export const FIRST_JS_LIMIT = 130 * 1024
export const THREE_LIMIT = 220 * 1024 // the lazy chunk or chunks holding Three.js

// Scripts the HTML asks for, plus everything they import statically.
export function firstChunks(html, chunks) {
  const queue = [...html.matchAll(/(?:src|href)="\/([^"]+\.js)"/g)].map((match) => match[1])
  const seen = new Set()
  while (queue.length) {
    const file = queue.pop()
    if (seen.has(file)) continue
    if (!chunks[file]) throw new Error(`Unknown script in HTML: ${file}`)
    seen.add(file)
    queue.push(...chunks[file].imports)
  }
  return [...seen]
}

export function hasThree(files, chunks) {
  return files.some((file) => chunks[file].modules.some((id) => id.includes('/node_modules/three/')))
}

function main() {
  const chunks = JSON.parse(readFileSync('dist/.vite/chunks.json', 'utf8'))
  let failed = false

  for (const path of pagePaths) {
    const html = readFileSync(`dist${path === '/' ? '' : path}/index.html`, 'utf8')
    const files = firstChunks(html, chunks)
    const size = files.reduce((sum, file) => sum + gzipSync(readFileSync(`dist/${file}`)).length, 0)
    const problems = []
    if (!files.length) problems.push('no script found')
    if (size > FIRST_JS_LIMIT) problems.push('over budget')
    if (hasThree(files, chunks)) problems.push('Three.js is in the first bundle')
    failed ||= problems.length > 0
    console.log(
      `${problems.length ? 'FAIL' : 'ok  '} ${path.padEnd(22)} ${(size / 1024).toFixed(1)} KB of ${FIRST_JS_LIMIT / 1024} KB ${problems.join(', ')}`,
    )
  }

  const three = Object.keys(chunks).filter((file) => hasThree([file], chunks))
  if (three.length) {
    const size = three.reduce((sum, file) => sum + gzipSync(readFileSync(`dist/${file}`)).length, 0)
    failed ||= size > THREE_LIMIT
    console.log(`${size > THREE_LIMIT ? 'FAIL' : 'ok  '} ${'lazy Three.js'.padEnd(22)} ${(size / 1024).toFixed(1)} KB of ${THREE_LIMIT / 1024} KB`)
  }

  if (failed) process.exit(1)
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) main()
