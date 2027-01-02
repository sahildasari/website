import { useEffect, useState } from 'react'
import { flushSync } from 'react-dom'
import CommandBar from './components/CommandBar'
import SeasonParticles from './components/SeasonParticles'
import SiteNav from './components/SiteNav'
import Visitors from './components/Visitors'
import { motto } from './data/pages/home'
import { getRouteMeta } from './data/pages/metadata'
import { navItems } from './data/pages/navigation'
import { applyRouteMeta } from './lib/headMeta'
import { navigate } from './lib/navigate'
import {
  AboutPage,
  HomePage,
  NotFoundPage,
  ProjectsPage,
  ProjectReadmePage,
  BlogPage,
  BlogPostPage,
  DemoPage,
  TerminalPage,
  MinesPage,
} from './pages'

const pageMap = {
  home: HomePage,
  about: AboutPage,
  projects: ProjectsPage,
  'project-readme': ProjectReadmePage,
  blog: BlogPage,
  'blog-post': BlogPostPage,
  play: DemoPage,
  pcb: DemoPage,
  terminal: TerminalPage,
  mines: MinesPage,
}

// Nothing falls across a game or a board while it is in use.
const quietPages = new Set(['play', 'pcb', 'mines'])

// Up, up, down, down, left, right, left, right, b, a. Opens the hidden board.
const konami = [
  'ArrowUp',
  'ArrowUp',
  'ArrowDown',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'ArrowLeft',
  'ArrowRight',
  'b',
  'a',
]

// Keyboard shortcuts: "g" then a page's first letter (g p = projects, g t = terminal).
const goKeys = { ...Object.fromEntries(navItems.map((item) => [item.label[0], item.href])), t: '/terminal' }

// There is no document during the build-time prerender.
const root = typeof document === 'undefined' ? null : document.documentElement

// Splits a URL such as /play/godotchess or /projects?tab=games into what the app renders from.
function parseRoute(url) {
  const { pathname, search } = new URL(url, 'https://www.sahildasari.dev')
  // Prerendered files are served as /projects.html etc. on some hosts.
  const [first, slug] = pathname
    .replace(/(\/index)?\.html$/, '')
    .split('/')
    .filter(Boolean)

  return {
    page:
      first === 'blog' && slug
        ? 'blog-post'
        : first === 'projects' && slug
          ? 'project-readme'
          : first || 'home',
    slug,
    pathname,
    search,
  }
}

function readLocation() {
  // Arrived via the 404.html fallback on static hosting; restore the real URL.
  const restored = new URLSearchParams(window.location.search).get('_p')

  if (restored?.startsWith('/') && !restored.startsWith('//')) {
    window.history.replaceState({}, '', restored)
  } else if (window.location.pathname === '/home') {
    // /home is the same page as /. Keep the address on the canonical URL.
    window.history.replaceState({}, '', '/')
  }

  return parseRoute(window.location.pathname + window.location.search)
}

