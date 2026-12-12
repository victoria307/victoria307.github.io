import { mkdirSync, existsSync, writeFileSync } from 'node:fs'
import { randomBytes } from 'node:crypto'
import { resolve } from 'node:path'
const dir = resolve('../.xiaoyi-private')
const path = resolve(dir, 'editor-key.txt')
mkdirSync(dir, { recursive: true, mode: 0o700 })
if (!existsSync(path))
  writeFileSync(path, randomBytes(32).toString('base64url') + '\n', { flag: 'wx', mode: 0o600 })
console.log('本机编辑密钥文件（请保密）', path)
