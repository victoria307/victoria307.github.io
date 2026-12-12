import {
  Component,
  type ReactNode,
  useLayoutEffect,
  useEffect,
  useState,
  useRef,
  lazy,
  Suspense,
} from 'react'
import { createRoot } from 'react-dom/client'
import {
  Link2,
  ArrowUpRight,
  BookOpen,
  Mail,
  Linkedin,
  GraduationCap,
  FileText,
  ArrowRight,
  X,
  PawPrint,
  Layers,
  Sprout,
  Award,
  Landmark,
  Users,
  Shapes,
  UserRound,
} from 'lucide-react'
import { Star, LibraryPrint, Mountains } from './Art'
import original from './content.json'
import { request, type Snapshot } from './content'
import './style.css'

const Planet = lazy(() => import('./Planet'))
const { places } = original
const homeTitle = document.title
let data = original
let p = data.profile
const params = new URLSearchParams(location.search)
const pages = import.meta.env.MODE === 'pages'
const preview = !pages && params.has('preview')
const Editor = pages ? null : lazy(() => import('./Editor'))
try {
  if (localStorage.getItem('motion') === 'reduce') document.documentElement.dataset.motion = 'reduce'
} catch {
  /* Use system preference. */
}
type PaperRecord = {
  slug: string
  title: string
  authors: string[]
  journal: string
  year: number
  volume?: string
  season?: string
  issue?: string
  url: string
  summary?: string
}
type ProjectRecord = {
  slug: string
  url: string
  title: string
  period: string
  role: string
  text: string
  tags: string[]
}
let papers: PaperRecord[] = data.papers
let projects: ProjectRecord[] = data.projects
export type Place = keyof typeof places
export const icons = {
  about: UserRound,
  research: Landmark,
  projects: Shapes,
  teaching: GraduationCap,
  service: Users,
  awards: Award,
  dog: PawPrint,
}
const ids = (Object.keys(places) as Place[]).filter((id) => id !== 'dog' || data.dog.enabled)
const nav = ids.filter((k) => places[k][1])
const external = { target: '_blank', rel: 'noopener noreferrer' }

function state() {
  const [first, second, third] = location.hash.slice(1).split('/')
  const planet = first === 'planet'
  const panel = ids.find((id) => id === (planet ? second : first))
  const slug = panel === 'research' || panel === 'projects' ? (planet ? third : second) : undefined
  return { planet, panel, slug, base: planet ? '#planet/' : '#' }
}

function Header({ planet, base, panel }: ReturnType<typeof state>) {
  return (
    <header>
      <div className="shell bar">
        <a href={planet ? '#planet' : '#'} aria-label={p.name + ' home'} className="brand">
          <span>X</span>
          <span>Z</span>
          <Star size={16} />
        </a>
        <nav>
          {nav.map((id) => (
            <a key={id} href={base + id} aria-current={panel === id ? 'page' : undefined}>
              {places[id][1]}
            </a>
          ))}
        </nav>
        <a className="switch" href={planet ? '#' : '#planet'}>
          {planet ? <BookOpen size={19} /> : <Landmark size={19} />}
          {planet ? 'Academic View' : 'Courtyard View'}
        </a>
      </div>
    </header>
  )
}

function Links() {
  return (
    <div className="links">
      {p.email && (
        <a href={'mailto:' + p.email}>
          <Mail />
          Email
        </a>
      )}
      {p.scholar && (
        <a href={p.scholar} {...external}>
          <GraduationCap />
          Google Scholar
        </a>
      )}
      {p.linkedin && (
        <a href={p.linkedin} {...external}>
          <Linkedin />
          LinkedIn
        </a>
      )}
      {p.cv && (
        <a href={p.cv} {...external}>
          <FileText />
          CV <ArrowUpRight size={14} />
        </a>
      )}
    </div>
  )
}

function Portrait() {
  const [lost, setLost] = useState(false)
  return (
    <div className="portrait">
      {p.portrait && !lost ? (
        <img src={p.portrait} onError={() => setLost(true)} alt={p.name} />
      ) : (
        'XZ'
      )}
    </div>
  )
}

