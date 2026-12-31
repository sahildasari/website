import { useVisitors } from '../lib/visitors'

// Live visitor numbers in the bottom left corner, wired together like the copper
// traces beside the home title. The last pad is lit, for the people here right now.
// It keeps counting while hidden, so games and boards still register a visit.
export default function Visitors({ hidden }) {
  const visitors = useVisitors()
  if (!visitors || hidden) return null

  const rows = [
    ['visits', visitors.visits],
    ['unique', visitors.unique],
    ['here now', visitors.onSite],
  ]

  return (
    <section aria-labelledby="visitors-title" className="visitors">
      <h2 className="section-label" id="visitors-title">visitors</h2>
      <dl>
        {rows.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value.toLocaleString('en-US')}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
