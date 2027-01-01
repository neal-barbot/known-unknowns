import { X } from 'lucide-react'
import { useEffect, useRef } from 'react'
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
  const closeRef = useRef<HTMLButtonElement>(null)
  const shellRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null
    closeRef.current?.focus()

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose()
        return
      }
      if (e.key !== 'Tab' || !shellRef.current) return
      const focusable = shellRef.current.querySelectorAll<HTMLElement>(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
      )
      if (!focusable.length) return
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      prev?.focus?.()
    }
  }, [onClose])

  const groupCounts = data.categories
    .map(([name], i) => `${name} ${data.entries.filter((e) => e.group === i).length} 条`)
    .join('、')

  return (
    <div
      className="lightbox"
      role="dialog"
      aria-modal="true"
      aria-label="资料来源与许可"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="credits-shell" ref={shellRef}>
        <div className="lightbox-head">
          <div className="lightbox-head-title">
            <strong>资料来源与许可</strong>
            <div className="lightbox-head-sub">
              探索已知的未知 · 软件开发与 AI 术语词典
            </div>
          </div>
          <button
            ref={closeRef}
            type="button"
            className="icon-btn lightbox-close"
            aria-label="关闭"
            onClick={onClose}
          >
            <X size={16} />
          </button>
        </div>
        <div className="credits-body">
          <p>
            共收录 {entryCount.toLocaleString()} 个概念，涵盖{groupCounts}。可用开发专题、来源许可筛选，并按中文名、英文、缩写或别名搜索。
          </p>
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
                  <details className="credits-license">
                    <summary>许可说明</summary>
                    <p className="credits-notice">{source.notice}</p>
                  </details>
                ) : null}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  )
}
