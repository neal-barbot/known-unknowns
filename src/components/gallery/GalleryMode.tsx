import { X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import {
  GALLERY_ORDER,
  getDemoForEntry,
  galleryFramework,
  galleryFrameworks,
  galleryPrompt,
  isFeaturedDemo,
  sandboxDoc,
  setGalleryFramework,
} from '../../lib/demo-engine.js'
import type { Entry, XPrompt } from '../../types/database'
import { SandboxPair } from '../SandboxPair'

const BATCH = 24

function useIsMobile(breakpoint = 760) {
  const [mobile, setMobile] = useState(
    () => typeof window !== 'undefined' && window.matchMedia(`(max-width: ${breakpoint}px)`).matches,
  )
  useEffect(() => {
    const mq = window.matchMedia(`(max-width: ${breakpoint}px)`)
    const onChange = () => setMobile(mq.matches)
    onChange()
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [breakpoint])
  return mobile
}

export function GalleryMode({
  entries,
  xPrompts,
  night,
  focusId,
  onOpenEntry,
}: {
  entries: Entry[]
  xPrompts: XPrompt[]
  night: boolean
  focusId: string | null
  onOpenEntry: (id: string) => void
}) {
  const [cat, setCat] = useState('全部')
  const [sort, setSort] = useState<'featured' | 'alpha' | 'cat'>('featured')
  const [shown, setShown] = useState(BATCH)
  const [lightboxId, setLightboxId] = useState<string | null>(focusId)
  const [filtersOpen, setFiltersOpen] = useState(false)
  const sentinelRef = useRef<HTMLDivElement>(null)
  const isMobile = useIsMobile()

  const galleryEntries = useMemo(() => {
    const base = entries.filter((t) => {
      const d = getDemoForEntry(t)
      return d && d.proCode
    })
    const list =
      cat === '全部' ? base : cat === '精选' ? base.filter(isFeaturedDemo) : base.filter((t) => t.cat === cat)
    const ranked = [...list]
    if (sort === 'featured') {
      ranked.sort((a, b) => {
        const ra = featuredRank(a)
        const rb = featuredRank(b)
        return ra - rb || a.en.localeCompare(b.en)
      })
    } else if (sort === 'alpha') {
      ranked.sort((a, b) => a.en.localeCompare(b.en))
    } else {
      ranked.sort((a, b) => a.cat.localeCompare(b.cat) || a.en.localeCompare(b.en))
    }
    return ranked
  }, [entries, cat, sort])

  const cats = useMemo(() => {
    const set = new Set(entries.map((e) => e.cat))
    return ['全部', '精选', ...[...set].sort((a, b) => a.localeCompare(b))]
  }, [entries])

  useEffect(() => {
    setShown(BATCH)
  }, [cat, sort])

  useEffect(() => {
    if (focusId) setLightboxId(focusId)
  }, [focusId])

  useEffect(() => {
    const el = sentinelRef.current
    if (!el) return
    const io = new IntersectionObserver((items) => {
      if (items.some((i) => i.isIntersecting)) {
        setShown((n) => Math.min(n + BATCH, galleryEntries.length))
      }
    })
    io.observe(el)
    return () => io.disconnect()
  }, [galleryEntries.length])

  const visible = galleryEntries.slice(0, shown)
  const active = lightboxId
    ? entries.find((e) => e.id === lightboxId) ||
      (xPrompts.find((x) => x.id === lightboxId) as unknown as Entry | undefined)
    : null

  const showCats = !isMobile || filtersOpen

  return (
    <div className="gallery-layout">
      <div className="gallery-hero">
        <h1>灵感画廊</h1>
        <p>
          覆盖全部 {entries.length.toLocaleString()}{' '}
          个词条：精修沙盒与按词条生成的对比演示。点击卡片打开可编辑沙盒，并复制框架化 AI 提示词。
        </p>
      </div>

      <div className="gallery-tools">
        <div className="gallery-tools-main">
          {isMobile ? (
            <button
              type="button"
              className="btn filter-toggle"
              aria-expanded={filtersOpen}
              onClick={() => setFiltersOpen((v) => !v)}
            >
              筛选{cat !== '全部' ? ` · ${cat}` : ''}
            </button>
          ) : null}
          {showCats ? (
            <div className="gallery-cat-scroll" role="group" aria-label="分类筛选">
              {cats.map((c) => (
                <button
                  key={c}
                  type="button"
                  className="chip"
                  aria-pressed={cat === c}
                  onClick={() => setCat(c)}
                >
                  {c}
                </button>
              ))}
            </div>
          ) : null}
        </div>
        <div className="gallery-tools-meta">
          {(
            [
              ['featured', '精选优先'],
              ['alpha', '字母'],
              ['cat', '分类'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              className="chip"
              aria-pressed={sort === id}
              onClick={() => setSort(id)}
            >
              {label}
            </button>
          ))}
          <span className="gallery-count">
            {visible.length}/{galleryEntries.length}
          </span>
        </div>
      </div>

      <div className="gallery-grid">
        {visible.map((entry, index) => (
          <GalleryCard
            key={entry.id}
            entry={entry}
            night={night}
            index={index}
            onOpen={() => setLightboxId(entry.id)}
          />
        ))}
      </div>
      <div ref={sentinelRef} style={{ height: 24 }} />

      {active && 'effectCompare' in active ? (
        <Lightbox
          entry={active as Entry}
          night={night}
          onClose={() => setLightboxId(null)}
          onOpenDict={() => {
            onOpenEntry(active.id)
            setLightboxId(null)
          }}
        />
      ) : null}
    </div>
  )
}

function featuredRank(entry: Entry) {
  const order = GALLERY_ORDER as string[]
  const i = order.indexOf(entry.id)
  return isFeaturedDemo(entry) ? (i < 0 ? 50 : i) : 99
}

function GalleryCard({
  entry,
  night,
  index,
  onOpen,
}: {
  entry: Entry
  night: boolean
  index: number
  onOpen: () => void
}) {
  const demo = getDemoForEntry(entry)
  const featured = isFeaturedDemo(entry)
  const [srcdoc, setSrcdoc] = useState('')
  const mediaRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = mediaRef.current
    if (!el || !demo?.proCode) return
    const io = new IntersectionObserver(
      (items) => {
        if (!items.some((i) => i.isIntersecting)) return
        setSrcdoc(sandboxDoc(demo.proCode, night))
        io.disconnect()
      },
      { rootMargin: '240px 0px' },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [demo, night])

  return (
    <article
      className="g-card"
      style={{ animationDelay: `${Math.min(index, 12) * 30}ms` }}
      role="button"
      tabIndex={0}
      aria-label={`打开 ${entry.en} 沙盒`}
      onClick={onOpen}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onOpen()
        }
      }}
    >
      <div className="g-media" ref={mediaRef}>
        {srcdoc ? (
          <iframe title={`${entry.en} preview`} sandbox="allow-scripts" srcDoc={srcdoc} />
        ) : (
          <div className="empty-state" style={{ padding: 24 }}>
            加载预览…
          </div>
        )}
        <div className="g-media-fade" aria-hidden="true" />
      </div>
      <div className="g-body">
        <span className={`g-badge${featured ? ' featured' : ''}`}>
          {featured ? '精选精修' : '术语演示'}
        </span>
        <h3>
          {entry.en}
          {entry.zh && entry.zh !== entry.en ? ` · ${entry.zh}` : ''}
        </h3>
        <p>{entry.brief}</p>
        <span className="g-card-link">进入沙盒 →</span>
      </div>
    </article>
  )
}

