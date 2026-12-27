import { marked } from 'marked'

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
  'poster',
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

function escapeHtml(value = '') {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function renderMarkdown(markdown, project) {
  const { rawBase, blobBase } = repoParts(project.repoUrl)
  const renderer = new marked.Renderer()

  renderer.heading = function heading({ tokens, depth, text }) {
    const id = headingId(text)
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
      return `<video controls preload="metadata" src="${escapeHtml(url)}">${body}</video>`
    }
    const external = /^https?:/i.test(url)
    const extra = external ? ' rel="noreferrer" target="_blank"' : ''
    return `<a href="${escapeHtml(url)}"${titleAttr}${extra}>${body}</a>`
  }

  return marked.parse(markdown, { gfm: true, breaks: false, renderer })
}

function sanitizeNode(node) {
  for (const child of [...node.childNodes]) {
    if (child.nodeType === Node.TEXT_NODE) continue
    if (child.nodeType !== Node.ELEMENT_NODE) {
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
          if (nested.nodeType === Node.ELEMENT_NODE) sanitizeNode(nested.parentNode ?? node)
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

function dropDuplicateTitle(root) {
  // The page already shows the project name as its title.
  root.querySelector('h1')?.remove()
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
    dropDuplicateTitle(root)
  }

  for (const anchor of [...root.querySelectorAll('a[href]')]) {
    const href = anchor.getAttribute('href') ?? ''
    if (!VIDEO_EXT.test(href) || anchor.querySelector('img, video')) continue
    const video = doc.createElement('video')
    video.setAttribute('controls', '')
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
