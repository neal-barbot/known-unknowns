import { ChevronDown, Search } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useVirtualizer } from '@tanstack/react-virtual'
import type { Database, Entry, TopicSection } from '../../types/database'
import { filterEntries } from '../../lib/search'
import { EntrySources } from '../EntrySources'
import { OpenUILangPanel } from '../OpenUILangPanel'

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

export function DictionaryMode({
  data,
  entries,
  byId,
  selectedId,
  onSelect,
  onOpenGallery,
  onOpenCredits,
}: {
  data: Database
  entries: Entry[]
  byId: Map<string, Entry>
  night?: boolean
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
  const [filtersOpen, setFiltersOpen] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const isMobile = useIsMobile()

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

  const activeFilterCount = [group != null, category != null, topic != null, sourceId != null].filter(
    Boolean,
  ).length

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

  const showFilters = !isMobile || filtersOpen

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
              placeholder={isMobile ? '搜索术语' : '搜索术语（/ 或 ⌘K）'}
              aria-label="搜索术语"
            />
          </div>
          {isMobile ? (
            <button
              type="button"
              className="btn filter-toggle"
              aria-expanded={filtersOpen}
              onClick={() => setFiltersOpen((v) => !v)}
            >
              筛选{activeFilterCount ? ` · ${activeFilterCount}` : ''}
              <ChevronDown size={14} data-open={filtersOpen ? 'true' : 'false'} />
            </button>
          ) : null}
        </div>

        {showFilters ? (
          <div className="dict-filters">
            <div className="filter-selects">
              <label className="filter-select">
                <span>分组</span>
                <select
                  value={group == null ? '' : String(group)}
                  onChange={(e) => {
                    const v = e.target.value
                    setGroup(v === '' ? null : Number(v))
                    setCategory(null)
                  }}
                >
                  <option value="">全部</option>
                  {groupLabels.map((name, i) => (
                    <option key={name} value={i}>
                      {name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="filter-select">
                <span>分类</span>
                <select
                  value={category ?? ''}
                  onChange={(e) => setCategory(e.target.value || null)}
                >
                  <option value="">全部分类</option>
                  {catsForGroup.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </label>
              <label className="filter-select">
                <span>专题</span>
                <select
                  value={topic ?? ''}
                  onChange={(e) => setTopic(e.target.value || null)}
                >
                  <option value="">全部专题</option>
                  {topics.map((t) => (
                    <option key={t.key} value={t.key}>
                      {t.section} · {t.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="filter-select">
                <span>来源</span>
                <select
                  value={sourceId ?? ''}
                  onChange={(e) => setSourceId(e.target.value || null)}
                >
                  <option value="">全部来源</option>
                  {data.sources.map((source) => (
                    <option key={source.id} value={source.id}>
                      {source.name.replace(/ · .*$/, '')}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>
        ) : null}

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
              const showZh = entry.zh && entry.zh.toLowerCase() !== entry.en.toLowerCase()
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
                      {showZh ? <span className="zh"> · {entry.zh}</span> : null}
                    </div>
                    <div className="meta">
                      <span className="meta-cat">{entry.cat}</span>
                      <span className="meta-brief">{entry.brief}</span>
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
              <span className="reader-count">
                {filtered.length.toLocaleString()} 条结果
              </span>
            </div>
            <OpenUILangPanel entry={selected} data={data} byId={byId} />
            <EntrySources
              entry={selected}
              sources={data.sources}
              onOpenCredits={onOpenCredits}
            />
          </>
        ) : (
          <div className="empty-state">选择左侧词条开始探索</div>
        )}
      </section>
    </div>
  )
}
