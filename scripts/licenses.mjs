import { readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
const req = createRequire(import.meta.url)
const deps = Object.keys(JSON.parse(readFileSync('package.json', 'utf8')).dependencies)
const notices = deps.map((key) => {
  const path = join('node_modules', key)
  const ver = JSON.parse(readFileSync(join(path, 'package.json'), 'utf8')).version
  return key + ' ' + ver + '\n\n' + readFileSync(join(path, 'LICENSE'), 'utf8')
})
const scheduler = dirname(
  req.resolve('scheduler/package.json', { paths: [dirname(req.resolve('react-dom'))] }),
)
notices.push('scheduler\n\n' + readFileSync(join(scheduler, 'LICENSE'), 'utf8'))
writeFileSync(
  'public/THIRD-PARTY-NOTICES.txt',
  notices.join('\n\n-------------------------------\n\n'),
)
