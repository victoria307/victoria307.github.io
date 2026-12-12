import type { IncomingMessage, ServerResponse } from 'node:http'
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'
import { join, resolve } from 'node:path'
import {
  existsSync,
  readFileSync,
  writeFileSync,
  renameSync,
  copyFileSync,
  mkdirSync,
  createReadStream,
} from 'node:fs'
import type fallback from '../src/content.json'

type Site = typeof fallback
type State = { revision: number; live: Site; draft?: Site }
type Config = { origin?: string; dir?: string; key?: string }
class Problem extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}
function required(test: unknown, message: string, status = 422): asserts test {
  if (!test) throw new Problem(status, message)
}
const digest = (data: Buffer | string) => createHash('sha256').update(data).digest()
const types: Record<string, string> = {
  pdf: 'application/pdf',
  jpg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
}
const asset = /^\/api\/files\/([a-f0-9]{64}\.(jpg|png|webp|pdf))$/
function decode(input: unknown, base: Site, files: string, local: boolean): Site {
  const obj = (x: unknown) => {
    required(x && typeof x === 'object' && !Array.isArray(x), '请检查数据格式')
    return x as Record<string, unknown>
  }
  const list = (x: unknown) => {
    required(Array.isArray(x) && x.length <= 200, '请检查条目数')
    return x as unknown[]
  }
  const text = (x: unknown, key: string, optional = false) => {
    if (optional && x == null) return ''
    required(typeof x === 'string' && x.length <= 12000 && (optional || x.trim()), '请检查 ' + key)
    return x.trim()
  }
  const lines = (x: unknown, key: string) => list(x).map((v) => text(v, key))
  const rows = (x: unknown, key: string) =>
    list(x).map((row) => {
      const fields = list(row)
      required(fields.length >= 3 && fields.length <= 4, '请检查 ' + key)
      return fields.map((v, i) => text(v, key, i === 3))
    })
  const link = (x: unknown, key: string, optional = true) => {
    const url = text(x, key, optional)
    if (url)
      required(
        /^https?:\/\//i.test(url) && URL.canParse(url) && !/\s/.test(url),
        '请填写完整网址 ' + key,
      )
    return url
  }
  function file(x: unknown, kind: 'portrait' | 'cv') {
    const path = text(x, kind, true)
    if (
      !path ||
      (local &&
        path === (kind === 'portrait' ? '/review-media/portrait.jpg' : '/review-media/cv.pdf'))
    )
      return path
    const match = path.match(asset)
    if (match) {
      required(
        (match[2] === 'pdf') === (kind === 'cv') && existsSync(join(files, match[1])),
        '文件不存在或类型不匹配',
      )
      return path
    }
    return link(path, kind)
  }
  const s = obj(input),
    p = obj(s.profile)
  const profile = {
    name: text(p.name, '姓名'),
    position: text(p.position, '身份'),
    department: text(p.department, '院系'),
    institution: text(p.institution, '学校'),
    bio: lines(p.bio, '简介'),
    interests: lines(p.interests, '研究兴趣'),
    education: rows(p.education, '教育'),
    email: text(p.email, '邮箱', true),
    linkedin: link(p.linkedin, 'LinkedIn'),
    scholar: link(p.scholar, 'Scholar'),
    portrait: file(p.portrait, 'portrait'),
    cv: file(p.cv, 'cv'),
  }
  required(profile.bio.length, '请填写简介')
  required(!profile.email || /^[^\s@?&]+@[^\s@?&]+\.[^\s@?&]+$/.test(profile.email), '请检查邮箱')
  const slugs = new Set<string>()
  function slug(x: unknown, kind: string) {
    const value = text(x, '网址短名')
    required(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value) && value.length <= 100 && !slugs.has(kind + value),
      '短名须唯一，只用小写英文、数字和连字符',
    )
    slugs.add(kind + value)
    return value
  }
  const papers = list(s.papers).map((item) => {
    const a = obj(item),
      year = Number(a.year)
    required(Number.isInteger(year) && year >= 1000 && year <= 9999, '请填写四位年份')
    const authors = lines(a.authors, '作者')
    required(authors.length, '请填写作者')
    return {
      year,
      authors,
      slug: slug(a.slug, 'paper'),
      title: text(a.title, '论文标题'),
      journal: text(a.journal, '发表载体'),
      volume: text(a.volume, '卷号', true),
      season: text(a.season, '期次', true),
      issue: link(a.issue, '期刊目录'),
      summary: text(a.summary, '摘要', true),
      url: link(a.url, '论文原文', false),
    }
  })
  const projects = list(s.projects).map((item) => {
    const a = obj(item)
    return {
      slug: slug(a.slug, 'project'),
      title: text(a.title, '项目标题'),
      role: text(a.role, '角色'),
      period: text(a.period, '时间'),
      text: text(a.text, '项目介绍'),
      tags: lines(a.tags, '标签'),
      url: link(a.url, '项目链接'),
    }
  })
  return {
    profile,
    papers,
    projects,
    places: base.places,
    dog: { enabled: false, photos: [], caption: '' },
    teaching: rows(s.teaching, '教学'),
    service: rows(s.service, '服务'),
    awards: rows(s.awards, '奖项'),
    experience: rows(s.experience, '经历'),
  }
}
async function body(req: IncomingMessage, limit: number) {
  const chunks: Buffer[] = []
  let size = 0
  for await (const chunk of req) {
    size += chunk.length
    required(size <= limit, '文件或内容超过大小限制', 413)
    chunks.push(chunk)
  }
  return Buffer.concat(chunks)
}
async function json(req: IncomingMessage, limit = 1024 * 1024) {
  required(req.headers['content-type']?.split(';')[0] === 'application/json', '需要 JSON', 415)
  const raw = await body(req, limit)
  try {
    return JSON.parse(raw.toString('utf8'))
  } catch {
    throw new Problem(400, '无法读取 JSON')
  }
}
function mediaType(bytes: Buffer) {
  const head = bytes.subarray(0, 16).toString('hex')
  if (head.startsWith('ffd8ff') && bytes.subarray(-2).toString('hex') === 'ffd9') return 'jpg'
  if (
    head.startsWith('89504e470d0a1a0a') &&
    bytes.subarray(12, 16).toString() === 'IHDR' &&
    bytes.subarray(-8, -4).toString() === 'IEND'
  )
    return 'png'
  if (
    head.startsWith('52494646') &&
    bytes.subarray(8, 12).toString() === 'WEBP' &&
    bytes.readUInt32LE(4) + 8 === bytes.length
  )
    return 'webp'
  if (bytes.subarray(0, 5).toString() === '%PDF-' && bytes.subarray(-1024).includes('%%EOF'))
    return 'pdf'
  return ''
}

