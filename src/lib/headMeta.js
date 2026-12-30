import { site } from '../data/pages/metadata'
import { jsonLd } from './jsonLd'

function setMeta(selector, attr, key, content) {
  let el = document.head.querySelector(selector)
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(attr, key)
    document.head.appendChild(el)
  }
  el.setAttribute('content', content)
}

function setOptionalMeta(selector, attr, key, content) {
  const el = document.head.querySelector(selector)
  if (!content) {
    el?.remove()
    return
  }
  setMeta(selector, attr, key, content)
}

// Keeps <head> in sync with the current route during client-side navigation.
export function applyRouteMeta(meta, routeKey) {
  document.title = meta.title
  setMeta('meta[name="description"]', 'name', 'description', meta.description)
  setMeta('meta[property="og:title"]', 'property', 'og:title', meta.title)
  setMeta('meta[property="og:description"]', 'property', 'og:description', meta.description)
  setMeta('meta[name="twitter:title"]', 'name', 'twitter:title', meta.title)
  setMeta('meta[name="twitter:description"]', 'name', 'twitter:description', meta.description)

  const image = meta.image ?? site.image
  const imageAlt = meta.imageAlt ?? site.imageAlt
  const card = image === site.image
  setMeta('meta[property="og:image"]', 'property', 'og:image', image)
  setMeta('meta[property="og:image:type"]', 'property', 'og:image:type', /\.jpe?g(?:$|\?)/i.test(image) ? 'image/jpeg' : 'image/png')
  setMeta('meta[property="og:image:alt"]', 'property', 'og:image:alt', imageAlt)
  setMeta('meta[name="twitter:image"]', 'name', 'twitter:image', image)
  setMeta('meta[name="twitter:image:alt"]', 'name', 'twitter:image:alt', imageAlt)
  setOptionalMeta('meta[property="og:image:width"]', 'property', 'og:image:width', card ? '1200' : '')
  setOptionalMeta('meta[property="og:image:height"]', 'property', 'og:image:height', card ? '630' : '')

  const url = meta.path ? `${site.url}${meta.path === '/' ? '/' : meta.path}` : null
  const canonical = document.head.querySelector('link[rel="canonical"]')
  if (url) {
    setMeta('meta[property="og:url"]', 'property', 'og:url', url)
    if (canonical) canonical.setAttribute('href', url)
  }

  const robots = document.head.querySelector('meta[name="robots"]')
  if (meta.noindex) {
    setMeta('meta[name="robots"]', 'name', 'robots', 'noindex')
  } else if (robots) {
    robots.remove()
  }

  const structured = document.head.querySelector('script[type="application/ld+json"]')
  if (structured && meta.path && routeKey) structured.textContent = jsonLd(routeKey, meta)
}
