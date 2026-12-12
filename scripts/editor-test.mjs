import { chromium } from 'playwright-core'
import { strict as assert } from 'node:assert'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { randomBytes } from 'node:crypto'
import {
  copyFileSync,
  mkdtempSync,
  writeFileSync,
  readdirSync,
  readFileSync,
  existsSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
const key = randomBytes(32).toString('base64url')
const dir = mkdtempSync(join(tmpdir(), 'xz-test-'))
const origin = 'http://127.0.0.1:4189'
const checks = []
function ok(msg) {
  checks.push(msg)
  console.log('PASS', msg)
}
let server
async function start(storage = dir, auth = key) {
  server = spawn(process.execPath, ['server/serve.mjs'], {
    windowsHide: true,
    env: {
      ...process.env,
      PORT: '4189',
      SITE_EDITOR_KEY: auth,
      SITE_DATA_DIR: storage,
      SITE_ORIGIN: '',
    },
  })
  server.stderr.pipe(process.stderr)
  await Promise.race([
    once(server.stdout, 'data'),
    once(server, 'exit').then(() => {
      if (server.exitCode !== null && server.exitCode !== 0) throw Error('Test server failed')
    }),
  ])
}
async function stop() {
  if (server && server.exitCode == null) {
    const closed = once(server, 'exit')
    server.kill()
    await closed
  }
}
const browser = await chromium.launch({ channel: 'chrome', headless: true })
try {
  await start()
  const page = await browser.newPage({ viewport: { width: 1280, height: 920 } })
  page.setDefaultTimeout(8000)
  const errors = []
  page.on('pageerror', (e) => errors.push(String(e)))
  const api = (path) => origin + '/api/' + path
  const get = async (path) => (await fetch(api(path))).json()
  const baseline = await get('content')
  const headers = { Origin: origin, 'X-Xiaoyi-Editor': '1' }
  assert.equal((await fetch(api('editor'))).status, 401)
  assert.equal((await fetch(api('draft'), { method: 'POST', headers })).status, 401)
  assert.equal((await fetch(api('draft'), { method: 'POST' })).status, 403)
  ok('Private API requires login and same-origin writes')
  const click = (name) => page.getByRole('button', { name, exact: true }).click()
  const message = (text) => page.locator('.notice').filter({ hasText: text }).waitFor()
  const sign = async (value) => {
    await page.locator('input[name=key]').fill(value)
    await click('登录')
  }
  await page.goto(origin + '/?admin')
  await page.locator('input[name=key]').waitFor()
  const png = await page.screenshot()
  const pdf = await page.pdf()
  await sign('invalid')
  await message('登录密钥不正确')
  await sign(key)
  await page.locator('.workspace').waitFor()
  assert((await page.context().cookies()).some((c) => c.httpOnly && c.sameSite === 'Strict'))
  await page.screenshot({ path: 'review/editor.png' })
  ok('Invalid key rejected, valid key signs in with an HttpOnly session')
  const intro = 'Local draft test for both views.'
  await page.getByLabel(/英文简介/).fill(intro)
  await click('项目')
  await page
    .getByLabel(/项目介绍/)
    .first()
    .fill('We edited the description.')
  await click('新增条目')
  await page.getByLabel('项目标题').last().fill('Example only')
  await page
    .getByLabel(/网址短名/)
    .last()
    .fill('example')
  await page.getByLabel('角色').last().fill('Test')
  await page.getByLabel('时间').last().fill('2026')
  await page
    .getByLabel(/项目介绍/)
    .last()
    .fill('Draft only.')
  await click('论文')
  await page.getByLabel('论文标题').first().fill('Test paper')
  await click('链接与文件')
  await page.getByLabel('LinkedIn').fill('https://example.com/profile')
  const send = (kind, type, body) =>
    page.request.post(api(kind), { headers: { ...headers, 'Content-Type': type }, data: body })
  assert.equal((await send('upload/cv', 'application/pdf', png)).status(), 415)
  await page
    .locator('input[type=file]')
    .first()
    .setInputFiles({ name: 'sample.png', mimeType: 'image/png', buffer: png })
  await message('文件已写入')
  await page
    .locator('input[type=file]')
    .last()
    .setInputFiles({ name: 'sample.pdf', mimeType: 'application/pdf', buffer: pdf })
  await page
    .locator('input[type=file]')
    .last()
    .evaluate((e) => e.blur())
  await page.waitForFunction(() =>
    [...document.querySelectorAll('.record input')].some(
      (i) => i.value.endsWith('.pdf') && i.value.startsWith('/api/files/'),
    ),
  )
  await click('保存草稿')
  await message('已保存草稿')
  const saved = await (await page.request.get(api('editor'))).json()
  assert.equal(saved.draft.projects.length, baseline.projects.length + 1)
  assert.equal(saved.draft.papers[0].title, 'Test paper')
  assert.equal(saved.draft.profile.linkedin, 'https://example.com/profile')
  assert.deepEqual(await get('content'), baseline)
  const { portrait, cv } = saved.draft.profile
  for (const url of [portrait, cv]) assert.equal((await fetch(origin + url)).status, 404)
  assert.equal(
    (await send('draft', 'application/json', { revision: 0, content: baseline })).status(),
    409,
  )
  const invalid = structuredClone(baseline)
  invalid.profile.linkedin = 'javascript:void(0)'
  assert.equal(
    (await send('draft', 'application/json', { revision: 1, content: invalid })).status(),
    422,
  )
  ok('Stored draft isolated, uploads private, invalid file, stale version and unsafe link rejected')
  const pending = page.waitForEvent('popup')
  await page.getByRole('link', { name: '预览' }).click()
  const preview = await pending
  await preview.locator('.hero .bio p').waitFor()
  assert.equal(await preview.locator('.hero .bio p').textContent(), intro)
  await preview.locator('.cameo').click()
  await preview.locator('dialog .bio p').waitFor()
  assert.equal(await preview.locator('dialog .bio p').textContent(), intro)
  await preview.close()
  await page.reload()
  await page.locator('.workspace').waitFor()
  assert.equal(await page.getByLabel(/英文简介/).inputValue(), intro)
  ok('Saved draft survives refresh. Preview shares the site and About content')
  page.on('dialog', (dialog) => dialog.accept())
  await click('发布到本机')
  await message('已发布到本机')
  assert.deepEqual(await get('content'), saved.draft)
  for (const [url, raw] of [
    [portrait, png],
    [cv, pdf],
  ])
    assert(raw.equals(Buffer.from(await (await fetch(origin + url)).arrayBuffer())))
  await click('项目')
  await page.getByRole('button', { name: '移除' }).last().click()
  await click('保存草稿')
  await message('已保存草稿')
  await click('放弃草稿')
  await message('已恢复')
  assert.equal((await get('content')).projects.length, baseline.projects.length + 1)
  assert(readdirSync(join(dir, 'history')).length >= 3)
  assert(!readFileSync(join(dir, 'state.json'), 'utf8').includes(key))
  await click('退出')
  await page.locator('[name=key]').waitFor()
  assert.equal((await page.request.get(api('editor'))).status(), 401)
  ok('Publish, exact PNG/PDF bytes, remove, discard, snapshot and logout')
  await stop()
  await start()
  assert.deepEqual(await get('content'), saved.draft)
  await page.goto(origin + '/#projects/example')
  await page.locator('dialog article').waitFor()
  assert.equal(await page.locator('dialog article h3').textContent(), 'Example only')
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(origin + '/?admin')
  await sign(key)
  await page.locator('.workspace').waitFor()
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= 390))
  assert.deepEqual(errors, [])
  ok('Persistent after process restart, new direct URL and narrow editor')
  assert(existsSync(join(dir, 'state.json')))
  await stop()
  const restore = mkdtempSync(join(tmpdir(), 'xz-recovery-'))
  const savedFile = readdirSync(join(dir, 'history')).find((f) => f.endsWith('-2.json'))
  copyFileSync(join(dir, 'history', savedFile), join(restore, 'state.json'))
  await start(restore, '')
  assert.deepEqual(await get('status'), { local: true, signed: false, enabled: false })
  assert.deepEqual(await get('content'), baseline)
  await page.reload()
  await page.getByText(/编辑服务尚未就绪/).waitFor()
  await page.getByText('返回网站').click()
  await page.locator('.hero').waitFor()
  ok('Restored previous live JSON in isolation, site readable with no configured key')
  writeFileSync(
    'review/editor-results.json',
    JSON.stringify({ scope: 'isolated local Node service', checks }, null, 2),
  )
} finally {
  await browser.close()
  await stop()
}
