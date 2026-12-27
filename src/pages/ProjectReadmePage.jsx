import { useEffect, useState } from 'react'
import PageHeader from '../components/PageHeader'
import { demoPath, getProject } from '../data/pages/projects'
import { fetchProjectReadme, renderReadmeHtml } from '../lib/readme'
import NotFoundPage from './NotFoundPage'

export default function ProjectReadmePage({ slug }) {
  const project = getProject(slug)
  const [status, setStatus] = useState('loading')
  const [html, setHtml] = useState('')
  const [source, setSource] = useState('')

  useEffect(() => {
    if (!project) return undefined

    let live = true
    setStatus('loading')
    setHtml('')

    fetchProjectReadme(project)
      .then((result) => {
        if (!live) return
        setHtml(renderReadmeHtml(result.markdown, project))
        setSource(result.source)
        setStatus('ready')
      })
      .catch(() => {
        if (live) setStatus('error')
      })

    return () => {
      live = false
    }
  }, [project])

  if (!project) return <NotFoundPage />

  const demoHref = demoPath(project) ?? project.link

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

        {status === 'ready' ? (
          <>
            <p className="section-note">
              {source === 'local' ? 'from this site' : 'from the project repo'}
            </p>
            <article
              className="blog-article-body readme-body"
              dangerouslySetInnerHTML={{ __html: html }}
            />
          </>
        ) : null}
      </section>
    </>
  )
}
