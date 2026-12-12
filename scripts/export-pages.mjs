// Text-only export. The public photo and CV are maintained directly on GitHub.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

if (process.argv.includes('--media')) {
  throw Error('Local media export is disabled. Keep the GitHub portrait and CV unchanged.')
}
const seed = 'src/content.json'
const file = resolve('../.xiaoyi-private/state.json')
const published = JSON.parse(readFileSync(seed, 'utf8'))
const { portrait, cv } = published.profile
if (portrait !== '/review-media/portrait.jpg' || cv !== '/review-media/cv.pdf')
  throw Error('Check the public media references against the latest main before exporting text.')
if (existsSync(file)) {
  const { live } = JSON.parse(readFileSync(file, 'utf8'))
  if (live.dog.enabled || live.dog.photos.length || live.dog.caption)
    throw Error('Companion data must stay private')
  // Preserve the two public references even if a local upload, URL, or removal
  // is currently selected in the editor. Pages maps them to its tracked files.
  Object.assign(live.profile, { portrait, cv })
  writeFileSync(seed, JSON.stringify(live, null, 2) + '\n')
}
console.log('Review src/content.json. The GitHub portrait and CV were left untouched.')
