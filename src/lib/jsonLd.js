// Structured data shared by the build-time prerender and client-side navigation.
// Crawlers that run JavaScript see the same graph as the static HTML.
import { routes, searchDescription, site } from '../data/pages/metadata.js'
import { projectPath, projects } from '../data/pages/projects.js'

const personId = `${site.url}/#person`
const websiteId = `${site.url}/#website`

const absolute = (routePath) => `${site.url}${routePath === '/' ? '/' : routePath}`

const person = {
  '@type': 'Person',
  '@id': personId,
  name: site.name,
  url: `${site.url}/`,
  image: site.image,
  description: routes.home.description,
  knowsAbout: [
    'PCB design',
    'KiCad',
    'Embedded systems',
    'RP2040',
    'STM32',
    'Robotics',
    'VEX IQ',
    'Game development',
    'Godot',
    'Onshape CAD',
    'Web development',
  ],
  award: 'VEX IQ Robotics World Championship Innovate Award',
  memberOf: { '@type': 'Organization', name: 'Hack Club', url: 'https://hackclub.com' },
  sameAs: [site.github, site.itch],
}

const website = {
  '@type': 'WebSite',
  '@id': websiteId,
  url: `${site.url}/`,
  name: site.name,
  inLanguage: 'en',
  author: { '@id': personId },
}

const projectSchemaType = { hardware: 'CreativeWork', games: 'VideoGame' }

function projectNode(project) {
  const type = projectSchemaType[project.category] ?? 'SoftwareSourceCode'
  const node = {
    '@type': type,
    name: project.title,
    description: searchDescription(project.description),
    url: absolute(projectPath(project)),
    author: { '@id': personId },
  }
  if (project.cover) node.image = `${site.url}${project.cover}`
  if (type === 'SoftwareSourceCode') node.codeRepository = project.repoUrl
  const sameAs = [project.repoUrl, project.link].filter(Boolean)
  if (sameAs.length) node.sameAs = [...new Set(sameAs)]
  return node
}

function breadcrumbNode(meta) {
  const items = [{ name: 'Home', path: '/' }]
  if (meta.path?.startsWith('/projects/') || meta.path?.startsWith('/play/') || meta.path?.startsWith('/pcb/')) {
    items.push({ name: 'Projects', path: '/projects' })
  } else if (meta.path?.startsWith('/blog/')) {
    items.push({ name: 'Blog', path: '/blog' })
  }
  if (meta.path && meta.path !== '/') {
    items.push({
      name: meta.title.replace(/^Sahil Dasari \| /, ''),
      path: meta.path,
    })
  }
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: absolute(item.path),
    })),
  }
}

export function jsonLd(routeKey, meta) {
  const graph = [person, website]
  const page = {
    '@id': `${absolute(meta.path)}#webpage`,
    url: absolute(meta.path),
    name: meta.title,
    description: meta.description,
    isPartOf: { '@id': websiteId },
  }

  if (routeKey === 'home' || routeKey === 'about') {
    graph.push({ '@type': 'ProfilePage', ...page, mainEntity: { '@id': personId } })
  } else if (routeKey === 'projects') {
    graph.push({
      '@type': 'CollectionPage',
      ...page,
      mainEntity: {
        '@type': 'ItemList',
        itemListElement: projects.map((project, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          item: projectNode(project),
        })),
      },
    })
  } else if (routeKey === 'blog-post') {
    graph.push({
      '@type': 'BlogPosting',
      ...page,
      headline: meta.post.title,
      author: { '@id': personId },
      datePublished: new Date(meta.post.date).toISOString().slice(0, 10),
    })
  } else if (routeKey === 'project-readme' && meta.project) {
    graph.push({
      '@type': 'WebPage',
      ...page,
      mainEntity: projectNode(meta.project),
    })
  } else if ((routeKey === 'play' || routeKey === 'pcb') && meta.project) {
    graph.push({
      '@type': 'WebPage',
      ...page,
      mainEntity: projectNode(meta.project),
    })
  } else {
    graph.push({ '@type': 'WebPage', ...page })
  }

  if (meta.path && meta.path !== '/') graph.push(breadcrumbNode(meta))

  const json = JSON.stringify({ '@context': 'https://schema.org', '@graph': graph })
  JSON.parse(json)
  return json.replace(/</g, '\\u003c')
}
