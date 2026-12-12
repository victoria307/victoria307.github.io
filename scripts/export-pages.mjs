// Manual export from the local published version. Does not commit or upload.
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { chromium } from 'playwright-core'
const seed = 'src/content.json'
const store = resolve('../.xiaoyi-private')
const file = resolve(store, 'state.json')
const data = existsSync(file)
  ? JSON.parse(readFileSync(file, 'utf8')).live
  : JSON.parse(readFileSync(seed, 'utf8'))
const withMedia = process.argv.includes('--media')
const paths = { portrait: '/review-media/portrait.jpg', cv: '/review-media/cv.pdf' }
const media = {}
for (const kind of ['cv', 'portrait']) {
  const url = data.profile[kind]
  if (!url || url.startsWith('https://')) continue
  const upload = url.match(/^\/api\/files\/([a-f0-9]{64}\.(?:jpg|png|webp|pdf))$/)
  if (url !== paths[kind] && !upload) throw Error('Check ' + kind + ' URL before exporting')
  if (upload && !withMedia) throw Error('Review the new files before running export:pages --media')
  if (withMedia) {
    const filename = upload
      ? resolve(store, 'files', upload[1])
      : resolve('.local', kind === 'cv' ? 'cv.pdf' : 'portrait.jpg')
    media[kind] = readFileSync(filename)
  }
  data.profile[kind] = paths[kind]
}
if (data.dog.enabled || data.dog.photos.length || data.dog.caption)
  throw Error('Companion data must stay private')
if (media.cv && !media.cv.subarray(0, 5).equals(Buffer.from('%PDF-'))) throw Error('Expected PDF')
if (media.portrait) {
  // Encode the same composition for the web. No EXIF, resizing only.
  const browser = await chromium.launch({ channel: 'chrome', headless: true })
  try {
    const page = await browser.newPage()
    const output = await page.evaluate(async (base64) => {
      const photo = new Image()
      photo.src = 'data:image/jpeg;base64,' + base64
      await photo.decode()
      const factor = Math.min(1, 1800 / Math.max(photo.width, photo.height))
      const canvas = document.createElement('canvas')
      canvas.width = Math.round(photo.width * factor)
      canvas.height = Math.round(photo.height * factor)
      const ctx = canvas.getContext('2d')
      ctx.imageSmoothingQuality = 'high'
      ctx.fillStyle = '#faf9f5'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      ctx.drawImage(photo, 0, 0, canvas.width, canvas.height)
      return canvas.toDataURL('image/jpeg', 0.91).split(',')[1]
    }, media.portrait.toString('base64'))
    media.portrait = Buffer.from(output, 'base64')
  } finally {
    await browser.close()
  }
}
mkdirSync('pages', { recursive: true })
if (media.cv) writeFileSync('pages/Xiaoyi_Zhao_CV.pdf', media.cv)
if (media.portrait) writeFileSync('pages/portrait.jpg', media.portrait)
if (existsSync(file)) writeFileSync(seed, JSON.stringify(data, null, 2) + '\n')
console.log('Prepared local snapshot. Review src/content.json and pages before pushing.')
