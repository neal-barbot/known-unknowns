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
  const sentinelRef = useRef<HTMLDivElement>(null)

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

  return (
    <div className="gallery-layout">
      <div className="gallery-hero">
        <h1>灵感画廊</h1>
        <p>
          覆盖全部 {entries.length.toLocaleString()} 个词条：34 个精修沙盒 + 按词条生成的左右对比演示。点击卡片打开可编辑
          iframe 沙盒，并复制框架化 AI 提示词。
        </p>
      </div>

      <div className="gallery-tools">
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
        <span style={{ flex: 1 }} />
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
        <span style={{ color: 'var(--muted)', fontSize: 12 }}>
          {visible.length}/{galleryEntries.length}
        </span>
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
    >
      <div className="g-media" ref={mediaRef}>
        <span className={`g-badge${featured ? ' featured' : ''}`}>
          {featured ? '精选精修' : '左右对比'}
        </span>
        {srcdoc ? (
          <iframe title={`${entry.en} preview`} sandbox="allow-scripts" srcDoc={srcdoc} />
        ) : (
          <div className="empty-state" style={{ padding: 24 }}>
            加载预览…
          </div>
        )}
      </div>
      <div className="g-body">
        <h3>
          {entry.en}
          {entry.zh && entry.zh !== entry.en ? ` · ${entry.zh}` : ''}
        </h3>
        <p>{entry.brief}</p>
        <button type="button" className="btn primary" onClick={onOpen}>
          打开沙盒
        </button>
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
  const prompt = galleryPrompt(entry, fw) as string

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="lightbox" role="dialog" aria-modal="true" aria-label={entry.en}>
      <div className="lightbox-shell">
        <div className="lightbox-head">
          <div>
            <strong>
              {entry.en}
              {entry.zh && entry.zh !== entry.en ? ` · ${entry.zh}` : ''}
            </strong>
            <div style={{ color: 'var(--muted)', fontSize: 12 }}>{entry.cat}</div>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="btn" onClick={onOpenDict}>
              查看词典
            </button>
            <button type="button" className="btn" onClick={onClose}>
              关闭
            </button>
          </div>
        </div>
        <div className="lightbox-frames">
          <SandboxPair entry={entry} night={night} editable />
        </div>
        <div className="lightbox-foot">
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
              }}
            >
              复制 AI 提示词
            </button>
          </div>
          <textarea className="prompt-box" readOnly value={prompt} aria-label="AI 提示词" />
        </div>
      </div>
    </div>
  )
}
