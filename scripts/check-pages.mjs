import { chromium } from 'playwright-core'
import { readFileSync, readdirSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, join, relative, sep } from 'node:path'
import { strict as assert } from 'node:assert'
import { once } from 'node:events'
import { execFileSync } from 'node:child_process'

const live = process.argv.includes('--live')
const types = {
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.html': 'text/html',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.jpg': 'image/jpeg',
  '.pdf': 'application/pdf',
  '.txt': 'text/plain',
}
const dir = 'dist-pages'
const files = new Map(
  readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((f) => f.isFile())
    .map((f) => {
      const file = join(f.parentPath, f.name)
      return ['/' + relative(dir, file).split(sep).join('/'), file]
    }),
)
if (!live) {
  for (const path of files.keys()) assert(!path.match(/Editor|private|review|draft|\.env/i))
}
const server = createServer((req, res) => {
  const path = req.url.split('?')[0]
  const file = files.get(path === '/' ? '/index.html' : path)
  if (!file) return res.writeHead(404).end()
  res.writeHead(200, { 'Content-Type': types[extname(file)] }).end(readFileSync(file))
})
if (!live) {
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
}
const site = live
  ? 'https://victoria307.github.io/'
  : 'http://127.0.0.1:' + server.address().port + '/'
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
})
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 960 },
    reducedMotion: 'reduce',
  })
  page.setDefaultTimeout(22000)
  const errors = []
  const data = JSON.parse(readFileSync('src/content.json'))
  page.on('pageerror', (e) => errors.push(String(e)))
  page.on('response', (r) => {
    if (!r.ok() && r.status() >= 400) errors.push(r.url() + ' ' + r.status())
  })
  page.on('request', (r) => {
    if (r.url().startsWith(site + 'api/')) errors.push(r.url())
  })
  const home = await page.goto(site, { waitUntil: 'domcontentloaded' })
  console.log(site, home.status())
  assert.equal(home.status(), 200)
  await page.waitForSelector('.hero')
  assert.equal(await page.locator('h1').textContent(), data.profile.name)
  assert.deepEqual(await page.locator('.hero .bio p').allTextContents(), data.profile.bio)
  const image = page.locator('.portrait img')
  assert(
    await image.evaluate(async (img) => {
      await img.decode()
      return img.naturalWidth > 0
    }),
  )
  // In the live check compare against the tracked upstream blobs, never editor uploads.
  for (const [filename, href] of [
    ['portrait.jpg', await image.getAttribute('src')],
    ['Xiaoyi_Zhao_CV.pdf', await page.locator('.links a[href$=".pdf"]').getAttribute('href')],
  ]) {
    assert.equal(href, '/' + filename)
    const path = 'pages/' + filename
    const expected = live
      ? execFileSync('git', ['show', 'origin/main:' + path], { maxBuffer: 24 * 1024 * 1024 })
      : readFileSync(path)
    const response = await page.request.get(new URL(href, site).href)
    assert.equal(response.status(), 200)
    assert(
      expected.equals(await response.body()),
      filename + ' differs from ' + (live ? 'origin/main' : 'pages'),
    )
  }
  console.log('PASS · Academic profile, portrait and CV')
  await page.locator('.switch').click()
  await page.locator('.about .pin').waitFor()
  assert.equal(await page.locator('.dog').count(), 0)
  assert.equal(await page.locator('.pin:visible').count(), 6)
  assert.equal(await page.locator('.research .pin').textContent(), 'Publications')
  const camera = () => page.locator('canvas').getAttribute('data-camera')
  const pose = await camera()
  await page.mouse.move(717, 498)
  await page.mouse.down()
  await page.mouse.move(811, 546, { steps: 3 })
  await page.mouse.up()
  await page.locator('.stage:not(.turning)').waitFor()
  assert.notEqual(pose, await camera())
  await page.locator('.reset').click()
  await page.locator('.about .pin').waitFor()
  assert.equal(pose, await camera())
  await page.locator('.about .pin').click()
  await page.locator('dialog[open] .portrait img').waitFor()
  await page.keyboard.press('Escape')
  await page.locator('dialog').waitFor({ state: 'detached' })
  console.log('PASS · Floating island, orbit, overview, About')
  for (const [section, item] of [
    ['research', data.papers[0]],
    ['projects', data.projects[0]],
  ]) {
    if (!item) continue
    await page.goto(site + '#' + section + '/' + item.slug)
    await page.reload()
    await page.locator('dialog[open] article').waitFor()
    assert.equal(await page.locator('dialog h3').first().textContent(), item.title)
  }
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(site + '?admin')
  await page.locator('.hero').waitFor()
  assert.equal(await page.locator('input[type=password]').count(), 0)
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= 390))
  assert.deepEqual(errors, [])
  console.log('PASS · URLs, mobile layout, no admin form, missing files or local API calls')
} finally {
  await browser.close()
  if (!live) server.close()
}