export function makeApi(config: Config = {}) {
  const local = !config.origin
  const dir = resolve(config.dir || '../.xiaoyi-private')
  const files = join(dir, 'files'),
    file = join(dir, 'state.json'),
    keyfile = join(dir, 'editor-key.txt')
  const base: Site = JSON.parse(readFileSync(resolve('src/content.json'), 'utf8'))
  if (!local || !existsSync(resolve('.local/portrait.jpg'))) base.profile.portrait = ''
  if (!local || !existsSync(resolve('.local/cv.pdf'))) base.profile.cv = ''
  const read = (): State =>
    existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : { revision: 0, live: base }
  function save(state: State) {
    mkdirSync(dir, { recursive: true, mode: 0o700 })
    if (existsSync(file)) {
      const backups = join(dir, 'history')
      mkdirSync(backups, { recursive: true })
      copyFileSync(file, join(backups, Date.now() + '-' + state.revision + '.json'))
    }
    const temp = join(dir, randomBytes(12).toString('hex') + '.tmp')
    writeFileSync(temp, JSON.stringify(state, null, 2), { mode: 0o600, flag: 'wx' })
    renameSync(temp, file)
  }
  const sessions = new Map<string, { expires: number; fingerprint: string }>()
  let attempts = 0,
    until = 0
  return async function api(req: IncomingMessage, res: ServerResponse, next: () => void) {
    const path = (req.url || '').split('?')[0]
    if (!path.startsWith('/api/') && !path.startsWith('/review-media/')) return next()
    res.setHeader('Cache-Control', 'private, no-store')
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('Cross-Origin-Resource-Policy', 'same-origin')
    const send = (value: unknown, status = 200) =>
      res
        .writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' })
        .end(JSON.stringify(value))
    try {
      const host = req.headers.host || ''
      const origin = config.origin || 'http://' + host
      required(
        local
          ? /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host)
          : host === new URL(origin).host,
        '无效的站点地址',
        403,
      )
      const isPost = req.method === 'POST'
      required(isPost || req.method === 'GET' || req.method === 'HEAD', '不支持此操作', 405)
      if (isPost)
        required(
          req.headers.origin === origin && req.headers['x-xiaoyi-editor'] === '1',
          '仅允许本站写入',
          403,
        )
      const key =
        config.key || (local && existsSync(keyfile) ? readFileSync(keyfile, 'utf8').trim() : '')
      const enabled = key.length >= 32
      const fingerprint = digest(key).toString('hex')
      const cookie = local ? 'xz_' + (host.split(':').at(-1) || 'local') : '__Host-xz'
      const token =
        req.headers.cookie
          ?.split(/;\s*/)
          .find((c) => c.startsWith(cookie + '='))
          ?.slice(cookie.length + 1) ?? ''
      const now = Date.now()
      for (const [k, v] of sessions)
        if (v.expires <= now || v.fingerprint !== fingerprint) sessions.delete(k)
      const signed = enabled && sessions.has(token)
      function setCookie(value: string, seconds: number) {
        res.setHeader(
          'Set-Cookie',
          cookie +
            '=' +
            value +
            '; Path=/; HttpOnly; SameSite=Strict; Max-Age=' +
            seconds +
            (local ? '' : '; Secure'),
        )
      }
      if (path === '/api/status' && !isPost) return send({ enabled, signed, local })
      if (path === '/api/login' && isPost) {
        required(enabled, '编辑器未配置', 503)
        if (now > until) {
          attempts = 0
          until = now + 60000
        }
        required(attempts < 8, '尝试次数过多，请稍后重试', 429)
        attempts++
        const data = await json(req, 4096)
        required(
          typeof data?.key === 'string' && timingSafeEqual(digest(data.key), digest(key)),
          '登录密钥不正确',
          401,
        )
        attempts = 0
        const id = randomBytes(32).toString('hex')
        sessions.delete(token)
        sessions.set(id, { expires: now + 3600000, fingerprint })
        setCookie(id, 3600)
        return send({ ok: true })
      }
      if (path === '/api/logout' && isPost) {
        sessions.delete(token)
        setCookie('', 0)
        return send({ ok: true })
      }
      if (!isPost && path === '/api/content') return send(read().live)
      const media = path.match(asset)
      if (!isPost && (media || path.startsWith('/review-media/'))) {
        const state = read()
        const variants = signed && state.draft ? [state.live, state.draft] : [state.live]
        const allowed = variants.some((s) => [s.profile.cv, s.profile.portrait].includes(path))
        const review = local && ['/review-media/cv.pdf', '/review-media/portrait.jpg'].includes(path)
        required((media && (allowed || signed)) || (review && allowed), '文件不存在', 404)
        const filename = media ? join(files, media[1]) : resolve('.local', path.split('/').at(-1)!)
        required(existsSync(filename), '文件不存在', 404)
        const ext = path.split('.').at(-1)!
        res.setHeader('Content-Type', types[ext])
        res.setHeader('Content-Security-Policy', "default-src 'none'; sandbox")
        if (ext === 'pdf')
          res.setHeader('Content-Disposition', 'attachment; filename="Xiaoyi_Zhao_CV.pdf"')
        if (req.method === 'HEAD') return res.end()
        return createReadStream(filename)
          .on('error', () => res.destroy())
          .pipe(res)
      }
      required(signed, '请登录编辑器', 401)
      if (path === '/api/editor' && !isPost) return send(read())
      required(isPost, '未找到', 404)
      if (path === '/api/upload/cv' || path === '/api/upload/portrait') {
        const cv = path.endsWith('/cv')
        const raw = await body(req, (cv ? 12 : 8) * 1024 * 1024)
        const ext = mediaType(raw)
        required(
          ext && types[ext] === req.headers['content-type'] && cv === (ext === 'pdf'),
          '文件格式不正确',
          415,
        )
        mkdirSync(files, { recursive: true, mode: 0o700 })
        const name = digest(raw).toString('hex') + '.' + ext
        if (!existsSync(join(files, name)))
          writeFileSync(join(files, name), raw, { flag: 'wx', mode: 0o600 })
        return send({ path: '/api/files/' + name })
      }
      const input = await json(req)
      const state = read()
      required(state.revision === input?.revision, '版本已更新，请重新载入后再编辑', 409)
      if (path === '/api/draft') state.draft = decode(input.content, base, files, local)
      else if (path === '/api/publish') {
        required(state.draft, '请先保存草稿')
        state.live = decode(state.draft, base, files, local)
        delete state.draft
      } else if (path === '/api/discard') delete state.draft
      else throw new Problem(404, '未找到')
      state.revision++
      save(state)
      return send(state)
    } catch (err) {
      if (err instanceof Problem) return send({ error: err.message }, err.status)
      return send({ error: '无法读写本机数据，请检查文件和权限' }, 500)
    }
  }
}
