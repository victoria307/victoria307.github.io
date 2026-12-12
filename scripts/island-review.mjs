// Start pnpm dev first. This script only writes to the ignored local review directory.
import { chromium } from 'playwright-core'
import { strict as assert } from 'node:assert'
import { mkdirSync } from 'node:fs'
const dir = 'review/island/'
mkdirSync(dir, { recursive: true })
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
})
try {
  for (const mobile of [false, true]) {
    const width = mobile ? 390 : 1440,
      height = mobile ? 844 : 960
    const page = await browser.newPage({
      viewport: { width, height },
      hasTouch: mobile,
      isMobile: mobile,
      deviceScaleFactor: mobile ? 2 : 1,
    })
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text())
    })
    page.setDefaultTimeout(30000)
    const target = page.locator('canvas')
    const camera = () => target.getAttribute('data-camera')
    const position = () => target.getAttribute('data-position')
    const zoom = () => target.getAttribute('data-zoom')
    const idle = async () => {
      await page.waitForFunction(() => !document.querySelector('.turning,.flying,.grabbing'))
      await page.evaluate(
        () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r()))),
      )
    }
    const shot = async (name) => {
      await idle()
      await page.evaluate(() =>
        Promise.all([document.fonts.ready, ...Array.from(document.images, (i) => i.decode())]),
      )
      await page.screenshot({ path: dir + (mobile ? 'mobile-' : '') + name + '.png' })
    }
    const tap = (x, y) => (mobile ? page.touchscreen.tap(x, y) : page.mouse.click(x, y))
    const show = async (id) => {
      await page.locator('dialog[open]').waitFor()
      await page.waitForFunction(
        () => document.querySelector('canvas').dataset.camera?.split(',')[2] === '1.00000',
      )
      assert.equal(new URL(page.url()).hash, '#planet/' + id)
      assert(await page.locator('.stage[inert]').count())
      assert(await page.locator('.rotation-tools').isHidden())
      const r = await page.locator('dialog').boundingBox()
      assert.equal(Math.round(r.x), mobile ? 0 : 840)
      assert.equal(Math.round(r.y), mobile ? 380 : 84)
      assert(await page.locator('dialog').evaluate((el) => el.scrollWidth <= el.clientWidth + 1))
    }
    const close = async () => {
      await page.keyboard.press('Escape')
      await page.waitForSelector('dialog', { state: 'detached' })
      await idle()
    }
    await page.goto('http://127.0.0.1:5173/#planet')
    await page.waitForSelector('.about .pin')
    const origin = await position(),
      pose = await camera()
    assert.equal(await page.locator('.pin:visible').count(), 6)
    await shot('overview')
    await page.getByRole('button', { name: 'View underside' }).click()
    assert(Number((await camera()).split(',')[3]) < 0)
    assert.equal(await page.locator('.pin:visible').count(), 0)
    await shot('underside')
    await page.keyboard.press('Home')
    await idle()
    assert.equal(await camera(), pose)
    await tap(width / 2, mobile ? 434 : 502)
    await show('about')
    await shot('details')
    // Changing sections must keep the island, reader and camera mounted.
    await page.evaluate(() => {
      window.panel = document.querySelector('dialog')
      window.replayed = false
      new MutationObserver(() => {
        if (document.querySelector('.flying')) window.replayed = true
      }).observe(document.querySelector('.stage'), { attributes: true })
    })
    const left = await camera()
    await page.locator('nav a[href="#planet/research"]').click()
    await page.locator('dialog article').first().waitFor()
    await show('research')
    await shot('publication')
    assert.equal(await camera(), left)
    assert(
      await page.evaluate(
        () => !window.replayed && document.querySelector('dialog') === window.panel,
      ),
    )
    await close()
    assert.equal(await camera(), pose)
    // Use the exposed stone path leading to the teaching hall. Dragging
    // from the same point should orbit instead of issuing a second slide.
    const px = mobile ? 131 : 538,
      py = mobile ? 462 : 571
    await tap(px, py)
    await page.waitForFunction((o) => document.querySelector('canvas').dataset.position !== o, origin)
    await idle()
    const moved = await position()
    assert(Number(moved.split(',')[0]) < -1.6)
    assert.equal(await camera(), pose)
    assert.equal(new URL(page.url()).hash, '#planet')
    await shot('queen-path')
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.keyboard.press('q')
    await show('research')
    assert.notEqual(await position(), moved)
    const entrance = await position()
    await close()
    assert.equal(await position(), entrance)
    await page.keyboard.press('Home')
    assert.equal(await position(), origin)
    // A tap on the paving, the 3D facade and its label must dock identically.
    // These are screen points in the two fixed overview viewports above.
    const docks = new Set()
    for (const [id, desktopPoints, mobilePoints] of [
      ['research', [598, 484, 507, 289], [152, 431, 121, 353]],
      ['projects', [842, 484, 931, 265], [238, 431, 275, 364]],
      ['teaching', [492, 572, 377, 490], [115, 462, 91, 437]],
      ['awards', [946, 570, 1064, 487], [274, 461, 317, 433]],
      ['service', [720, 421, 720, 265], [195, 409, 196, 357]],
    ]) {
      const [x, y, bx, by] = mobile ? mobilePoints : desktopPoints
      const label = page.locator('.' + id + ' .pin')
      let dock
      for (const activate of [
        () => tap(x, y),
        () => tap(bx, by),
        () => (mobile ? label.tap() : label.click()),
      ]) {
        await activate()
        await show(id)
        dock ??= await position()
        assert.notEqual(dock, origin)
        assert.equal(await position(), dock)
        await close()
        assert.equal(await position(), dock)
        await page.keyboard.press('Home')
        await idle()
        assert.equal(await position(), origin)
      }
      docks.add(dock)
    }
    assert.equal(docks.size, 5)
    await page.mouse.move(px, py)
    await page.mouse.down()
    await page.mouse.move(px + 48, py + 16)
    await page.mouse.up()
    await idle()
    assert.notEqual(await camera(), pose)
    assert.equal(await position(), origin)
    assert.equal(new URL(page.url()).hash, '#planet')
    await page.keyboard.press('=')
    await idle()
    const rotated = await camera(),
      mag = await zoom()
    await page.locator('nav a[href="#planet/projects"]').click()
    await show('projects')
    assert.equal(await page.locator('.flying').count(), 0)
    await page.keyboard.press('q')
    await page.keyboard.press('b')
    await page.keyboard.press('Home')
    await close()
    assert.equal(await camera(), rotated)
    assert.equal(await zoom(), mag)
    assert.equal(await position(), origin)
    assert.deepEqual(errors, [])
    console.log(
      mobile ? 'Mobile' : 'Desktop',
      'PASS: island, underside, layout, navigation, queen slide, drag, zoom, reduced motion, restore',
    )
    await page.close()
  }
} finally {
  await browser.close()
}