function Biography() {
  return (
    <div className="bio">
      {p.bio.map((t) => (
        <p key={t}>{t}</p>
      ))}
    </div>
  )
}

function ItemLink({ id, slug }: { id: 'projects' | 'research'; slug: string }) {
  const url = state().base + id + '/' + slug
  return (
    <a className="permalink" href={url}>
      <Link2 size={15} /> Details
    </a>
  )
}
function Share() {
  const [label, setLabel] = useState('Copy link')
  return (
    <button
      className="permalink"
      type="button"
      onClick={async () => {
        const url = location.origin + location.pathname + location.hash
        try {
          await navigator.clipboard.writeText(url)
          setLabel('Copied')
        } catch {
          window.prompt('Copy this link', url)
        }
      }}
    >
      <Link2 size={15} />
      <span aria-live="polite">{label}</span>
    </button>
  )
}

function Paper({ paper, detail = false }: { paper: (typeof papers)[number]; detail?: boolean }) {
  return (
    <article className="paper">
      <LibraryPrint />
      <div>
        <div className="eyebrow">
          <span>{paper.year}</span>
          <i />
          {paper.journal}
        </div>
        <h3>
          <a {...external} href={paper.url}>
            {paper.title}
          </a>
        </h3>
        <div className="author">{paper.authors.join(', ')}</div>
        {detail && (
          <>
            {paper.issue && (
              <a className="issue" href={paper.issue} {...external}>
                {paper.volume ? 'Volume ' + paper.volume + ', ' : ''}
                {paper.season} {paper.year} <ArrowUpRight size={15} />
              </a>
            )}
            {paper.summary && <p>{paper.summary}</p>}
            {!state().slug && <ItemLink id="research" slug={paper.slug} />}
          </>
        )}
      </div>
      <a className="pdf" {...external} href={paper.url}>
        <FileText size={17} />
        {detail ? 'Read paper' : 'PDF'} <ArrowUpRight size={15} />
      </a>
    </article>
  )
}

function Projects({ detail = false, slug }: { detail?: boolean; slug?: string }) {
  return (
    <div className="projects">
      {projects.map((pr, i) => {
        if (slug && slug !== pr.slug) return null
        const Icon = i % 2 ? Sprout : Layers
        return (
          <article key={pr.slug}>
            <div className="eyebrow">
              <Icon size={20} />
              {pr.role}
            </div>
            <h3>
              {detail ? (
                pr.title
              ) : (
                <a href={'#projects/' + pr.slug}>
                  {pr.title} <ArrowUpRight size={18} />
                </a>
              )}
            </h3>
            <div className="author">{pr.period}</div>
            {detail && (
              <>
                <p>{pr.text}</p>
                {pr.url && (
                  <a className="permalink" {...external} href={pr.url}>
                    Project link <ArrowUpRight size={15} />
                  </a>
                )}
                {!slug && <ItemLink id="projects" slug={pr.slug} />}
                <div className="tags">
                  {pr.tags.map((t) => (
                    <span key={t}>{t}</span>
                  ))}
                </div>
              </>
            )}
          </article>
        )
      })}
    </div>
  )
}

function Academic() {
  return (
    <main>
      <section className="hero">
        <Mountains />
        <div className="shell intro">
          <div className="copy">
            <div className="eyebrow institution">{p.institution}</div>
            <h1>{p.name}</h1>
            <div className="role">
              {p.position} in {p.department}
            </div>
            <Biography />
            <Links />
          </div>
          <a className="cameo" href="#about" aria-label="About Me">
            <Portrait />
            <Star size={29} />
            <Star size={14} />
          </a>
        </div>
      </section>
      <div className="shell lower">
        {papers.length > 0 && (
          <section>
            <div className="heading">
              <h2>{places.research[0]}</h2>
              <a href="#research">
                View {places.research[1].toLowerCase()} <ArrowRight size={17} />
              </a>
            </div>
            <Paper paper={papers[0]} />
          </section>
        )}
        {projects.length > 0 && (
          <section>
            <div className="heading">
              <h2>Projects</h2>
              <a href="#projects">
                View projects <ArrowRight size={17} />
              </a>
            </div>
            <Projects />
          </section>
        )}
        <div className="other">
          {nav.slice(3).map((k) => (
            <a href={'#' + k} key={k}>
              {places[k][0]} <ArrowUpRight size={20} />
            </a>
          ))}
        </div>
        <footer>
          {p.name} <Star size={18} />
          {p.email && <a href={'mailto:' + p.email}>{p.email}</a>}
        </footer>
      </div>
    </main>
  )
}

