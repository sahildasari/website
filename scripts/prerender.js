// Build-time prerender for crawlers and AI agents.
//
// The site is a client-rendered SPA, so without this every route ships an
// empty <div id="root">, and deep links only work through the 404.html
// redirect (which GitHub Pages serves with a 404 status). This plugin writes
// a real HTML file per route with its own <head> metadata and JSON-LD, with
// the page itself rendered from the same React components the browser runs
// (via src/entry-server.jsx). React replaces that markup on load.
//
// It also generates sitemap.xml, llms.txt, and llms-full.txt from src/data.
import fs from 'node:fs'
import path from 'node:path'
import { createServer } from 'vite'
import {
  routes,
  site,
  getPostMeta,
  getDemoMeta,
  getProjectMeta,
} from '../src/data/pages/metadata.js'
import {
  demoPath,
  projectPath,
  projects,
  projectCategories,
  getBuildingProjects,
} from '../src/data/pages/projects.js'
import { aboutPageData } from '../src/data/pages/about.js'
import { contactLinks } from '../src/data/pages/contact.js'
import { blogEntries } from '../src/data/blogPages/index.js'
import { jsonLd } from '../src/lib/jsonLd.js'

function projectReadme(slug) {
  const file = path.resolve('src/data/readmes', `${slug}.md`)
  return fs.existsSync(file) ? fs.readFileSync(file, 'utf8').trim() : ''
}

const esc = (value = '') =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')

const absolute = (routePath) => `${site.url}${routePath === '/' ? '/' : routePath}`
const categoryLabel = Object.fromEntries(projectCategories.map((c) => [c.key, c.label]))

// ---------- head rewriting ----------

function setTag(html, pattern, replacement) {
  if (!pattern.test(html)) throw new Error(`prerender: template is missing ${pattern}`)
  return html.replace(pattern, replacement)
}

