// Compare the same camera pose across a held drag, release and rest.
// Only instrument the test page. No GPU readback is added to the site.
import { chromium } from 'playwright-core'
import { strict as assert } from 'node:assert'
import { mkdirSync, writeFileSync } from 'node:fs'

const baseline = process.argv.includes('--baseline')
const loggia = process.argv.includes('--loggia')
const folder =
  (loggia ? 'review/loggia/clarity/' : 'review/island/clarity/') + (baseline ? 'before' : 'after')
mkdirSync(folder, { recursive: true })
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
})
const results = []
try {
  for (const [name, width, height, dpr] of [
    ['desktop', 1440, 960, 1],
    ['mobile', 390, 844, 3],
  ]) {
    const mobile = name === 'mobile'
    const page = await browser.newPage({
      viewport: { width, height },
      deviceScaleFactor: dpr,
      hasTouch: mobile,
      isMobile: mobile,
    })
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    page.setDefaultTimeout(16000)
    await page.addInitScript(() => {
      const api = WebGL2RenderingContext.prototype
      const clear = api.clear
      const passes = []
      window.passes = passes
      api.clear = function (...args) {
        if (this.canvas.closest?.('.stage')) {
          const [, , w, h] = this.getParameter(this.VIEWPORT)
          passes.push([
            w,
            h,
            this.getParameter(this.SAMPLES),
            !!this.getParameter(this.FRAMEBUFFER_BINDING),
          ])
        }
        return clear.apply(this, args)
      }
      window.inspectScene = () => {
        const c = document.querySelector('canvas')
        const gl = c.getContext('webgl2')
        const rect = c.getBoundingClientRect()
        return {
          display: [rect.width, rect.height],
          buffer: [gl.drawingBufferWidth, gl.drawingBufferHeight],
          camera: c.dataset.camera,
          pins: [...document.querySelectorAll('.pin')].filter(
            (p) => getComputedStyle(p).visibility === 'visible',
          ).length,
          passes: passes.splice(0),
        }
      }
      document.addEventListener(
        'pointerup',
        () => {
          window.atRelease = window.inspectScene()
        },
        true,
      )
    })
    if (loggia) {
      // Exercise the sample with the existing pointer controller in this
      // test context only. No change to the regular site's navigation.
      await page.route(/\/src\/scene\/garden\.ts(?:\?t=\d+)?$/, (route) =>
        route.fulfill({
          contentType: 'text/javascript',
          body: `
          import { buildGarden as create } from '/src/scene/garden.ts?original'
          import { loggia, loggiaPlanting } from '/src/scene/loggia.ts'
          export function buildGarden(canvas){
            window.testingLoggia=true
            return create(canvas,{structure:loggia,planting:loggiaPlanting})
          }
        `,
        }),
      )
    }
    await page.goto('http://127.0.0.1:5173/#planet')
    await page.waitForSelector('.pin')
    if (loggia) assert(await page.evaluate(() => window.testingLoggia))
    const inspect = () => page.evaluate(() => window.inspectScene())
    const shot = async (phase) =>
      page.screenshot({ path: folder + '/' + name + '-' + phase + '.png', timeout: 30000 })
    const rest = () => page.waitForSelector('.stage:not(.turning):not(.flying)')
    const client = await page.context().newCDPSession(page)
    const send = (type, x, y) =>
      client.send('Input.dispatchTouchEvent', { type, touchPoints: x ? [{ x, y, id: 1 }] : [] })
    const initial = await inspect()
    const x = width / 2,
      y = height / 2
    if (mobile) await send('touchStart', x, y)
    else {
      await page.mouse.move(x, y)
      await page.mouse.down()
    }
    for (const n of [1, 2, 3]) {
      const dx = mobile ? 14 + 2 * n : 14 * n,
        dy = mobile ? 7 + n : 7 * n
      if (mobile) await send('touchMove', x + dx, y + dy)
      else await page.mouse.move(x + dx, y + dy)
      await page.waitForSelector('.stage.turning')
    }
    await page.evaluate(
      () =>
        new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))),
    )
    const drag = await inspect()
    assert.notEqual(drag.camera, initial.camera)
    // Hold briefly to remove momentum from the comparison. The pointer is still
    // captured, so the interaction rendering path remains active.
    const held = await shot('drag')
    if (mobile) await send('touchEnd')
    else await page.mouse.up()
    const release = await page.evaluate(() => window.atRelease)
    const immediate = await shot('release')
    await rest()
    await page.waitForTimeout(320)
    const settled = await inspect()
    const still = await shot('rest')
    assert.equal(settled.camera, drag.camera)
    // Compare the scene itself rather than unrelated browser-composited
    // elements such as the translucent background and the sticky header.
    // Measure differences on all three channels in the centre of the court.
    const changes = await page.evaluate(
      async ({ png, mobile }) => {
        const area = mobile ? [0.16, 0.37, 0.68, 0.25] : [0.24, 0.18, 0.52, 0.49]
        const data = await Promise.all(
          png.map(async (input) => {
            const image = new Image()
            image.src = 'data:image/png;base64,' + input
            await image.decode()
            const { width, height } = image
            const ctx = new OffscreenCanvas(width, height).getContext('2d')
            ctx.drawImage(image, 0, 0)
            return ctx.getImageData(
              area[0] * width,
              area[1] * height,
              area[2] * width,
              area[3] * height,
            ).data
          }),
        )
        return data.slice(1).map((pixels) => {
          let sum = 0,
            max = 0
          for (let i = 0; i < pixels.length; i++) {
            if (i % 4 === 3) continue
            const delta = Math.abs(pixels[i] - data[0][i])
            sum += delta
            max = Math.max(max, delta)
          }
          return { max, mean: sum / (pixels.length * 0.75) }
        })
      },
      { png: [held, immediate, still].map((img) => img.toString('base64')), mobile },
    )
    const item = {
      changes,
      name,
      dpr,
      initial,
      drag,
      release,
      settled,
      equalFrames: [held.equals(immediate), held.equals(still)],
    }
    console.log(JSON.stringify(item))
    results.push(item)
    if (!baseline) {
      for (const frame of [drag, release, settled]) {
        assert.deepEqual(frame.buffer, initial.buffer)
        assert.equal(frame.pins, 6)
      }
      assert(
        changes.every(({ max, mean }) => max <= 2 && mean < 0.1),
        'Same-pose scene differs beyond compositing rounding',
      )
      assert.equal(drag.passes.filter((p) => p[3] && p[0] !== p[1]).length >= 2, true)
      const verifyPasses = (frames) => {
        const offscreen = frames.filter((p) => p[3] && p[0] !== p[1])
        assert(offscreen.length)
        assert(
          offscreen.every(
            (p) =>
              p[2] === initial.passes.find((pass) => pass[3] && pass[0] !== pass[1])[2] &&
              p[2] > 0 &&
              p[0] === initial.buffer[0] &&
              p[1] === initial.buffer[1],
          ),
        )
      }
      verifyPasses(drag.passes)
      assert(!drag.passes.some((p) => p[0] === p[1]), 'Rotation should reuse the fixed shadow map')
      await page.keyboard.press('Home')
      await rest()
      await inspect()
      await shot('overview')
      const start = await page.locator('canvas').getAttribute('data-position')
      await page.keyboard.press('w')
      await rest()
      assert.equal(await page.locator('canvas').getAttribute('data-position'), start)
      assert.equal(await page.locator('.walking').count(), 0)
      const shadow = mobile && !loggia ? 1024 : 2048
      assert(initial.passes.some((p) => p[0] === shadow && p[1] === shadow))
      const point = await page.locator('.about .point').boundingBox()
      const tap = [point.x + point.width / 2, point.y + point.height / 2 - (mobile ? 20 : 51)]
      if (mobile) await page.touchscreen.tap(...tap)
      else await page.mouse.click(...tap)
      await page.waitForSelector('dialog[aria-label="About Me"]')
      await page.waitForSelector('.stage:not(.flying)')
      await shot('about')
      const focused = await inspect()
      verifyPasses(focused.passes)
      console.log(name, 'PASS · static queen, shadow reuse, About Me picking and focus')
    }
    assert.deepEqual(errors, [])
    await page.close()
  }
} finally {
  writeFileSync(folder + '/measurements.json', JSON.stringify(results, null, 2))
  await browser.close()
}
