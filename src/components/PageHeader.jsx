// Page hero: the big title with its blinking cursor, plus an optional description.
// `cursor` holds extra props for the cursor block (the home page lets it escape).
export default function PageHeader({ title, description, slim = false, cursor }) {
  return (
    <header className="hero-panel">
      <div className="hero-copy">
        <h1 className={slim ? 'page-title page-title-slim' : 'page-title'}>
          {title}
          <span aria-hidden="true" {...cursor} className={`title-cursor ${cursor?.className ?? ''}`.trim()} />
        </h1>
        {description ? <p className="hero-text">{description}</p> : null}
      </div>
    </header>
  )
}