// `url` is only passed by the prerender; in the browser the route comes from the address bar.
export default function App({ url }) {
  const [route, setRoute] = useState(() => (url ? parseRoute(url) : readLocation()))
  const [theme, setTheme] = useState(() => root?.dataset.theme || 'dark')
  const [season, setSeason] = useState(() => root?.dataset.season || '')
  const [commandsOpen, setCommandsOpen] = useState(false)

  useEffect(() => {
    // Update the rendered page whenever the browser history changes. The update
    // is flushed right away so a page-change fade captures the new page.
    const handleRouteChange = () => flushSync(() => setRoute(readLocation()))

    // Internal links change the page in place instead of reloading the site.
    function handleClick(event) {
      const link = event.target.closest?.('a[href^="/"]')
      const modified = event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey

      if (link && !link.target && !modified && !event.defaultPrevented) {
        event.preventDefault()
        navigate(link.getAttribute('href'))
      }
    }

    let goPressedAt = 0
    let konamiAt = 0

    function handleKey(event) {
      const typing = event.target.closest?.('input, textarea, [contenteditable]')
      const shortcut = event.key === 'k' && (event.metaKey || event.ctrlKey)
      const onBoard = event.target.closest?.('.mines-board')

      if (shortcut || (event.key === '/' && !typing)) {
        event.preventDefault()
        setCommandsOpen(true)
      } else if (typing || onBoard || event.metaKey || event.ctrlKey || event.altKey) {
        // Leave typing, the mine board, and browser shortcuts alone.
      } else if (event.key === konami[konamiAt] || event.key === konami[konamiAt].toUpperCase()) {
        konamiAt += 1
        if (konamiAt === konami.length) {
          konamiAt = 0
          navigate('/mines')
        }
        return
      } else if (event.key === 'g') {
        konamiAt = 0
        goPressedAt = Date.now()
      } else if (goKeys[event.key] && Date.now() - goPressedAt < 1000) {
        goPressedAt = 0
        navigate(goKeys[event.key])
      } else {
        // A wrong key drops the sequence, unless that key starts it over.
        konamiAt = event.key === konami[0] ? 1 : 0
      }

      if (event.key === 'j' || event.key === 'k') {
        konamiAt = 0
        // j and k walk down and up the project rows; enter opens the focused one.
        const rows = [...document.querySelectorAll('.project-main')]
        const index = rows.indexOf(document.activeElement) + (event.key === 'j' ? 1 : -1)
        rows[Math.max(0, Math.min(rows.length - 1, index))]?.focus()
      }
    }

    window.addEventListener('popstate', handleRouteChange)
    document.addEventListener('click', handleClick)
    document.addEventListener('keydown', handleKey)

    return () => {
      window.removeEventListener('popstate', handleRouteChange)
      document.removeEventListener('click', handleClick)
      document.removeEventListener('keydown', handleKey)
    }
  }, [])

  useEffect(() => {
    applyRouteMeta(getRouteMeta(route.page, route.pathname), route.page)
  }, [route.page, route.pathname])

  useEffect(() => {
    root.dataset.theme = theme
    if (season) root.dataset.season = season
    else delete root.dataset.season

    // The browser UI color follows whatever background the theme and season resolve to.
    const background = getComputedStyle(root).getPropertyValue('--bg').trim()
    if (background) {
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', background)
    }
  }, [theme, season])

  function toggleTheme() {
    const next = theme === 'light' ? 'dark' : 'light'
    setTheme(next)
    // Only persist an explicit choice so the OS preference still applies otherwise.
    try {
      localStorage.setItem('theme', next)
    } catch {}
  }

  const Page = pageMap[route.page] ?? NotFoundPage

  return (
    <main className="app-shell">
      {/* Nothing falls across a game or a board while it is in use. */}
      <SeasonParticles season={quietPages.has(route.page) ? '' : season} />
      {/* Shared sidebar stays mounted across all routes. */}
      <SiteNav
        currentPage={route.page}
        theme={theme}
        onOpenCommands={() => setCommandsOpen(true)}
        onToggleTheme={toggleTheme}
      />
      {/* The centered content area changes per page but shares the same shell. */}
      <div className="site-frame">
        <Page
          page={route.page}
          search={route.search}
          season={season}
          slug={route.slug}
          theme={theme}
          onSeason={setSeason}
          onToggleTheme={toggleTheme}
        />
      </div>
      <Visitors hidden={quietPages.has(route.page)} />
      {/* The motto stays pinned to the bottom of the screen; hover or tap it for the translation. */}
      <footer className="site-footer">
        <p tabIndex={0}>
          <span lang="la">{motto.latin}</span>
          <span className="motto-translation">{motto.english}</span>
        </p>
        {/* A plain HTML file, not a page of this app. The target keeps the click handler off it. */}
        <a href="/plain" target="_self">
          <span className="footer-wide">plain version for </span>agents
        </a>
      </footer>
      {commandsOpen ? (
        <CommandBar
          theme={theme}
          onClose={() => setCommandsOpen(false)}
          onSeason={setSeason}
          onToggleTheme={toggleTheme}
        />
      ) : null}
    </main>
  )
}