function renderPage(template, markup, { routeKey, meta, canonicalPath = meta.path }) {
  const url = absolute(canonicalPath)
  let html = template
  html = setTag(html, /<title>[^<]*<\/title>/, `<title>${esc(meta.title)}</title>`)
  html = setTag(html, /(<meta\s+name="description"\s+content=")[^"]*(")/, `$1${esc(meta.description)}$2`)
  html = setTag(html, /(<link rel="canonical" href=")[^"]*(")/, `$1${url}$2`)
  html = setTag(html, /(<meta property="og:url" content=")[^"]*(")/, `$1${url}$2`)
  html = setTag(html, /(<meta property="og:title" content=")[^"]*(")/, `$1${esc(meta.title)}$2`)
  html = setTag(html, /(<meta\s+property="og:description"\s+content=")[^"]*(")/, `$1${esc(meta.description)}$2`)
  html = setTag(html, /(<meta name="twitter:title" content=")[^"]*(")/, `$1${esc(meta.title)}$2`)
  html = setTag(html, /(<meta\s+name="twitter:description"\s+content=")[^"]*(")/, `$1${esc(meta.description)}$2`)
  const image = meta.image ?? site.image
  const imageAlt = meta.imageAlt ?? site.imageAlt
  const imageType = /\.jpe?g(?:$|\?)/i.test(image) ? 'image/jpeg' : 'image/png'
  html = setTag(html, /(<meta property="og:image" content=")[^"]*(")/, `$1${esc(image)}$2`)
  html = setTag(html, /(<meta property="og:image:type" content=")[^"]*(")/, `$1${imageType}$2`)
  html = setTag(html, /(<meta property="og:image:alt" content=")[^"]*(")/, `$1${esc(imageAlt)}$2`)
  html = setTag(html, /(<meta name="twitter:image" content=")[^"]*(")/, `$1${esc(image)}$2`)
  html = setTag(html, /(<meta name="twitter:image:alt" content=")[^"]*(")/, `$1${esc(imageAlt)}$2`)
  // The default card is 1200x630. Project covers are other sizes, so those pages
  // leave the dimensions off instead of advertising the wrong ones.
  if (image === site.image) {
    html = setTag(html, /(<meta property="og:image:width" content=")[^"]*(")/, '$11200$2')
    html = setTag(html, /(<meta property="og:image:height" content=")[^"]*(")/, '$1630$2')
  } else {
    html = html.replace(/\n\s*<meta property="og:image:width" content="[^"]*" \/>/, '')
    html = html.replace(/\n\s*<meta property="og:image:height" content="[^"]*" \/>/, '')
  }
  html = setTag(
    html,
    /<script type="application\/ld\+json">[\s\S]*?<\/script>/,
    `<script type="application/ld+json">${jsonLd(routeKey, meta)}</script>`,
  )
  if (meta.noindex) html = html.replace('</head>', '    <meta name="robots" content="noindex" />\n  </head>')
  // A function, so a "$" in the page text is not read as a replacement pattern.
  html = setTag(html, /<div id="root"><\/div>/, () => `<div id="root">${markup}</div>`)
  return html
}

// ---------- text outputs for AI agents ----------

function projectLine(p) {
  const extra = p.link ? ` ${p.linkLabel ?? 'demo'}: ${p.link}.` : ''
  return `- [${p.title}](${absolute(projectPath(p))}): ${p.description} Repo: ${p.repoUrl}.${extra}`
}

function llmsTxt() {
  const groups = projectCategories
    .filter((c) => c.key !== 'all')
    .map(
      (c) =>
        `### ${c.label}\n\n${projects
          .filter((p) => p.category === c.key)
          .map(projectLine)
          .join('\n')}`,
    )
    .join('\n\n')

  return `# ${site.name}

> ${routes.home.description}

- High school student.
- VEX IQ: qualified for the VEX IQ Robotics World Championship and won the Innovate Award there. Now on an FRC team.
- Builds most projects through Hack Club programs (Hackpad, OneKey, Arcade, Advent, Hackcraft).
- FBLA speaking: 1st at state and 4th at nationals. Also competes in the Optimist Oratorical contest.
- Also does Science Olympiad (Engineering CAD) and USACO.

Currently building: ${getBuildingProjects()
    .map((p) => `${p.title} (${p.description})`)
    .join('; ')}

## Pages

- [Home](${site.url}/): overview, current builds, favorite projects, contact links
- [Projects](${site.url}/projects): every project with repo and demo links
- [About](${site.url}/about): background, robotics, Hack Club, speaking

## Projects

${groups}

## Contact

${contactLinks.map((l) => `- ${l.label}: ${l.href.replace(/\?.*$/, '')}`).join('\n')}

## Optional

- [Full site text](${site.url}/llms-full.txt): every page as plain markdown
`
}

function llmsFullTxt() {
  const about = aboutPageData.sections
    .map((s) => {
      const blocks = s.blocks
        .map((b) => {
          if (b.type === 'paragraph') return b.text
          if (b.type === 'subheading') return `### ${b.text}`
          if (b.type === 'badges') return b.items.join(', ')
          if (b.type === 'list') return b.items.map((i) => `- ${i}`).join('\n')
          return ''
        })
        .join('\n\n')
      return `## ${s.title}\n\n${blocks}`
    })
    .join('\n\n')

  const projectText = projects
    .map(
      (p) =>
        `### ${p.title}\n\nCategory: ${categoryLabel[p.category]}${p.building ? ' (in progress)' : ''}\n\n${p.description}\n\nPage: ${absolute(projectPath(p))}\nRepo: ${p.repoUrl}${p.link ? `\n${p.linkLabel ?? 'Demo'}: ${p.link}` : ''}${projectReadme(p.slug) ? `\n\n${projectReadme(p.slug)}` : ''}`,
    )
    .join('\n\n')

  const posts = blogEntries
    .map((p) => `## ${p.title}\n\n${p.date}\n\n${p.markdown}`)
    .join('\n\n')

  return `${llmsTxt()}
---

# About

${about}

---

# All projects

${projectText}
${posts ? `\n---\n\n# Blog\n\n${posts}\n` : ''}`
}

function sitemap(entries) {
  const today = new Date().toISOString().slice(0, 10)
  const urls = entries
    .filter((e) => !e.meta.noindex && e.inSitemap !== false)
    .map((e) => `  <url><loc>${absolute(e.meta.path)}</loc><lastmod>${today}</lastmod></url>`)
    .join('\n')
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`
}

// ---------- plugin ----------

export default function prerender() {
  let outDir = 'dist'
  return {
    name: 'site-prerender',
    apply: 'build',
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir)
    },
    async closeBundle() {
      const templatePath = path.join(outDir, 'index.html')
      const template = fs.readFileSync(templatePath, 'utf8')

      const entries = [
        { file: 'index.html', routeKey: 'home', meta: routes.home },
        // /home is a duplicate of / and points its canonical there.
        { file: 'home.html', routeKey: 'home', meta: routes.home, inSitemap: false },
        { file: 'projects.html', routeKey: 'projects', meta: routes.projects },
        // Needed once project README pages live in dist/projects/<slug>.html:
        // GitHub Pages then treats /projects as a folder and looks for index.html.
        { file: 'projects/index.html', routeKey: 'projects', meta: routes.projects, inSitemap: false },
        { file: 'about.html', routeKey: 'about', meta: routes.about },
        { file: 'terminal.html', routeKey: 'terminal', meta: routes.terminal },
        { file: 'blog.html', routeKey: 'blog', meta: routes.blog },
        ...blogEntries.map((post) => ({
          file: `blog/${post.slug}.html`,
          routeKey: 'blog-post',
          meta: getPostMeta(post.slug),
        })),
        ...projects
          .map(demoPath)
          .filter(Boolean)
          .map((path) => ({
            file: `${path.slice(1)}.html`,
            routeKey: path.split('/')[1],
            meta: getDemoMeta(path),
          })),
        ...projects.map((project) => ({
          file: `projects/${project.slug}.html`,
          routeKey: 'project-readme',
          meta: getProjectMeta(project.slug),
        })),
      ]

      // A short-lived Vite server compiles the JSX so Node can render the pages.
      const vite = await createServer({
        server: { middlewareMode: true, hmr: false, watch: null },
        appType: 'custom',
        logLevel: 'error',
      })
      const { render } = await vite.ssrLoadModule('/src/entry-server.jsx')

      // GitHub Pages serves /projects from projects.html without a redirect,
      // so URLs stay slash-free and match the canonical tags.
      for (const entry of entries) {
        const target = path.join(outDir, entry.file)
        fs.mkdirSync(path.dirname(target), { recursive: true })
        fs.writeFileSync(target, renderPage(template, render(entry.meta.path), entry))
      }
      await vite.close()

      fs.writeFileSync(path.join(outDir, 'sitemap.xml'), sitemap(entries))
      fs.writeFileSync(path.join(outDir, 'llms.txt'), llmsTxt())
      fs.writeFileSync(path.join(outDir, 'llms-full.txt'), llmsFullTxt())
    },
  }
}
