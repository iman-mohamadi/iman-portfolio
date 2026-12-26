// Serves dist/ the way a static host does: clean URLs, and 404.html for unknown addresses.
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { gzipSync } from 'node:zlib'
import { extname, join, resolve, sep } from 'node:path'
import { pathToFileURL } from 'node:url'

const root = resolve('dist')
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.pdf': 'application/pdf',
}

async function read(path) {
  if (path !== root && !path.startsWith(root + sep)) return null
  for (const file of [path, join(path, 'index.html')]) {
    try {
      return { body: await readFile(file), type: types[extname(file)] ?? 'application/octet-stream' }
    } catch {
      // try the next candidate
    }
  }
  return null
}

export function serve(port) {
  const server = createServer(async (req, res) => {
    const { pathname } = new URL(req.url, 'http://localhost')
    let found = await read(join(root, decodeURIComponent(pathname)))
    const status = found ? 200 : 404
    found ??= await read(join(root, '404.html'))
    const headers = { 'content-type': found?.type ?? 'text/plain' }
    let body = found?.body ?? 'Not found'
    // Compress text, as a real host would, so load timings mean something.
    if (/^text|json|javascript|svg/.test(headers['content-type']) && req.headers['accept-encoding']?.includes('gzip')) {
      headers['content-encoding'] = 'gzip'
      body = gzipSync(body)
    }
    res.writeHead(status, headers)
    res.end(body)
  })
  return new Promise((done) => server.listen(port, '127.0.0.1', () => done(server)))
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(process.argv[2] ?? 4173)
  await serve(port)
  console.log(`dist/ on http://127.0.0.1:${port}`)
}
