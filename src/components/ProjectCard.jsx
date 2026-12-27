import { useState } from 'react'
import { demoPath, projectPath } from '../data/pages/projects'

// One project as a card: clean at rest, then a slight lift and the project
// picture fading in behind the text. Expand opens the on-site README page.
export default function ProjectCard({ project, commit, hours, tag, updated, ...itemProps }) {
  const [coverFailed, setCoverFailed] = useState(false)
  const cover = !coverFailed && project.cover ? project.cover : null
  const demoLabel = project.linkLabel ?? 'try'
  const demoLink = demoPath(project)
    ? { href: demoPath(project) }
    : { href: project.link, rel: 'noreferrer', target: '_blank' }
  const readmeHref = projectPath(project)

  return (
    <li
      className={`project-item project-card${cover ? '' : ' project-card-plain'}`}
      {...itemProps}
    >
      <div className="project-card-media" aria-hidden="true">
        {cover ? (
          <img
            alt=""
            loading="lazy"
            src={cover}
            onError={() => setCoverFailed(true)}
          />
        ) : (
          <span className="project-card-fallback">{project.title.slice(0, 1)}</span>
        )}
      </div>
      <div className="project-card-scrim" aria-hidden="true" />

      <div className="project-card-body">
        <a className="project-main" href={readmeHref}>
          <span className="link-title">
            {project.title}
            {hours ? (
              <span className="project-hours" title="Coding time tracked with Hackatime">
                {hours} logged
              </span>
            ) : null}
          </span>
          <span className="link-desc">{project.description}</span>
          {commit !== undefined ? (
            <span className="project-commit" title={commit}>
              {commit ? `latest: ${commit}` : '\u00a0'}
            </span>
          ) : null}
        </a>

        <div className="project-card-meta">
          {tag ? <span className="project-tag">{tag}</span> : null}
          {updated ? <span className="project-tag">{updated}</span> : null}
        </div>

        <div className="project-card-actions">
          <a className="project-expand" href={readmeHref}>
            expand
          </a>
          {project.link ? (
            <a
              aria-label={`${demoLabel}: ${project.title}`}
              className="project-demo"
              {...demoLink}
            >
              {demoLabel}
            </a>
          ) : null}
          <a
            className="project-repo"
            href={project.repoUrl}
            rel="noreferrer"
            target="_blank"
          >
            repo
          </a>
        </div>
      </div>
    </li>
  )
}
