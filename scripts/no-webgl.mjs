import { chromium } from 'playwright-core'
import { strict as assert } from 'node:assert'

const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--disable-webgl'],
})
try {
  const page = await browser.newPage()
  await page.goto('http://127.0.0.1:4180/#planet')
  await page.locator('.planet .loading a').waitFor({ timeout: 8000 })
  assert.equal(await page.locator('canvas').evaluate((c) => !!c.getContext('webgl2')), false)
  await page.locator('.planet .loading a').click()
  await page.locator('.hero h1').waitFor()
  await page.locator('nav a[href="#research"]').click()
  await page.locator('dialog .paper .pdf').waitFor()
  console.log('PASS · WebGL disabled, return link opens Academic View and Research')
} finally {
  await browser.close()
}
