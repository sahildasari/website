import { useEffect, useMemo, useState } from 'react'
import PageHeader from '../components/PageHeader'
import { demoPath, getAdjacentProjects, getProject, projectPath } from '../data/pages/projects'
import {
  fetchProjectReadme,
  getInitialReadme,
  getReadmeOutline,
  renderReadmeHtml,
} from '../lib/readme'
import NotFoundPage from './NotFoundPage'

function ReadmeToc({ outline }) {
  if (outline.length < 3) return null

  return (
    <aside className="blog-article-rail">
      <nav className="blog-toc" aria-label="On this page">
        <p className="blog-rail-label">Contents</p>
        <ul>
          {outline.map((section) => (
            <li key={section.id}>
              <a href={`#${section.id}`}>{section.text}</a>
              {section.children.length > 0 ? (
                <ul>
                  {section.children.map((subsection) => (
                    <li key={subsection.id}>
                      <a href={`#${subsection.id}`}>{subsection.text}</a>
                    </li>
                  ))}
                </ul>
              ) : null}
            </li>
          ))}
        </ul>
      </nav>
    </aside>
  )
}

export default function ProjectReadmePage({ slug }) {
  const project = getProject(slug)
  const initial = project ? getInitialReadme(project) : null
  const [markdown, setMarkdown] = useState(initial?.markdown ?? '')
  const [source, setSource] = useState(initial?.source ?? '')
  const [status, setStatus] = useState(initial ? 'ready' : 'loading')

  useEffect(() => {
    if (!project) return undefined

    const bundled = getInitialReadme(project)
    setMarkdown(bundled?.markdown ?? '')
    setSource(bundled?.source ?? '')
    setStatus(bundled ? 'ready' : 'loading')

    let live = true
    fetchProjectReadme(project)
      .then((result) => {
        if (!live) return
        setMarkdown(result.markdown)
        setSource(result.source)
        setStatus('ready')
      })
      .catch(() => {
        if (live && !bundled) setStatus('error')
      })

    return () => {
      live = false
    }
  }, [project])

  const html = useMemo(
    () => (project && markdown ? renderReadmeHtml(markdown, project) : ''),
    [project, markdown],
  )
  const outline = useMemo(() => (markdown ? getReadmeOutline(markdown) : []), [markdown])
  const hasBody = html.replace(/<[^>]+>/g, '').trim().length > 0

  if (!project) return <NotFoundPage />

  const demoHref = demoPath(project) ?? project.link
  const { previous, next } = getAdjacentProjects(project.slug)
  const showToc = outline.length >= 3

  return (
    <>
      <p className="section-more readme-back">
        <a className="back-link" href={`/projects?tab=${project.category}`}>
          ← all {project.category}
        </a>
        <a className="back-link" href="/projects">
          ← all projects
        </a>
      </p>

      <PageHeader slim title={project.title.toLowerCase()} description={project.description} />

      <section className="section-block">
        <p className="section-more demo-links">
          {demoHref ? (
            <a
              href={demoHref}
              {...(demoPath(project) ? {} : { rel: 'noreferrer', target: '_blank' })}
            >
              {project.linkLabel ?? 'demo'}
              {demoPath(project) ? '' : ' ↗'}
            </a>
          ) : null}
          <a href={project.repoUrl} rel="noreferrer" target="_blank">
            source ↗
          </a>
        </p>

        {status === 'loading' ? (
          <p className="section-note readme-status">loading the readme…</p>
        ) : null}

        {status === 'error' ? (
          <div className="readme-status">
            <p className="about-body-text">
              the readme could not be loaded from github just now. the project notes above
              are still here, and the source link opens the repo.
            </p>
            <p className="section-more">
              <a href={`${project.repoUrl}#readme`} rel="noreferrer" target="_blank">
                open the readme on github ↗
              </a>
            </p>
          </div>
        ) : null}

        {status === 'ready' && hasBody ? (
          <div className={showToc ? 'blog-article-shell readme-shell' : 'readme-shell'}>
            <div className="blog-article-main">
              <p className="section-note">
                {source === 'github' ? 'from the project repo' : 'from this site'}
              </p>
              <article
                className="blog-article-body readme-body"
                dangerouslySetInnerHTML={{ __html: html }}
              />
            </div>
            {showToc ? <ReadmeToc outline={outline} /> : null}
          </div>
        ) : null}

        {status === 'ready' && !hasBody ? (
          <p className="about-body-text readme-status">
            this repo's readme is only a title so far.
          </p>
        ) : null}

        <nav className="readme-pager" aria-label="More projects">
          {previous ? (
            <a href={projectPath(previous)}>← {previous.title.toLowerCase()}</a>
          ) : (
            <span />
          )}
          {next ? <a href={projectPath(next)}>{next.title.toLowerCase()} →</a> : <span />}
        </nav>
      </section>
    </>
  )
}