function Lightbox({
  entry,
  night,
  onClose,
  onOpenDict,
}: {
  entry: Entry
  night: boolean
  onClose: () => void
  onOpenDict: () => void
}) {
  const frameworks = galleryFrameworks(entry) as string[]
  const [fw, setFw] = useState(() => galleryFramework(entry) as string)
  const [copied, setCopied] = useState(false)
  const [promptExpanded, setPromptExpanded] = useState(false)
  const [compareSide, setCompareSide] = useState<'plain' | 'pro'>('pro')
  const [footOpen, setFootOpen] = useState(true)
  const shellRef = useRef<HTMLDivElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const isMobile = useIsMobile()
  const prompt = galleryPrompt(entry, fw) as string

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

  return (
    <div
      className="lightbox"
      role="dialog"
      aria-modal="true"
      aria-label={entry.en}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="lightbox-shell" ref={shellRef}>
        <div className="lightbox-head">
          <div className="lightbox-head-title">
            <strong>
              {entry.en}
              {entry.zh && entry.zh !== entry.en ? ` · ${entry.zh}` : ''}
            </strong>
            <div className="lightbox-head-sub">{entry.cat}</div>
          </div>
          <div className="lightbox-head-actions">
            <button type="button" className="btn" onClick={onOpenDict}>
              查看词典
            </button>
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
        </div>

        {isMobile ? (
          <div className="lightbox-segment" role="tablist" aria-label="对比切换">
            <button
              type="button"
              role="tab"
              aria-selected={compareSide === 'plain'}
              onClick={() => setCompareSide('plain')}
            >
              大白话
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={compareSide === 'pro'}
              onClick={() => setCompareSide('pro')}
            >
              专业术语
            </button>
          </div>
        ) : null}

        <div className="lightbox-frames">
          <SandboxPair
            entry={entry}
            night={night}
            editable={false}
            mobileSide={isMobile ? compareSide : 'both'}
          />
        </div>

        <div className={`lightbox-foot${footOpen ? '' : ' collapsed'}`}>
          {isMobile ? (
            <button
              type="button"
              className="btn ghost lightbox-foot-toggle"
              onClick={() => setFootOpen((v) => !v)}
            >
              {footOpen ? '收起提示词' : '展开提示词'}
            </button>
          ) : null}
          {footOpen ? (
            <>
              <div className="ask-row">
                {frameworks.map((name) => (
                  <button
                    key={name}
                    type="button"
                    className="chip"
                    aria-pressed={fw === name}
                    onClick={() => {
                      setFw(name)
                      setGalleryFramework(entry.id, name)
                    }}
                  >
                    {name}
                  </button>
                ))}
                <button
                  type="button"
                  className="btn primary"
                  onClick={async () => {
                    await navigator.clipboard.writeText(prompt)
                    setCopied(true)
                    window.setTimeout(() => setCopied(false), 1500)
                  }}
                >
                  {copied ? '已复制' : '复制 AI 提示词'}
                </button>
              </div>
              <div className="prompt-box-wrap">
                <textarea
                  className={`prompt-box${promptExpanded ? ' expanded' : ''}`}
                  readOnly
                  value={prompt}
                  aria-label="AI 提示词"
                />
                <button
                  type="button"
                  className="btn ghost prompt-expand"
                  onClick={() => setPromptExpanded((v) => !v)}
                >
                  {promptExpanded ? '收起' : '展开'}
                </button>
              </div>
            </>
          ) : null}
        </div>
      </div>
    </div>
  )
}
