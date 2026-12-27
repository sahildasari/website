import { useState } from 'react'
import { demoPath, projectPath } from '../data/pages/projects'

// One project in the original horizontal list: title and description on the left,
// tags and actions on the right. Hover lifts the row and fades in the project
// picture; expand opens the on-site README page.
// Used by the home and projects pages.
export default function ProjectRow({ project, commit, hours, tag, updated, ...itemProps }) {
  const [coverFailed, setCoverFailed] = useState(false)
  const cover = !coverFailed && project.cover ? project.cover : null
  const demoLabel = project.linkLabel ?? 'try'
  // Games and boards open on the site; every other demo opens in a new tab.
  const demoLink = demoPath(project)
    ? { href: demoPath(project) }
    : { href: project.link, rel: 'noreferrer', target: '_blank' }
  const readmeHref = projectPath(project)

  return (
    <li className="project-item" {...itemProps}>
      <div className={`project-row${cover ? '' : ' project-row-plain'}`}>
        <div className="project-row-media" aria-hidden="true">
          {cover ? (
            <img
              alt=""
              loading="lazy"
              src={cover}
              onError={() => setCoverFailed(true)}
            />
          ) : (
            <span className="project-row-fallback">{project.title.slice(0, 1)}</span>
          )}
        </div>
        <div className="project-row-scrim" aria-hidden="true" />

        <a className="project-main" href={readmeHref}>
          <span className="link-title">
            {project.title}
            <span className="link-arrow" aria-hidden="true">→</span>
            {hours ? (
              <span className="project-hours" title="Coding time tracked with Hackatime">
                {hours} logged
              </span>
            ) : null}
          </span>
          <span className="link-desc">{project.description}</span>
          {commit !== undefined ? (
            // A blank line holds the row's height until GitHub answers.
            <span className="project-commit" title={commit}>
              {commit ? `latest: ${commit}` : '\u00a0'}
            </span>
          ) : null}
        </a>
        <span className="project-side">
          {tag ? <span className="project-tag">{tag}</span> : null}
          {updated ? <span className="project-tag">{updated}</span> : null}
          <span className="project-actions">
            <a className="project-expand" href={readmeHref}>
              expand
            </a>
            <a
              className="project-repo"
              href={project.repoUrl}
              rel="noreferrer"
              target="_blank"
            >
              repo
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
          </span>
        </span>
      </div>
    </li>
  )
}
