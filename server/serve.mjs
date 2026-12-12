import { createServer } from 'node:http'
import { readFileSync, readdirSync, createReadStream } from 'node:fs'
import { resolve, extname, sep } from 'node:path'
import { makeApi } from './api.ts'
const { SITE_ORIGIN: origin, SITE_DATA_DIR: dir, SITE_EDITOR_KEY: key } = process.env
if (origin && (!origin.startsWith('https://') || new URL(origin).origin !== origin || !dir))
  throw Error('Use an HTTPS origin without trailing slash and a separate SITE_DATA_DIR')
const dist = resolve('dist')
if (dir && (resolve(dir) + sep).toLowerCase().startsWith((resolve('.') + sep).toLowerCase()))
  throw Error('Keep SITE_DATA_DIR outside the project')
const assets = new Map(
  readdirSync(dist, { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile())
    .map((e) => {
      const full = resolve(e.parentPath, e.name)
      return [full.slice(dist.length).split(sep).join('/'), full]
    }),
)
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8',
}
const api = makeApi({ origin, dir, key })
if (!readFileSync(resolve(dist, 'index.html')).length) throw Error('Run pnpm build first')
const server = createServer((req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('Referrer-Policy', 'no-referrer')
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; img-src 'self' data: https:; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'",
  )
  api(req, res, () => {
    const path = req.url.split('?')[0]
    const file = assets.get(path === '/' ? '/index.html' : path)
    if (!file || !types[extname(file)] || !['HEAD', 'GET'].includes(req.method))
      return res.writeHead(404).end()
    res.setHeader('Content-Type', types[extname(file)])
    res.setHeader(
      'Cache-Control',
      path.startsWith('/assets/') ? 'public,max-age=31536000,immutable' : 'no-cache',
    )
    if (req.method === 'HEAD') return res.end()
    createReadStream(file)
      .on('error', () => res.destroy())
      .pipe(res)
  })
})
server.listen(Number(process.env.PORT || 4180), '127.0.0.1', () =>
  console.log('Local server http://127.0.0.1:' + server.address().port),
)
