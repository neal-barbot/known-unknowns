import type { Entry, Source } from '../types/database'

export function EntrySources({
  entry,
  sources,
  onOpenCredits,
}: {
  entry: Entry
  sources: Source[]
  onOpenCredits?: () => void
}) {
  const byId = new Map(sources.map((s) => [s.id, s]))
  const ids = entry.src ?? []
  if (!ids.length) return null

  const hasMdn = ids.includes('md')

  return (
    <footer className="entry-sources">
      <div className="entry-sources-head">
        <strong>资料来源与许可</strong>
        {onOpenCredits ? (
          <button type="button" className="btn ghost" onClick={onOpenCredits}>
            查看全部来源
          </button>
        ) : null}
      </div>
      <ul className="entry-sources-list">
        {ids.map((id) => {
          const source = byId.get(id)
          if (!source) return null
          return (
            <li key={id}>
              {source.url ? (
                <a href={source.url} target="_blank" rel="noreferrer">
                  {source.name}
                </a>
              ) : (
                <span>{source.name}</span>
              )}
              <span className="license-pill">{source.license}</span>
            </li>
          )
        })}
      </ul>
      {hasMdn ? (
        <p className="entry-sources-note">
          本篇含 MDN 改编内容，依{' '}
          <a
            href="https://creativecommons.org/licenses/by-sa/2.5/"
            target="_blank"
            rel="noreferrer"
          >
            CC BY-SA 2.5
          </a>{' '}
          相同方式共享；转载或改编需保留署名、来源、许可与变更说明。
        </p>
      ) : null}
    </footer>
  )
}
