import { useState, useEffect, type ReactNode } from 'react'
import { request, type Site, type Snapshot } from './content'
import { ExternalLink, ArrowUp, Trash2, Plus, LogOut, Save } from 'lucide-react'
import './editor.css'

const sections = {
  profile: '个人介绍',
  media: '链接与文件',
  papers: '论文',
  projects: '项目',
  education: '教育',
  teaching: '教学',
  service: '领导与服务',
  awards: '奖项',
  experience: '研究经历',
}
type Section = keyof typeof sections
type Access = { enabled: boolean; signed: boolean; local: boolean }
const asLines = (s: string) => (s ? s.split('\n') : [])
function field(label: string, value: string, change: (s: string) => void, rows = 0) {
  return (
    <label>
      {label}
      {rows ? (
        <textarea rows={rows} value={value} onChange={(e) => change(e.target.value)} />
      ) : (
        <input value={value} onChange={(e) => change(e.target.value)} />
      )}
    </label>
  )
}
function repeat<T>(
  items: T[],
  empty: T,
  render: (item: T) => ReactNode,
  change: (fn: () => void) => void,
) {
  return (
    <>
      {items.map((item, i) => (
        <section className="record" key={i}>
          <div className="tools">
            <strong>条目 {i + 1}</strong>
            {i > 0 && (
              <button
                onClick={() =>
                  change(() => {
                    items.splice(i - 1, 0, ...items.splice(i, 1))
                  })
                }
              >
                <ArrowUp />
                上移
              </button>
            )}
            <button
              onClick={() => {
                if (window.confirm('移除这条记录？保存并发布后才会影响网站。'))
                  change(() => items.splice(i, 1))
              }}
            >
              <Trash2 />
              移除
            </button>
          </div>
          {render(item)}
        </section>
      ))}
      <button className="add" onClick={() => change(() => items.push(empty))}>
        <Plus />
        新增条目
      </button>
    </>
  )
}

