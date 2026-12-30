import { useEffect } from 'react'
import type { Database } from '../types/database'

export function CreditsModal({
  data,
  entryCount,
  onClose,
}: {
  data: Database
  entryCount: number
  onClose: () => void
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const groupCounts = data.categories
    .map(([name], i) => `${name} ${data.entries.filter((e) => e.group === i).length} 条`)
    .join('、')

  return (
    <div className="lightbox" role="dialog" aria-modal="true" aria-label="资料与许可">
      <div className="credits-shell">
        <div className="lightbox-head">
          <div>
            <strong>资料来源与许可</strong>
            <div style={{ color: 'var(--muted)', fontSize: 12 }}>
              探索已知的未知 · 软件开发与 AI 术语词典
            </div>
          </div>
          <button type="button" className="btn" onClick={onClose}>
            关闭
          </button>
        </div>
        <div className="credits-body">
          <p>
            共收录 {entryCount.toLocaleString()} 个概念，涵盖{groupCounts}。可用开发专题、来源许可筛选，并按中文名、英文、缩写或别名搜索。
          </p>
          <h3>资料与许可</h3>
          <p>
            词条改编自公开资料与补充撰写。含 MDN 改编内容的词条按{' '}
            <a
              href="https://creativecommons.org/licenses/by-sa/2.5/"
              target="_blank"
              rel="noreferrer"
            >
              CC BY-SA 2.5
            </a>{' '}
            相同方式共享。
          </p>
          <ul className="credits-list">
            {data.sources.map((source) => (
              <li key={source.id}>
                <div className="credits-item-title">
                  {source.url ? (
                    <a href={source.url} target="_blank" rel="noreferrer">
                      {source.name}
                    </a>
                  ) : (
                    <span>{source.name}</span>
                  )}
                  <span className="license-pill">{source.license}</span>
                </div>
                {source.notice ? (
                  <p className="credits-notice">{source.notice}</p>
                ) : null}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  )
}
