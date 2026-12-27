// Build-time snapshots of each project's README. scripts/fetch-readmes.js
// refreshes these files before a production build; the copies in git keep
// local dev and a GitHub outage from leaving the pages empty.
const modules = import.meta.glob('./readmes/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
})

export function getBundledReadme(slug) {
  return modules[`./readmes/${slug}.md`] ?? null
}