export default function Editor() {
  const [access, grant] = useState<Access>()
  const [snapshot, load] = useState<Snapshot>()
  const [working, setWorking] = useState<Site>()
  const [tab, open] = useState<Section>('profile')
  const [notice, say] = useState('')
  const [busy, lock] = useState(false)
  const [dirty, mark] = useState(false)
  function show(s: Snapshot) {
    load(s)
    setWorking(structuredClone(s.draft ?? s.live))
    mark(false)
  }
  async function run(fn: () => Promise<void>) {
    lock(true)
    say('')
    try {
      await fn()
    } catch (err) {
      const message = err instanceof Error ? err.message : '操作未完成'
      if (message === '请登录编辑器') grant((a) => a && { ...a, signed: false })
      say(message)
    } finally {
      lock(false)
    }
  }
  useEffect(() => {
    void run(async () => {
      const status = await request<Access>('status')
      grant(status)
      if (status.signed) show(await request<Snapshot>('editor'))
    })
  }, [])
  useEffect(() => {
    if (!dirty) return
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault()
      e.returnValue = true
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])
  const status = (
    <p className="notice" role="status">
      {busy ? '正在处理…' : notice}
    </p>
  )
  if (!access?.signed || !snapshot || !working) {
    return (
      <main className="editor login">
        <div className="eyebrow">Xiaoyi Zhao · Studio</div>
        <h1>网站编辑</h1>
        {access?.enabled ? (
          <form
            onSubmit={(e) => {
              e.preventDefault()
              const key = new FormData(e.currentTarget).get('key')
              e.currentTarget.reset()
              void run(async () => {
                await request('login', { key })
                if (!working) show(await request<Snapshot>('editor'))
                grant({ ...access, signed: true })
              })
            }}
          >
            <label>
              编辑密钥
              <input type="password" required name="key" autoComplete="current-password" />
            </label>
            {access.local && <p>使用本机密钥文件中的一行文字。请勿分享该文件。</p>}
            <button className="primary" disabled={busy}>
              登录
            </button>
          </form>
        ) : (
          !busy && <p>编辑服务尚未就绪。请按维护文档连接服务，网站仍可阅读。</p>
        )}
        {status}
        <a href="/">返回网站 ↗</a>
      </main>
    )
  }
  const data = working,
    p = data.profile
  const change = (mutate: () => void) => {
    mutate()
    setWorking({ ...data })
    mark(true)
    say('')
  }
  function save(op: 'draft' | 'publish' | 'discard') {
    if (op === 'discard' && !confirm('放弃编辑和草稿，恢复到当前站点版本？')) return
    if (
      op === 'publish' &&
      !confirm(access?.local ? '将已保存的草稿发布到本机网站？' : '将已保存的草稿发布到当前站点？')
    )
      return
    void run(async () => {
      const s = await request<Snapshot>(op, {
        revision: snapshot?.revision,
        content: op === 'draft' ? data : undefined,
      })
      show(s)
      say(
        op === 'draft'
          ? '已保存草稿，可在新窗口预览。'
          : op === 'discard'
            ? '已恢复站点版本。'
            : access?.local
              ? '已发布到本机网站。'
              : '已发布。',
      )
    })
  }
  function media(kind: 'portrait' | 'cv') {
    const photo = kind === 'portrait'
    return (
      <section className="record" key={kind}>
        {photo && p.portrait && <img src={p.portrait} alt="头像预览" />}
        {field(photo ? '头像地址' : 'CV 地址', p[kind], (s) => change(() => (p[kind] = s)))}
        <label>
          {photo ? '上传头像 · JPG、PNG、WebP，最多 8 MB' : '替换 CV · PDF，最多 12 MB'}
          <input
            type="file"
            accept={photo ? 'image/jpeg,image/png,image/webp' : 'application/pdf'}
            onChange={(e) => {
              const file = e.currentTarget.files?.[0]
              e.currentTarget.value = ''
              if (file)
                void run(async () => {
                  if (file.size > (photo ? 8 : 12) * 1024 * 1024) throw Error('文件过大')
                  if (photo) {
                    const image = await createImageBitmap(file)
                    image.close()
                  }
                  const result = await request<{ path: string }>('upload/' + kind, file)
                  change(() => (p[kind] = result.path))
                  say('文件已写入站点存储，请保存草稿后预览。')
                })
            }}
          />
        </label>
      </section>
    )
  }
  function fields() {
    switch (tab) {
      case 'profile':
        return (
          <>
            {field('姓名', p.name, (s) => change(() => (p.name = s)))}
            <div className="pair">
              {field('身份', p.position, (s) => change(() => (p.position = s)))}
              {field('学校', p.institution, (s) => change(() => (p.institution = s)))}
            </div>
            {field('院系', p.department, (s) => change(() => (p.department = s)))}
            {field(
              '英文简介 · 每行一段',
              p.bio.join('\n'),
              (s) => change(() => (p.bio = asLines(s))),
              8,
            )}
            {field(
              '研究兴趣 · 每行一项',
              p.interests.join('\n'),
              (s) => change(() => (p.interests = asLines(s))),
              4,
            )}
          </>
        )
      case 'media':
        return (
          <>
            {field('邮箱', p.email, (s) => change(() => (p.email = s)))}
            {field('Google Scholar', p.scholar, (s) => change(() => (p.scholar = s)))}
            {field('LinkedIn', p.linkedin, (s) => change(() => (p.linkedin = s)))}
            <p>可以填入网址或选择文件。请只使用获准展示的资料，清空地址可隐藏链接。</p>
            {media('portrait')}
            {media('cv')}
          </>
        )
      case 'papers':
        return repeat(
          data.papers,
          {
            slug: '',
            title: '',
            year: new Date().getFullYear(),
            authors: [],
            journal: '',
            volume: '',
            season: '',
            url: '',
            issue: '',
            summary: '',
          },
          (a) => (
            <>
              {field('论文标题', a.title, (s) => change(() => (a.title = s)))}
              {field('网址短名 · 已分享的链接请保持不变', a.slug, (s) => change(() => (a.slug = s)))}
              {field(
                '作者 · 按顺序每行一人',
                a.authors.join('\n'),
                (s) => change(() => (a.authors = asLines(s))),
                2,
              )}
              <div className="pair">
                {field('发表载体', a.journal, (s) => change(() => (a.journal = s)))}
                {field('年份', String(a.year || ''), (s) => change(() => (a.year = Number(s))))}
                {field('卷号', a.volume, (s) => change(() => (a.volume = s)))}
                {field('期次', a.season, (s) => change(() => (a.season = s)))}
              </div>
              {field('论文原文网址', a.url, (s) => change(() => (a.url = s)))}
              {field('期刊目录网址', a.issue, (s) => change(() => (a.issue = s)))}
              {field('摘要', a.summary, (s) => change(() => (a.summary = s)), 4)}
            </>
          ),
          change,
        )
      case 'projects':
        return repeat(
          data.projects,
          { slug: '', title: '', role: '', period: '', text: '', tags: [], url: '' },
          (a) => (
            <>
              {field('项目标题', a.title, (s) => change(() => (a.title = s)))}
              {field('网址短名 · 已分享的链接请保持不变', a.slug, (s) => change(() => (a.slug = s)))}
              <div className="pair">
                {field('角色', a.role, (s) => change(() => (a.role = s)))}
                {field('时间', a.period, (s) => change(() => (a.period = s)))}
              </div>
              {field('项目介绍 · 请核对 I 或 we', a.text, (s) => change(() => (a.text = s)), 6)}
              {field(
                '标签 · 每行一个',
                a.tags.join('\n'),
                (s) => change(() => (a.tags = asLines(s))),
                3,
              )}
              {field('项目网址 · 选填', a.url, (s) => change(() => (a.url = s)))}
            </>
          ),
          change,
        )
      default:
        return repeat(
          tab === 'education' ? p.education : data[tab],
          ['', '', ''],
          (row) => (
            <>
              {field('标题', row[0], (s) => change(() => (row[0] = s)))}
              {field('单位或角色', row[1], (s) => change(() => (row[1] = s)))}
              {field('时间', row[2], (s) => change(() => (row[2] = s)))}
              {field('说明 · 选填', row[3] || '', (s) => change(() => (row[3] = s)), 3)}
            </>
          ),
          change,
        )
    }
  }
  return (
    <main className="editor">
      <div className="tools">
        <strong>Xiaoyi Zhao / {access.local ? '本机编辑' : '网站编辑'}</strong>
        <a target="_blank" rel="noreferrer" href="/">
          查看网站 <ExternalLink />
        </a>
        <button
          disabled={busy}
          onClick={() => {
            if (dirty && !confirm('尚有未保存的修改，仍要退出？')) return
            void run(async () => {
              await request('logout', {})
              grant({ ...access, signed: false })
              mark(false)
              load(undefined)
              setWorking(undefined)
            })
          }}
        >
          <LogOut />
          退出
        </button>
      </div>
      <div className="workspace">
        <aside>
          {(Object.keys(sections) as Section[]).map((k) => (
            <button
              key={k}
              aria-pressed={k === tab}
              onClick={() => {
                open(k)
                window.scrollTo(0, 0)
              }}
            >
              {sections[k]}
            </button>
          ))}
        </aside>
        <fieldset disabled={busy}>
          <h1>{sections[tab]}</h1>
          {fields()}
        </fieldset>
      </div>
      <div className="savebar">
        <div className="tools">
          <strong>
            {dirty ? '有未保存的修改' : snapshot.draft ? '草稿已保存' : '与网站一致'} · v
            {snapshot.revision}
          </strong>
          {(dirty || snapshot.draft) && (
            <button disabled={busy} onClick={() => save('discard')}>
              放弃草稿
            </button>
          )}
          <button disabled={busy || !dirty} onClick={() => save('draft')}>
            <Save />
            保存草稿
          </button>
          {snapshot.draft && !dirty && (
            <a href="/?preview" target="_blank" rel="noreferrer">
              预览 <ExternalLink />
            </a>
          )}
          <button
            className="primary"
            disabled={busy || dirty || !snapshot.draft}
            onClick={() => save('publish')}
          >
            {access.local ? '发布到本机' : '发布到站点'}
          </button>
        </div>
        {status}
      </div>
    </main>
  )
}
