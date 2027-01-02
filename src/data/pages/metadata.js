// Per-route metadata shared by the app (client-side navigation) and the
// build-time prerender in scripts/prerender.js (what crawlers and AI agents see).
import { blogEntries } from '../blogPages/index.js'
import { demoPath, getProject, projects } from './projects.js'

export const site = {
  url: 'https://www.sahildasari.dev',
  name: 'Sahil Dasari',
  // Query string so link previews pick up a replaced card instead of a cached one.
  image: 'https://www.sahildasari.dev/og.png?v=6',
  imageAlt: 'Sahil Dasari, student and hardware maker',
  github: 'https://github.com/sahildasari',
  itch: 'https://sahilchess.itch.io',
  // Hackatime user (the Slack member ID), used for the public coding-time stats.
  hackatime: 'U05D9BJD4UC',
}

// The site's own copy is lowercase. Search snippets and answer engines read
// better when that same sentence starts with a capital and ends cleanly.
// Later sentences stay as written, so names like pcb and qmk are not rewritten.
export function searchDescription(text) {
  const value = String(text ?? '').trim()
  if (!value) return value
  const capped = value.replace(/^\s*[a-z]/, (match) => match.toUpperCase())
  return /[.!?]$/.test(capped) ? capped : `${capped}.`
}

function withShare(meta) {
  return {
    image: site.image,
    imageAlt: site.imageAlt,
    ...meta,
  }
}

export const routes = {
  home: {
    path: '/',
    title: 'Sahil Dasari | Home',
    description:
      'Sahil Dasari is a high school maker who designs PCBs, builds robots and games, and ships almost all of it on GitHub.',
  },
  projects: {
    path: '/projects',
    title: 'Sahil Dasari | Projects',
    description:
      'Custom PCBs, a mechanical keyboard, an STM32 flight controller, Godot games, and web tools by Sahil Dasari. Most come with a live demo or PCB viewer.',
  },
  about: {
    path: '/about',
    title: 'Sahil Dasari | About',
    description:
      'Sahil Dasari: VEX IQ World Championship qualifier and Innovate Award winner, Hack Club builder, and FBLA and Optimist Oratorical speaker.',
  },
  terminal: {
    path: '/terminal',
    title: 'Sahil Dasari | Terminal',
    description:
      "A small terminal for exploring Sahil Dasari's projects. Try ls, cat, open, and neofetch.",
  },
  blog: {
    path: '/blog',
    title: 'Sahil Dasari | Blog',
    description: 'Notes from Sahil Dasari on hardware, code, and building things.',
    // Nothing to index until posts exist.
    noindex: blogEntries.length === 0,
  },
  mines: {
    path: '/mines',
    title: 'Sahil Dasari | Mines',
    description: 'A small minesweeper board hidden on Sahil Dasari\'s site.',
    noindex: true,
  },
}

export function getPostMeta(slug) {
  const post = blogEntries.find((entry) => entry.slug === slug)
  if (!post) return null
  return {
    path: `/blog/${post.slug}`,
    title: `Sahil Dasari | ${post.title}`,
    description: post.excerpt,
    post,
  }
}

function projectShare(project) {
  return project.cover
    ? { image: `${site.url}${project.cover}`, imageAlt: `${project.title} by Sahil Dasari` }
    : { imageAlt: `${project.title} by Sahil Dasari` }
}

export function getProjectMeta(slug) {
  const project = getProject(slug)
  if (!project) return null
  return {
    path: `/projects/${project.slug}`,
    title: `Sahil Dasari | ${project.title}`,
    description: `${project.title}. ${searchDescription(project.description)}`,
    ...projectShare(project),
    project,
  }
}

// Pages for demos shown on the site: playable games and circuit board viewers.
export function getDemoMeta(path) {
  const project = projects.find((entry) => demoPath(entry) === path)
  if (!project) return null
  return project.embed
    ? {
        path,
        title: `Sahil Dasari | Play ${project.title}`,
        description: `Play ${project.title} in your browser. ${searchDescription(project.description)}`,
        ...projectShare(project),
        project,
      }
    : {
        path,
        title: `Sahil Dasari | ${project.title} PCB`,
        description: `Pan and zoom the ${project.title} circuit board in your browser. ${searchDescription(project.description)}`,
        ...(project.cover
          ? { image: `${site.url}${project.cover}`, imageAlt: `${project.title} circuit board by Sahil Dasari` }
          : { imageAlt: `${project.title} circuit board by Sahil Dasari` }),
        project,
      }
}

export const notFoundMeta = {
  path: null,
  title: 'Sahil Dasari | Not Found',
  description: 'This page does not exist.',
  noindex: true,
}

// Resolves metadata for the page the app is currently showing.
export function getRouteMeta(pageKey, pathname = '/') {
  const slug = pathname.split('/').filter(Boolean)[1]
  if (pageKey === 'blog-post') return withShare(getPostMeta(slug) ?? notFoundMeta)
  if (pageKey === 'project-readme') return withShare(getProjectMeta(slug) ?? notFoundMeta)
  if (pageKey === 'play' || pageKey === 'pcb') {
    return withShare(getDemoMeta(`/${pageKey}/${slug}`) ?? notFoundMeta)
  }
  return withShare(routes[pageKey] ?? notFoundMeta)
}
