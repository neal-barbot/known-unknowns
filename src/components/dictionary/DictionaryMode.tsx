import { Search } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useVirtualizer } from '@tanstack/react-virtual'
import type { Database, Entry, TopicSection } from '../../types/database'
import { filterEntries } from '../../lib/search'
import { EntrySources } from '../EntrySources'
import { OpenUILangPanel } from '../OpenUILangPanel'
import { SandboxPair } from '../SandboxPair'

type TopicKey = string

function topicKey(section: string, name: string): TopicKey {
  return `${section}::${name}`
}

function flattenTopics(sections: TopicSection[]) {
  return sections.flatMap(([section, items]) =>
    items.map(([name, ids]) => ({
      key: topicKey(section, name),
      section,
      name,
      ids,
    })),
  )
}

export function DictionaryMode({
  data,
  entries,
  byId,
  night,
  selectedId,
  onSelect,
  onOpenGallery,
  onOpenCredits,
}: {
  data: Database
  entries: Entry[]
  byId: Map<string, Entry>
  night: boolean
  selectedId: string | null
  onSelect: (id: string) => void
  onOpenGallery: (id: string) => void
  onOpenCredits?: () => void
}) {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<string | null>(null)
  const [group, setGroup] = useState<number | null>(null)
  const [sourceId, setSourceId] = useState<string | null>(null)
  const [topic, setTopic] = useState<TopicKey | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLDivElement>(null)

  const topics = useMemo(() => flattenTopics(data.topics ?? []), [data.topics])
  const topicIds = useMemo(() => {
    if (!topic) return null
    const hit = topics.find((t) => t.key === topic)
    return hit ? new Set(hit.ids) : null
  }, [topic, topics])

  const filtered = useMemo(
    () =>
      filterEntries(entries, {
        query,
        category,
        group,
        sourceId,
        topicIds,
      }),
    [entries, query, category, group, sourceId, topicIds],
  )

  const selectedInFilter = selectedId
    ? filtered.find((e) => e.id === selectedId)
    : undefined
  const selected = selectedInFilter ?? filtered[0]

  useEffect(() => {
    if (filtered[0] && (!selectedId || !filtered.some((e) => e.id === selectedId))) {
      onSelect(filtered[0].id)
    }
  }, [filtered, selectedId, onSelect])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName
      const typing =
        tag === 'INPUT' || tag === 'TEXTAREA' || (e.target as HTMLElement)?.isContentEditable
      if ((e.key === '/' || ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k')) && !typing) {
        e.preventDefault()
        inputRef.current?.focus()
        inputRef.current?.select()
      }
      if (e.key === 'Escape' && document.activeElement === inputRef.current) {
        setQuery('')
        inputRef.current?.blur()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const virtualizer = useVirtualizer({
    count: filtered.length,
    getScrollElement: () => listRef.current,
    estimateSize: () => 88,
    measureElement: (el) => el.getBoundingClientRect().height,
    overscan: 12,
  })

  const groupLabels = data.categories.map(([name]) => name)
  const catsForGroup =
    group == null
      ? data.categories.flatMap(([, cats]) => cats)
      : data.categories[group]?.[1] ?? []

  return (
    <div className="dict-layout">
      <aside className="dict-sidebar">
        <div className="search-box">
          <div className="search-wrap">
            <Search size={15} />
            <input
              ref={inputRef}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="搜索术语（/ 或 ⌘K）"
              aria-label="搜索术语"
            />
          </div>
        </div>
        <div className="filter-row" aria-label="分组">
          <button
            type="button"
            className="chip"
            aria-pressed={group == null}
            onClick={() => {
              setGroup(null)
              setCategory(null)
            }}
          >
            全部
          </button>
          {groupLabels.map((name, i) => (
            <button
              key={name}
              type="button"
              className="chip"
              aria-pressed={group === i}
              onClick={() => {
                setGroup(i)
                setCategory(null)
              }}
            >
              {name}
            </button>
          ))}
        </div>
        <div className="filter-row" aria-label="分类">
          <button
            type="button"
            className="chip"
            aria-pressed={category == null}
            onClick={() => setCategory(null)}
          >
            全部分类
          </button>
          {catsForGroup.map((cat) => (
            <button
              key={cat}
              type="button"
              className="chip"
              aria-pressed={category === cat}
              onClick={() => setCategory(cat)}
            >
              {cat}
            </button>
          ))}
        </div>
        <div className="filter-row" aria-label="开发专题">
          <button
            type="button"
            className="chip"
            aria-pressed={topic == null}
            onClick={() => setTopic(null)}
          >
            全部专题
          </button>
          {topics.map((t) => (
            <button
              key={t.key}
              type="button"
              className="chip"
              aria-pressed={topic === t.key}
              title={`${t.section} · ${t.name}`}
              onClick={() => setTopic(t.key)}
            >
              {t.name}
            </button>
          ))}
        </div>
        <div className="filter-row" aria-label="资料来源">
          <button
            type="button"
            className="chip"
            aria-pressed={sourceId == null}
            onClick={() => setSourceId(null)}
          >
            全部来源
          </button>
          {data.sources.map((source) => (
            <button
              key={source.id}
              type="button"
              className="chip"
              aria-pressed={sourceId === source.id}
              title={`${source.name} · ${source.license}`}
              onClick={() => setSourceId(source.id)}
            >
              {source.name.replace(/ · .*$/, '')}
            </button>
          ))}
        </div>
        <div className="entry-list" ref={listRef}>
          <div
            style={{
              height: virtualizer.getTotalSize(),
              width: '100%',
              position: 'relative',
            }}
          >
            {virtualizer.getVirtualItems().map((item) => {
              const entry = filtered[item.index]
              return (
                <div
                  key={entry.id}
                  data-index={item.index}
                  ref={virtualizer.measureElement}
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    width: '100%',
                    transform: `translateY(${item.start}px)`,
                  }}
                >
                  <button
                    type="button"
                    className="entry-row"
                    aria-current={selected?.id === entry.id}
                    onClick={() => onSelect(entry.id)}
                  >
                    <div className="en">
                      {entry.en}
                      {entry.zh && entry.zh !== entry.en ? ` · ${entry.zh}` : ''}
                    </div>
                    <div className="meta">
                      <span>{entry.cat}</span>
                      <span>{entry.brief}</span>
                    </div>
                  </button>
                </div>
              )
            })}
          </div>
          {!filtered.length ? (
            <div className="empty-state">没有匹配的词条</div>
          ) : null}
        </div>
      </aside>

      <section className="dict-reader" aria-label="词条详情">
        {selected ? (
          <>
            <div className="reader-toolbar">
              <button
                type="button"
                className="btn primary"
                onClick={() => onOpenGallery(selected.id)}
              >
                打开灵感画廊演示
              </button>
              <span style={{ color: 'var(--muted)', fontSize: 12 }}>
                {filtered.length.toLocaleString()} 条结果
              </span>
            </div>
            <OpenUILangPanel entry={selected} />
            {selected.example ? (
              <div className="entry-block">
                <h3>实战例子</h3>
                <p>{selected.example}</p>
              </div>
            ) : null}
            {selected.contrast ? (
              <p style={{ color: 'var(--muted)', fontSize: 13, marginTop: 16 }}>
                <strong style={{ color: 'var(--ink)' }}>对比：</strong>
                {selected.contrast}
              </p>
            ) : null}
            {selected.related?.length ? (
              <div style={{ marginTop: 14, display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {selected.related.map((id) => {
                  const rel = byId.get(id)
                  if (!rel) return null
                  return (
                    <button
                      key={id}
                      type="button"
                      className="chip"
                      onClick={() => onSelect(id)}
                    >
                      {rel.en}
                    </button>
                  )
                })}
              </div>
            ) : null}
            <EntrySources
              entry={selected}
              sources={data.sources}
              onOpenCredits={onOpenCredits}
            />
            <SandboxPair entry={selected} night={night} />
          </>
        ) : (
          <div className="empty-state">选择左侧词条开始探索</div>
        )}
      </section>
    </div>
  )
}
