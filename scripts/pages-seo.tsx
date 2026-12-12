import { renderToStaticMarkup } from 'react-dom/server'
import { papers, places, profile } from '../src/content.json'

const home = 'https://victoria307.github.io/'
const person = home + '#person'
const portrait = home + 'portrait.jpg'

// The panels are fragments of one page, not separate HTTP resources.
export const crawlFiles = {
  'robots.txt': `User-agent: *\nAllow: /\nSitemap: ${home}sitemap.xml\n`,
  'sitemap.xml': `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${home}</loc></url>
</urlset>
`,
}

function structuredData(description: string) {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': home + '#website',
        url: home,
        name: profile.name,
        description,
        author: { '@id': person },
        about: { '@id': person },
      },
      {
        '@type': 'Person',
        '@id': person,
        name: profile.name,
        url: home,
        image: portrait,
        jobTitle: profile.position,
        knowsAbout: profile.interests,
        sameAs: [profile.linkedin, profile.scholar].filter(Boolean),
        affiliation: {
          '@type': 'CollegeOrUniversity',
          name: profile.institution,
          url: 'https://www.vt.edu/',
          department: {
            '@type': 'Organization',
            name: 'Department of ' + profile.department,
            url: 'https://aaec.vt.edu/',
          },
        },
      },
      ...papers.map((paper) => ({
        '@type': 'ScholarlyArticle',
        headline: paper.title,
        url: paper.url,
        datePublished: String(paper.year),
        author: paper.authors.map((name) =>
          name === profile.name ? { '@id': person } : { '@type': 'Person', name },
        ),
        isPartOf: { '@type': 'Periodical', name: paper.journal },
      })),
    ],
  }
}

// Use only the public snapshot. Visitors without JavaScript can read the same
// biography and publication links without opening any panels or loading WebGL.
function AcademicText() {
  return (
    <main className="shell">
      <h1>{profile.name}</h1>
      <p>
        {profile.position} in {profile.department}, {profile.institution}
      </p>
      {profile.bio.map((text) => (
        <p key={text}>{text}</p>
      ))}
      {papers.length > 0 && <h2>{places.research[0]}</h2>}
      {papers.map((paper) => (
        <article key={paper.slug}>
          <h3>
            <a href={paper.url}>{paper.title}</a>
          </h3>
          <p>
            {paper.authors.join(', ')} · {paper.journal} · {paper.year}
          </p>
        </article>
      ))}
    </main>
  )
}

export function publicHtml(html: string) {
  const title = html.match(/<title>([^<]+)<\/title>/)?.[1]
  const description = html.match(/name="description"\s+content="([^"]+)"/)?.[1]
  const robots = '<meta name="robots" content="noindex,nofollow" />'
  if (!title || !description || !html.includes(robots)) throw Error('Check index.html metadata')

  const json = JSON.stringify(structuredData(description)).replace(/</g, '\\u003c')
  const metadata = renderToStaticMarkup(
    <>
      <meta name="robots" content="index,follow" />
      <meta name="google-site-verification" content="NB0uCgDDSylryUuS7OcCnrF4UJ799XZoeciIVIhbJrM" />
      <link rel="canonical" href={home} />
      <link rel="icon" type="image/png" sizes="96x96" href="/favicon.png" />
      <meta property="og:type" content="website" />
      <meta property="og:url" content={home} />
      <meta property="og:site_name" content={profile.name} />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={description} />
      <meta property="og:image" content={portrait} />
      <meta property="og:image:alt" content={profile.name} />
    </>,
  ).replaceAll('/>', ' />\n    ')
  return html
    .replace(robots, () => metadata + `<script type="application/ld+json">${json}</script>`)
    .replace(
      '</body>',
      () => `  <noscript>${renderToStaticMarkup(<AcademicText />)}</noscript>\n  </body>`,
    )
}
