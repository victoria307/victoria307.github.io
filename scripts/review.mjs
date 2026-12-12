import { chromium } from 'playwright-core'
import { strict as assert } from 'node:assert'
import { mkdirSync, readFileSync, writeFileSync, readdirSync } from 'node:fs'

const dev = process.argv.includes('--dev')
const origin = dev ? 'http://127.0.0.1:5173/' : 'http://127.0.0.1:4180/'
const data = JSON.parse(readFileSync('src/content.json', 'utf8'))
const ids = Object.keys(data.places).filter((id) => id !== 'dog' || data.dog.enabled)
const checks = [],
  errors = [],
  images = []
const ok = (msg) => {
  checks.push(msg)
  console.log('PASS', msg)
}
mkdirSync('review/island/panels', { recursive: true })
if (!dev) {
  const built = readdirSync('dist', { recursive: true })
  assert(!built.some((n) => /\.(jpe?g|pdf|png|webp)$/i.test(n)))
  ok('No local photos, screenshots or CV in dist')
}
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
})
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 960 } })
  page.setDefaultTimeout(10000)
  page.on('pageerror', (e) => errors.push(String(e)))
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text())
  })
  page.on('request', (r) => {
    if (!r.url().startsWith(origin) && r.url().startsWith('http'))
      errors.push('External request ' + r.url())
  })
  const ready = async () => {
    await page.evaluate(async () => {
      await document.fonts.ready
      await Promise.all([...document.images].map((i) => i.decode()))
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    })
  }
  async function snap(name, fullPage = false) {
    await ready()
    await page.screenshot({ path: 'review/island/panels/' + name + '.png', fullPage, timeout: 30000 })
    images.push(name)
  }
  async function panel(id) {
    await page.locator('dialog[open]').waitFor()
    if (await page.locator('.planet').count()) await page.locator('.stage:not(.flying)').waitFor()
    assert.equal(await page.locator('dialog').getAttribute('aria-label'), data.places[id][0])
    assert.equal(
      await page.locator('dialog').evaluate((d) => d.scrollWidth <= d.clientWidth + 1),
      true,
    )
    if (id === 'about') {
      assert.deepEqual(await page.locator('dialog .bio p').allTextContents(), data.profile.bio)
      await links('dialog')
    }
  }
  async function close() {
    await page.locator('dialog .close').click()
    await page.locator('dialog').waitFor({ state: 'detached' })
    if (await page.locator('.planet').count()) await still()
  }
  async function links(parent) {
    for (const href of [
      data.profile.scholar,
      data.profile.linkedin,
      data.profile.cv,
      data.profile.email ? 'mailto:' + data.profile.email : '',
    ].filter(Boolean)) {
      assert.equal(await page.locator(parent + ' .links a[href="' + href + '"]').count(), 1)
    }
  }
  const controls = page.locator('.rotation-tools')
  const stick = page.locator('.joystick')
  const still = async () => {
    await page.locator('.stage:not(.turning):not(.grabbing):not(.flying)').waitFor()
    await ready()
  }
  const center = async (locator) => {
    const { x, y, width, height } = await locator.boundingBox()
    return [x + width / 2, y + height / 2]
  }
  const drag = async (x, y, dx, dy) => {
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x + dx, y + dy, { steps: 2 })
    await page.waitForTimeout(130)
    await page.mouse.up()
    await still()
    assert.equal(new URL(page.url()).hash, '#planet')
    assert.equal(await page.locator('dialog').count(), 0)
  }
  const home = async () => {
    await page.keyboard.press('Home')
    await still()
    await page.locator('.about .pin').waitFor()
  }
  const camera = () => page.locator('canvas').getAttribute('data-camera')
  const zoom = async () => Number(await page.locator('canvas').getAttribute('data-zoom'))
  const position = () => page.locator('canvas').getAttribute('data-position')
  const canvasShot = () =>
    page.screenshot({
      clip:
        page.viewportSize().width > 700
          ? { x: 405, y: 105, width: 630, height: page.viewportSize().height - 198 }
          : { x: 18, y: 125, width: 352, height: 527 },
    })
  // Wait for the CSS return, which can start late with software WebGL.
  const recentered = () =>
    page.waitForFunction(() => {
      const el = document.querySelector('.knob')
      const t = new DOMMatrix(getComputedStyle(el).transform)
      return Math.hypot(t.m41, t.m42) < 1
    })
  const offset = async () => {
    const [x, y] = await center(stick)
    const [kx, ky] = await center(page.locator('.knob'))
    return [kx - x, ky - y]
  }
  await page.goto(origin)
  await page.locator('.hero').waitFor()
  await ready()
  assert.deepEqual(await page.locator('.hero .bio p').allTextContents(), data.profile.bio)
  assert.equal(await page.locator('nav a[href="#research"]').textContent(), 'Publications')
  assert.equal(await page.locator('.heading h2').first().textContent(), 'Publications')
  await links('.hero')
  if (data.papers.length)
    assert.equal(await page.locator('.paper .pdf').getAttribute('href'), data.papers[0].url)
  for (const [filename, href] of [
    ['cv.pdf', data.profile.cv],
    ['portrait.jpg', data.profile.portrait],
  ]) {
    if (!href) continue
    const r = await page.request.get(origin + href.slice(1))
    assert.equal(r.status(), 200)
    assert.deepEqual(await r.body(), readFileSync('.local/' + filename))
  }
  ok('Academic bio, local original files, labelled links and journal PDF URL')
  await snap('academic')
  await snap('academic-full', true)
  for (const id of ids.filter((id) => id !== 'dog')) {
    await page.locator('nav a[href="#' + id + '"]').click()
    await panel(id)
    await snap('panel-' + id)
    await close()
  }
  ok('6 academic navigation panels open and close')
  await page.locator('.switch').click()
  await page.locator('.pin').first().waitFor()
  await snap('overview')
  const frame = await canvasShot()
  const initial = await camera()
  const originOfQueen = await position()
  await page.waitForTimeout(500)
  assert(frame.equals(await canvasShot()))
  ok('Static front view has identical pixels in two samples')
  const context = await page.locator('canvas').evaluate((c) => !!c.getContext('webgl2'))
  assert(context)
  async function hit(id, x, y) {
    const element = await page.evaluate(([x, y]) => document.elementFromPoint(x, y)?.tagName, [x, y])
    assert.equal(element, 'CANVAS', 'hit must bypass HTML labels for ' + id)
    await page.mouse.click(x, y)
    await page.waitForTimeout(120)
    assert.equal(new URL(page.url()).hash, '#planet/' + id, 'mesh ' + id)
    await panel(id)
    if (['dog', 'about'].includes(id)) await snap('courtyard-' + id)
    await close()
    ok('3D mesh opens ' + id + ' (' + x + ', ' + y + ')')
  }
  await page.mouse.move(720, 502)
  await page.locator('output:visible').waitFor()
  assert.equal(await page.locator('output').textContent(), 'About Me')
  await hit('about', 720, 502)
  assert.equal(await camera(), initial)
  assert(await page.locator('canvas:focus').count())
  ok('Hover, panel focus and camera return')
  if (!data.dog.enabled) {
    assert.equal(await page.locator('dialog, .annotation.dog, a[href$="dog"]').count(), 0)
    ok('No companion hotspot or label')
  }
  await hit('research', 512, 275)
  await hit('projects', 925, 262)
  await hit('research', 467, 430)
  await hit('projects', 977, 425)
  await hit('teaching', 361, 487)
  await hit('awards', 1071, 495)
  await hit('service', 720, 241)
  const pins = async () =>
    new Set(
      await page
        .locator('.pin:visible')
        .evaluateAll((nodes) => nodes.map((n) => n.hash.split('/')[1])),
    )
  assert.deepEqual(await pins(), new Set(ids))
  assert.equal(await page.locator('.research .pin').textContent(), 'Publications')
  for (const id of ids) {
    await page.locator('.pin[href="#planet/' + id + '"]').click()
    await panel(id)
    await close()
  }
  ok('All six entries visible and selectable without moving the camera')
  await page.getByRole('button', { name: 'View from above' }).click()
  await still()
  assert.notEqual(await camera(), initial)
  assert.deepEqual(await pins(), new Set(ids))
  await snap('raised')
  await home()
  assert.equal(await camera(), initial)
  ok('Raised view, all six labels and overview')
  await drag(720, 502, 105, 70)
  // Tooltips can appear while the camera stays put.
  // Check the camera and lower stonework separately from those layers.
  const sampleBase = () => page.screenshot({ clip: { x: 595, y: 620, width: 245, height: 92 } })
  const poseAfterDrag = await camera()
  assert.notEqual(poseAfterDrag, initial)
  const afterDragBase = await sampleBase()
  const panned = await canvasShot()
  assert(!panned.equals(frame))
  await page.waitForTimeout(450)
  assert.equal(await camera(), poseAfterDrag)
  assert(afterDragBase.equals(await sampleBase()))
  await page.locator('.reset').click()
  await still()
  assert.equal(await camera(), initial)
  await drag(...(await center(page.locator('.research .pin'))), 150, 50)
  await home()
  assert.equal(await camera(), initial)
  ok(
    'Drags from queen and label do not open a panel. No idle rotation. Button and Home reset exactly',
  )
  const [jx, jy] = await center(stick)
  await page.mouse.move(jx, jy)
  await page.mouse.down()
  await page.mouse.move(jx + 9, jy - 9)
  await page.locator('.stage.turning').waitFor()
  const small = Math.hypot(...(await offset()))
  await page.mouse.move(jx + 72, jy - 72)
  const [mx, my] = await offset()
  assert(mx > 0 && my < 0 && Math.abs(mx + my) < 1)
  assert(small > 8 && small < Math.hypot(mx, my))
  assert(Math.hypot(mx, my) <= (await stick.boundingBox()).width * 0.25)
  await snap('joystick')
  await page.mouse.up()
  await page.waitForTimeout(370)
  await still()
  await recentered()
  assert(Math.hypot(...(await offset())) < 1)
  const poseAfterStick = await camera()
  assert.notEqual(poseAfterStick, initial)
  const afterStickBase = await sampleBase()
  const settled = await canvasShot()
  assert(!settled.equals(frame))
  await page.waitForTimeout(380)
  assert.equal(await camera(), poseAfterStick)
  assert(afterStickBase.equals(await sampleBase()))
  ok('Diagonal joystick, bounded knob, spring return and stop')
  await home()
  await stick.focus()
  await page.keyboard.down('ArrowRight')
  await page.keyboard.down('ArrowDown')
  await page.locator('.stage.turning').waitFor()
  await page.waitForTimeout(250)
  await page.keyboard.up('ArrowDown')
  await page.keyboard.up('ArrowRight')
  await page.waitForTimeout(300)
  await still()
  assert(!frame.equals(await canvasShot()))
  await home()
  assert.equal(await camera(), initial)
  ok('Simultaneous arrow keys and Home')
  await page.mouse.move(700, 530)
  await page.mouse.wheel(0, -200)
  await page.waitForTimeout(400)
  await still()
  const wheel = await zoom()
  assert(wheel > 1)
  await page.locator('.zoom button').first().click()
  await ready()
  assert((await zoom()) > wheel)
  for (let i = 0; i < 8; i++) await page.keyboard.press('=')
  await ready()
  assert.equal(await zoom(), 2.45)
  for (let i = 0; i < 10; i++) await page.keyboard.press('-')
  await ready()
  assert.equal(await zoom(), 0.78)
  await home()
  assert.equal(await zoom(), 1)
  ok('Wheel, zoom button, plus/minus keys and both bounds')
  await page.mouse.click(568, 624)
  await page.keyboard.press('w')
  await still()
  assert.equal(await position(), originOfQueen)
  assert.equal(await page.locator('dialog, .walking').count(), 0)
  ok('Off-path tap and W leave the queen at rest')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await hit('about', 740, 510)
  assert.equal(await camera(), initial)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  ok('Extended queen target and reduced-motion return')
  await page.setViewportSize({ width: 1440, height: 630 })
  await ready()
  await drag(720, 370, 45, -14)
  const beforePanel = await camera()
  await page.locator('.about .pin').click()
  await panel('about')
  assert(await controls.isHidden())
  const text = await page.locator('dialog .bio p').first().boundingBox()
  await page.mouse.move(text.x + 2, text.y + 12)
  await page.mouse.down()
  await page.mouse.move(text.x + 161, text.y + 12, { steps: 3 })
  await page.mouse.up()
  assert((await page.evaluate(() => window.getSelection().toString())).length > 2)
  await page.mouse.wheel(0, 400)
  await page.waitForFunction(() => document.querySelector('dialog').scrollTop > 0)
  await page.keyboard.press('ArrowUp')
  await page.keyboard.press('Home')
  await close()
  await still()
  assert(await controls.isVisible())
  assert.equal(beforePanel, await camera())
  ok('Reading hides controls. Selection, scroll and keyboard leave the orbital pose unchanged')
  await page.setViewportSize({ width: 1440, height: 960 })
  await page.locator('.switch').click()
  await page.locator('.hero').waitFor()
  ok('View switching in both directions')
  for (const id of ids) {
    await page.goto(origin + '#' + id)
    await page.reload()
    await panel(id)
    await close()
  }
  for (const [id, entry] of [
    ['research', data.papers[0]],
    ['projects', data.projects[1]],
  ]) {
    await page.goto(origin + '#' + id + '/' + entry.slug)
    await page.reload()
    await panel(id)
    assert.equal(await page.locator('dialog h3').first().textContent(), entry.title)
    assert.equal(await page.locator('dialog article').count(), 1)
    await page.locator('.detailNav a').click()
    await page.locator('.detailNav').waitFor({ state: 'detached' })
    await close()
  }
  ok('Paper and project details survive reload, link to list')
  await page.goto(origin + '#planet/research')
  await page.reload()
  await panel('research')
  await close()
  await page.locator('.pin').first().waitFor()
  ok('Reload on ' + ids.length + ' section links and #planet/research')
  if (!data.dog.enabled) {
    for (const hash of ['#dog', '#planet/dog']) {
      await page.goto(origin + hash)
      await ready()
      assert.equal(await page.locator('dialog, .annotation.dog').count(), 0)
    }
    await page.goto(origin + '#planet')
    await page.locator('.pin').first().waitFor()
    ok('Both old dog panel links disabled')
  }
  await page.setViewportSize({ width: 390, height: 844 })
  await ready()
  await page.evaluate(() => document.activeElement.blur())
  assert.deepEqual(await pins(), new Set(ids))
  await snap('mobile-overview')
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 2 })
  const touch = (type, x, y) =>
    cdp.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: x === undefined ? [] : [{ x, y, id: 1 }],
    })
  const start = await canvasShot()
  await touch('touchStart', 195, 439)
  await touch('touchMove', 155, 377)
  await touch('touchMove', 45, 423)
  await touch('touchEnd')
  await page.waitForTimeout(350)
  await still()
  assert(!start.equals(await canvasShot()))
  assert.equal(new URL(page.url()).hash, '#planet')
  await snap('mobile-panned')
  const [sx, sy] = await center(stick)
  await touch('touchStart', sx, sy)
  await touch('touchMove', sx - 36, sy - 29)
  await page.locator('.stage.turning').waitFor()
  await touch('touchCancel')
  await still()
  await page.waitForTimeout(250)
  await recentered()
  assert(Math.hypot(...(await offset())) < 1)
  const [rx, ry] = await center(page.locator('.reset'))
  await touch('touchStart', rx, ry)
  await touch('touchEnd')
  await page.locator('.about .pin').waitFor()
  await still()
  assert.equal(await camera(), initial)
  const pinch = (type, a, b) =>
    cdp.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: [
        { x: a, y: 440, id: 1 },
        { x: b, y: 440, id: 2 },
      ],
    })
  await touch('touchStart', 145, 440)
  await pinch('touchStart', 145, 235)
  await pinch('touchMove', 110, 270)
  await touch('touchEnd')
  await page.waitForTimeout(300)
  await still()
  assert((await zoom()) > 1.4)
  assert.equal(await page.locator('dialog').count(), 0)
  await home()
  ok('Two-finger pinch zoom without opening an entry')
  await touch('touchStart', 195, 439)
  await touch('touchEnd')
  await panel('about')
  assert(await controls.isHidden())
  await close()
  await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: false })
  await cdp.detach()
  ok('Emulated touch drag, stick cancellation, reset and queen tap on mobile')
  await page.locator('.switch').click()
  await page.locator('.hero').waitFor()
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= 390))
  await snap('mobile-academic', true)
  for (const id of ids) {
    await page.goto(origin + '#' + id)
    await panel(id)
    if (id === 'about') await snap('mobile-about')
    await close()
  }
  ok('390 x 844 layout and ' + ids.length + ' dialog widths')
  assert.deepEqual(errors, [])
  ok('No page errors, console errors or external HTTP requests')
  const version = browser.version()
  writeFileSync(
    'review/island/panels/results.json',
    JSON.stringify({ version, renderer: 'Chrome headless · SwiftShader', checks, images }, null, 2),
  )
  writeFileSync(
    'review/island/panels/index.html',
    '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Xiaoyi Zhao · 视觉审阅</title><style>body{background:#f6f4ef;color:#253f55;font:16px system-ui;margin:4%}nav{line-height:2.3}a{color:inherit;margin-right:18px}figure{margin:2rem 0}figcaption{margin-bottom:1rem}img{display:block;max-width:100%;box-shadow:0 6px 36px #23354b12}</style><h1>Xiaoyi Zhao · 第二阶段审阅</h1><nav>' +
      images.map((n) => '<a href="#' + n + '">' + n + '</a>').join('') +
      '</nav>' +
      images
        .map(
          (n) =>
            '<figure id="' +
            n +
            '"><figcaption>' +
            n +
            '　<a href="#">↑</a></figcaption><a href="' +
            n +
            '.png"><img loading="lazy" src="' +
            n +
            '.png" alt="' +
            n +
            '"></a></figure>',
        )
        .join(''),
  )
  console.log(version, checks.length, 'checks and', images.length, 'screenshots')
} finally {
  await browser.close()
}
