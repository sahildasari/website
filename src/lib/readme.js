import { marked } from 'marked'
import { getBundledReadme } from '../data/readmeSnapshots'

const VIDEO_EXT = /\.(mp4|webm|ogg|mov)(\?|#|$)/i
const ALLOWED_TAGS = new Set([
  'a',
  'blockquote',
  'br',
  'code',
  'del',
  'details',
  'div',
  'em',
  'figcaption',
  'figure',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'hr',
  'img',
  'input',
  'li',
  'ol',
  'p',
  'picture',
  'pre',
  'source',
  'span',
  'strong',
  'summary',
  'table',
  'tbody',
  'td',
  'th',
  'thead',
  'tr',
  'ul',
  'video',
])
const ALLOWED_ATTRS = new Set([
  'align',
  'alt',
  'checked',
  'class',
  'colspan',
  'controls',
  'disabled',
  'height',
  'href',
  'id',
  'loading',
  'playsinline',
  'poster',
  'preload',
  'rel',
  'rowspan',
  'src',
  'target',
  'title',
  'type',
  'width',
])

export function repoParts(repoUrl) {
  const path = repoUrl.split('github.com/')[1] ?? ''
  const [owner, repo] = path.replace(/\/$/, '').split('/')
  return {
    owner,
    repo,
    rawBase: `https://raw.githubusercontent.com/${owner}/${repo}/HEAD/`,
    blobBase: `https://github.com/${owner}/${repo}/blob/HEAD/`,
  }
}

function isAbsoluteUrl(href = '') {
  return /^(https?:|mailto:|data:|#|\/\/)/i.test(href)
}

function resolveMediaUrl(href, rawBase) {
  if (!href) return href
  if (href.startsWith('//')) return `https:${href}`
  if (isAbsoluteUrl(href)) return href
  return rawBase + href.replace(/^\.\//, '')
}

function resolveLinkUrl(href, blobBase) {
  if (!href) return href
  if (href.startsWith('#')) return href
  if (href.startsWith('//')) return `https:${href}`
  if (isAbsoluteUrl(href)) return href
  return blobBase + href.replace(/^\.\//, '')
}

function headingId(text) {
  return text
    .toLowerCase()
    .trim()
    .replace(/<[^>]+>/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

function createHeadingIds() {
  const seen = new Map()
  return (text) => {
    const base = headingId(text) || 'section'
    const count = (seen.get(base) ?? 0) + 1
    seen.set(base, count)
    return count === 1 ? base : `${base}-${count}`
  }
}

function escapeHtml(value = '') {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function normalizeText(value = '') {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

function renderMarkdown(markdown, project) {
  const { rawBase, blobBase } = repoParts(project.repoUrl)
  const renderer = new marked.Renderer()
  const nextId = createHeadingIds()

  renderer.heading = function heading({ tokens, depth, text }) {
    const id = nextId(text)
    const body = this.parser.parseInline(tokens)
    return `<h${depth} id="${escapeHtml(id)}">${body}</h${depth}>`
  }

  renderer.image = function image({ href, title, text }) {
    const src = resolveMediaUrl(href, rawBase)
    const titleAttr = title ? ` title="${escapeHtml(title)}"` : ''
    return `<img src="${escapeHtml(src)}" alt="${escapeHtml(text)}"${titleAttr} loading="lazy">`
  }

  renderer.link = function link({ href, title, tokens }) {
    const url = resolveLinkUrl(href, blobBase)
    const body = this.parser.parseInline(tokens)
    const titleAttr = title ? ` title="${escapeHtml(title)}"` : ''
    if (VIDEO_EXT.test(url)) {
      return `<video controls playsinline preload="metadata" src="${escapeHtml(url)}">${body}</video>`
    }
    const external = /^https?:/i.test(url)
    const extra = external ? ' rel="noreferrer" target="_blank"' : ''
    return `<a href="${escapeHtml(url)}"${titleAttr}${extra}>${body}</a>`
  }

  return marked.parse(markdown, { gfm: true, breaks: false, renderer })
}

function sanitizeNode(node) {
  for (const child of [...node.childNodes]) {
    if (child.nodeType === 3) continue
    if (child.nodeType !== 1) {
      child.remove()
      continue
    }

    const tag = child.tagName.toLowerCase()
    if (!ALLOWED_TAGS.has(tag)) {
      if (tag === 'script' || tag === 'style' || tag === 'iframe' || tag === 'object') {
        child.remove()
      } else {
        const unwrapped = [...child.childNodes]
        child.replaceWith(...unwrapped)
        for (const nested of unwrapped) {
          if (nested.nodeType === 1) sanitizeNode(nested.parentNode ?? node)
        }
      }
      continue
    }

    for (const attr of [...child.attributes]) {
      const name = attr.name.toLowerCase()
      const value = attr.value.trim()
      const unsafeUrl =
        (name === 'href' || name === 'src' || name === 'poster') &&
        /^(javascript:|vbscript:|data:text\/html)/i.test(value)
      if (!ALLOWED_ATTRS.has(name) || name.startsWith('on') || unsafeUrl) {
        child.removeAttribute(attr.name)
      }
    }

    if (tag === 'a' && child.getAttribute('href')?.startsWith('http')) {
      child.setAttribute('rel', 'noreferrer')
      child.setAttribute('target', '_blank')
    }

    if (tag === 'video') {
      child.setAttribute('controls', '')
      child.setAttribute('playsinline', '')
      child.setAttribute('preload', 'metadata')
    }

    if (tag === 'input') {
      child.setAttribute('disabled', '')
      if (child.getAttribute('type') !== 'checkbox') child.remove()
    }

    sanitizeNode(child)
  }
}

function rewriteReadmeUrls(root, project) {
  const { rawBase, blobBase } = repoParts(project.repoUrl)

  for (const el of root.querySelectorAll('[src], [href], [poster]')) {
    for (const attr of ['src', 'href', 'poster']) {
      const value = el.getAttribute(attr)
      if (!value) continue
      const media = attr !== 'href' || el.tagName === 'VIDEO' || el.tagName === 'SOURCE' || el.tagName === 'IMG'
      el.setAttribute(attr, media ? resolveMediaUrl(value, rawBase) : resolveLinkUrl(value, blobBase))
    }
  }
}

function similarIntro(intro, description) {
  if (!intro || !description) return false
  if (intro.includes(description) || description.includes(intro)) return true

  const left = new Set(intro.split(' ').filter((word) => word.length > 2))
  const right = new Set(description.split(' ').filter((word) => word.length > 2))
  if (left.size === 0 || right.size === 0) return false

  let shared = 0
  for (const word of left) if (right.has(word)) shared += 1
  const overlap = shared / Math.min(left.size, right.size)
  // Only drop a short restatement. A longer opening paragraph still adds detail.
  return overlap >= 0.7 && left.size <= right.size * 1.25
}

function dropDuplicateChrome(root, project) {
  // The page already shows the project name and the short site description.
  root.querySelector('h1')?.remove()

  const firstParagraph = root.querySelector('p')
  if (!firstParagraph || !project?.description) return

  const intro = normalizeText(firstParagraph.textContent)
  const description = normalizeText(project.description)
  if (similarIntro(intro, description)) firstParagraph.remove()
}

function dropEmptyTableRows(root) {
  for (const row of [...root.querySelectorAll('tr')]) {
    const cells = [...row.children]
    if (cells.length > 0 && cells.every((cell) => !cell.textContent.trim())) {
      row.remove()
    }
  }

  for (const table of [...root.querySelectorAll('table')]) {
    if (!table.textContent.trim()) table.remove()
  }
}

export function sanitizeReadmeHtml(html, project) {
  if (typeof DOMParser === 'undefined') {
    return html.replace(/<script[\s\S]*?<\/script>/gi, '')
  }

  const doc = new DOMParser().parseFromString(`<div id="readme-root">${html}</div>`, 'text/html')
  const root = doc.getElementById('readme-root')
  sanitizeNode(root)
  if (project) {
    rewriteReadmeUrls(root, project)
    dropDuplicateChrome(root, project)
  }
  dropEmptyTableRows(root)

  for (const anchor of [...root.querySelectorAll('a[href]')]) {
    const href = anchor.getAttribute('href') ?? ''
    if (!VIDEO_EXT.test(href) || anchor.querySelector('img, video')) continue
    const video = doc.createElement('video')
    video.setAttribute('controls', '')
    video.setAttribute('playsinline', '')
    video.setAttribute('preload', 'metadata')
    video.setAttribute('src', href)
    video.textContent = anchor.textContent
    anchor.replaceWith(video)
  }

  return root.innerHTML
}

export function renderReadmeHtml(markdown, project) {
  return sanitizeReadmeHtml(renderMarkdown(markdown, project), project)
}

// The ## and ### headings of a README, with the same ids the renderer assigns.
export function getReadmeOutline(markdown) {
  const outline = []
  const nextId = createHeadingIds()

  for (const line of markdown.split('\n')) {
    const match = line.trim().match(/^(#{1,3})\s+(.*)$/)
    if (!match) continue
    const text = match[2].replace(/#+\s*$/, '').trim()
    const id = nextId(text)
    if (match[1].length === 1) continue

    const heading = { id, text }
    if (match[1].length === 2) {
      outline.push({ ...heading, children: [] })
    } else {
      outline.at(-1)?.children.push(heading)
    }
  }

  return outline
}

export function getInitialReadme(project) {
  if (project.readme) return { markdown: project.readme, source: 'local' }
  const bundled = getBundledReadme(project.slug)
  return bundled ? { markdown: bundled, source: 'snapshot' } : null
}

export async function fetchProjectReadme(project) {
  if (project.readme) {
    return { markdown: project.readme, source: 'local' }
  }

  const cacheKey = `readme:${project.slug}`
  try {
    const cached = sessionStorage.getItem(cacheKey)
    if (cached) return JSON.parse(cached)
  } catch {}

  const { owner, repo } = repoParts(project.repoUrl)
  const response = await fetch(
    `https://raw.githubusercontent.com/${owner}/${repo}/HEAD/README.md`,
  )
  if (!response.ok) {
    throw new Error(`GitHub answered ${response.status}`)
  }

  const result = { markdown: await response.text(), source: 'github' }
  try {
    sessionStorage.setItem(cacheKey, JSON.stringify(result))
  } catch {}
  return result
}