function Entries({ rows }: { rows: string[][] }) {
  return (
    <div className="entries">
      {rows.map(([title, role, when, description]) => (
        <article key={title}>
          <div className="eyebrow">{when}</div>
          <h3>{title}</h3>
          <div className="author">{role}</div>
          {description && <p>{description}</p>}
        </article>
      ))}
    </div>
  )
}

function Detail({ id, slug }: { id: Place; slug?: string }) {
  if (
    slug &&
    (id === 'projects' || id === 'research') &&
    !data[id === 'projects' ? 'projects' : 'papers'].some((item) => item.slug === slug)
  )
    return (
      <p>
        This entry is unavailable.{' '}
        <a className="permalink" href={state().base + id}>
          Back to {places[id][1]}
        </a>
      </p>
    )
  switch (id) {
    case 'about':
      return (
        <>
          <div className="profile">
            <Portrait />
            <div>
              <h2>{p.name}</h2>
              <p>
                {p.position} in {p.department}
                <br />
                {p.institution}
              </p>
            </div>
          </div>
          <Biography />
          <h3>Research Interests</h3>
          <div className="tags">
            {p.interests.map((t) => (
              <span key={t}>{t}</span>
            ))}
          </div>
          {p.email && (
            <a className="email" href={'mailto:' + p.email}>
              {p.email}
            </a>
          )}
          <Links />
          <h3>Education</h3>
          <Entries rows={p.education} />
        </>
      )
    case 'research':
      return (
        <>
          {!papers.length && <p>Publication details pending.</p>}
          {papers
            .filter((a) => !slug || a.slug === slug)
            .map((paper) => (
              <Paper key={paper.slug} paper={paper} detail />
            ))}
        </>
      )
    case 'projects':
      return projects.length ? <Projects detail slug={slug} /> : <p>Project details pending.</p>
    case 'teaching':
    case 'service':
      return <Entries rows={data[id]} />
    case 'awards':
      return (
        <>
          <Entries rows={data.awards} />
          <h2 className="sub">Research Experience</h2>
          <Entries rows={data.experience} />
        </>
      )
    case 'dog':
      return (
        <div className="album">
          {data.dog.photos.length ? (
            (data.dog.photos as string[]).map((src) => <img key={src} src={src} alt="Dog portrait" />)
          ) : (
            <div className="empty">
              <PawPrint size={50} strokeWidth={1.2} />
              <span>Dog photo pending</span>
            </div>
          )}
          {data.dog.caption && <p>{data.dog.caption}</p>}
        </div>
      )
  }
}

