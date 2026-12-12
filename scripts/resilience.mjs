import { chromium } from 'playwright-core'
import { strict as assert } from 'node:assert'
import { writeFileSync } from 'node:fs'
const origin = 'http://127.0.0.1:4180/'
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
})
const results = []
const ok = (name) => {
  results.push(name)
  console.log('PASS', name)
}
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 960 } })
  page.setDefaultTimeout(10000)
  await page.route('**/api/content', (r) => r.abort())
  await page.goto(origin)
  await page.locator('.hero').waitFor()
  assert.equal(await page.locator('.hero .links a[href*="review-media"]').count(), 0)
  await page.locator('nav a[href="#projects"]').click()
  await page.locator('dialog .projects').waitFor()
  ok(
    'Content endpoint unavailable, bundled academic and project text readable, private file links hidden',
  )
  await page.unroute('**/api/content')
  await page.route('**/assets/Planet-*.js', (r) => r.abort())
  await page.goto(origin + '#planet')
  await page.reload()
  await page.getByText('Open Academic View').click()
  await page.locator('.hero').waitFor()
  ok('Missing scene chunk allows return to academic page')
  await page.unroute('**/assets/Planet-*.js')
  await page.reload()
  await page.locator('.switch').click()
  await page.locator('.about .pin').waitFor()
  await page.evaluate(() => {
    const gl = document.querySelector('canvas').getContext('webgl2')
    const draw = gl.drawElements.bind(gl)
    window.count = 0
    gl.drawElements = (...args) => {
      window.count++
      return draw(...args)
    }
  })
  const pose = async () => page.locator('canvas').getAttribute('data-camera')
  const before = await pose()
  await page.waitForTimeout(1500)
  assert.equal(await page.evaluate(() => window.count), 0)
  await page.waitForFunction(() => window.count > 0, null, { timeout: 16000 })
  await page.waitForTimeout(2200)
  const end = await page.evaluate(() => window.count)
  await page.waitForTimeout(500)
  assert.equal(await pose(), before)
  assert.equal(await page.evaluate(() => window.count), end)
  assert(await page.locator('.about .pin').isVisible())
  ok('No continuous redraw, idle animation ends and keeps the camera and labels still')
  await page.getByRole('button', { name: 'Reduce motion' }).click()
  await page.locator('.projects .pin').focus()
  await page.keyboard.press('Enter')
  await page.locator('dialog[open]').waitFor()
  assert.equal(await page.locator('dialog .close:focus').count(), 1)
  await page.locator('dialog article .permalink').first().click()
  await page.evaluate(() =>
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: async (url) => {
          window.shared = url
        },
      },
    }),
  )
  await page.locator('.detailNav button').click()
  const share = await page.evaluate(() => window.shared)
  assert.equal(share, page.url())
  assert(share.includes('#planet/projects/'))
  await page.reload()
  await page.locator('dialog[open]').waitFor()
  assert.equal(await page.locator('dialog article').count(), 1)
  await page.keyboard.press('Escape')
  await page.locator('.pin').first().waitFor()
  assert.equal(
    await page.locator('[aria-label="Reduce motion"]').getAttribute('aria-pressed'),
    'true',
  )
  ok(
    'Keyboard activation and focus, detail URL passed to clipboard stub, reload, Escape and saved reduced motion',
  )
  await page.evaluate(() =>
    document
      .querySelector('canvas')
      .getContext('webgl2')
      .getExtension('WEBGL_lose_context')
      .loseContext(),
  )
  await page.getByText('Open Academic View').click()
  await page.locator('.hero').waitFor()
  ok('WebGL context loss returns to a working academic page')
  writeFileSync('review/resilience-results.json', JSON.stringify({ results }, null, 2))
} finally {
  await browser.close()
}