function Panel({ id, close, slug }: { id: Place; close: string; slug?: string }) {
  const dialog = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const node = dialog.current!
    const source = document.activeElement as HTMLElement | null
    const dismiss = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !event.defaultPrevented) location.hash = close
    }
    if (close === '#planet') {
      node.show()
      window.addEventListener('keydown', dismiss)
    } else node.showModal()
    return () => {
      window.removeEventListener('keydown', dismiss)
      node.close()
      requestAnimationFrame(() => {
        if (document.querySelector('dialog[open]')) return
        const next =
          source && source !== document.body && source.isConnected
            ? source
            : document.querySelector<HTMLElement>('nav a[aria-current]')
        next?.focus({ preventScroll: true })
        if (document.activeElement !== next)
          document.querySelector('canvas')?.focus({ preventScroll: true })
      })
    }
  }, [close])
  useLayoutEffect(() => {
    const el = dialog.current!
    el.scrollTop = 0
    el.querySelector<HTMLElement>('.close')?.focus({ preventScroll: true })
  }, [slug, id])
  const Icon = icons[id]
  return (
    <dialog
      ref={dialog}
      aria-label={places[id][0]}
      onCancel={() => {
        location.hash = close
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) location.hash = close
      }}
    >
      <div className="sheet">
        <div className="sheetTop">
          <div className="eyebrow">
            <Icon size={19} />
            {id === 'about' ? places.about[0] : p.name}
          </div>
          <a href={close} aria-label="Close" className="close">
            <X size={20} />
          </a>
        </div>
        <div className="body">
          {id !== 'about' && <h2>{places[id][0]}</h2>}
          {slug && (
            <div className="detailNav">
              <a href={state().base + id}>← All {places[id][1].toLowerCase()}</a>
              <Share key={slug} />
            </div>
          )}
          <Detail id={id} slug={slug} />
        </div>
      </div>
    </dialog>
  )
}

class PlanetBoundary extends Component<{ children: ReactNode }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    return this.state.failed ? (
      <main className="loading">
        3D preview unavailable. <a href="#">Open Academic View</a>
      </main>
    ) : (
      this.props.children
    )
  }
}

function App() {
  const [view, setView] = useState(state)
  useEffect(() => {
    function change() {
      const next = state()
      if (next.planet !== view.planet) window.scrollTo(0, 0)
      setView(next)
    }
    window.addEventListener('hashchange', change)
    return () => window.removeEventListener('hashchange', change)
  }, [view.planet])
  useEffect(() => {
    const item = (view.panel === 'research' ? papers : projects).find((row) => row.slug === view.slug)
    document.title = item
      ? item.title + ' · ' + p.name
      : view.panel || view.planet
        ? (view.panel ? places[view.panel][0] : 'Courtyard View') + ' · ' + p.name
        : homeTitle
  }, [view])
  return (
    <div className={view.planet ? 'world' : ''}>
      {preview && <aside className="previewNote">草稿预览 · 尚未发布</aside>}
      <Header {...view} />
      {view.planet ? (
        <PlanetBoundary>
          <Suspense fallback={<div className="loading">Sculpture garden</div>}>
            <Planet panel={view.panel} />
          </Suspense>
        </PlanetBoundary>
      ) : (
        <Academic />
      )}
      {view.panel && (
        <Panel
          key={view.planet ? 'world' : view.panel}
          id={view.panel}
          slug={view.slug}
          close={view.planet ? '#planet' : '#academic'}
        />
      )}
    </div>
  )
}
const root = createRoot(document.getElementById('root')!)
async function start() {
  if (Editor && params.has('admin')) {
    document.documentElement.lang = 'zh-CN'
    return root.render(
      <Suspense fallback={<p>正在打开编辑器…</p>}>
        <Editor />
      </Suspense>,
    )
  }
  // Pages serves a reviewed snapshot and has no editor or runtime API.
  if (pages) {
    if (p.portrait === '/review-media/portrait.jpg') p.portrait = '/portrait.jpg'
    if (p.cv === '/review-media/cv.pdf') p.cv = '/Xiaoyi_Zhao_CV.pdf'
    root.render(<App />)
    return
  }
  try {
    const fresh = preview
      ? (await request<Snapshot>('editor')).draft
      : await request<typeof original>('content')
    if (!fresh?.profile || !Array.isArray(fresh.papers) || !Array.isArray(fresh.projects))
      throw Error()
    data = fresh
  } catch {
    if (preview)
      return root.render(
        <p className="loading">
          草稿不可用，请<a href="/?admin">登录并保存草稿</a>。
        </p>,
      )
    data = structuredClone(original)
    if (data.profile.cv.startsWith('/review-media/')) data.profile.cv = ''
    if (data.profile.portrait.startsWith('/review-media/')) data.profile.portrait = ''
  }
  p = data.profile
  papers = data.papers
  projects = data.projects
  root.render(<App />)
}
void start()
