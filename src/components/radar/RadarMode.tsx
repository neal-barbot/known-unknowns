import { Renderer } from '@openuidev/react-lang'
import { useMemo, useState } from 'react'
import { useRadarChecks } from '../../hooks/useRadarChecks'
import { buildSymptomProgram } from '../../lib/openui-programs'
import { handleDomainAction } from '../../openui/handle-action'
import { knownUnknownsLibrary } from '../../openui/library'
import type { Entry, VibeStage, VibeSymptom, XPrompt } from '../../types/database'
import { CopyButton } from '../CopyButton'

const RADAR_CATS = [
  '全部',
  '页面卡顿与性能',
  '交互与布局坑',
  '接口与并发',
  '数据库与缓存',
  '安全与上线',
  'AI 协作跑偏',
]

type Tab = 'symptoms' | 'map' | 'prompts'

export function RadarMode({
  symptoms,
  stages,
  xPrompts,
  byId,
  onOpenEntry,
}: {
  symptoms: VibeSymptom[]
  stages: VibeStage[]
  xPrompts: XPrompt[]
  byId: Map<string, Entry>
  onOpenEntry: (id: string) => void
}) {
  const [tab, setTab] = useState<Tab>('symptoms')
  const [cat, setCat] = useState('全部')
  const [query, setQuery] = useState('')
  const totalItems = useMemo(
    () => stages.reduce((n, s) => n + s.items.length, 0),
    [stages],
  )
  const { checked, toggle, progress, count } = useRadarChecks(totalItems)

  const filteredSymptoms = useMemo(() => {
    const q = query.trim().toLowerCase()
    return symptoms.filter((s) => {
      if (cat !== '全部' && s.cat !== cat) return false
      if (!q) return true
      const hay = [s.symptom, s.why, s.cat, ...(s.keywords || [])].join(' ').toLowerCase()
      return hay.includes(q)
    })
  }, [symptoms, cat, query])

  return (
    <div className="radar-layout">
      <div className="radar-hero">
        <h1>症状与盲区</h1>
        <p>
          从 Vibe Coding 踩坑症状反查专业术语，对照 6 阶段盲区清单持续清点「未知的未知」，并收藏 15 条精选
          X 提示词。
        </p>
      </div>

      <div className="radar-tabs" role="tablist">
        {(
          [
            ['symptoms', '症状反查'],
            ['map', '盲区雷达'],
            ['prompts', 'X 提示词'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'symptoms' ? (
        <>
          <div className="gallery-tools">
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="搜索症状关键词"
              aria-label="搜索症状"
              style={{
                height: 32,
                borderRadius: 999,
                border: '1px solid var(--line)',
                background: 'var(--bg-elevated)',
                padding: '0 12px',
                minWidth: 180,
              }}
            />
            {RADAR_CATS.map((c) => (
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
            <span style={{ color: 'var(--muted)', fontSize: 12 }}>
              {filteredSymptoms.length} 条
            </span>
          </div>
          <div className="symptom-grid">
            {filteredSymptoms.map((s) => (
              <SymptomCard
                key={s.id}
                symptom={s}
                byId={byId}
                onOpenEntry={onOpenEntry}
              />
            ))}
          </div>
        </>
      ) : null}

      {tab === 'map' ? (
        <>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
            <strong>
              盲区自检进度 {count}/{totalItems}
            </strong>
            <span style={{ color: 'var(--muted)' }}>{progress}%</span>
          </div>
          <div className="progress" aria-hidden="true">
            <span style={{ width: `${progress}%` }} />
          </div>
          <div style={{ display: 'grid', gap: 14 }}>
            {stages.map((stage) => (
              <section key={stage.id} className="stage-card">
                <h3 style={{ margin: '0 0 4px' }}>
                  {stage.no}. {stage.title}
                </h3>
                <p style={{ margin: '0 0 8px', color: 'var(--muted)', fontSize: 13 }}>
                  {stage.when}
                </p>
                {stage.items.map((item) => (
                  <label key={item.id} className="check-item">
                    <input
                      type="checkbox"
                      checked={checked.has(item.id)}
                      onChange={() => toggle(item.id)}
                    />
                    <span>
                      <strong>{item.title}</strong>
                      <div style={{ color: 'var(--muted)', fontSize: 13, marginTop: 4 }}>
                        {item.pitfall}
                      </div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
                        {item.terms.map((id) => {
                          const term = byId.get(id)
                          return (
                            <button
                              key={id}
                              type="button"
                              className="chip"
                              onClick={() => onOpenEntry(id)}
                            >
                              {term?.en ?? id}
                            </button>
                          )
                        })}
                      </div>
                    </span>
                  </label>
                ))}
                {stage.auditPrompt ? (
                  <div className="audit-block">
                    <div className="audit-head">
                      <strong>自查提示词</strong>
                      <CopyButton text={stage.auditPrompt} label="复制自查提示词" className="btn" />
                    </div>
                    <pre className="audit-prompt">{stage.auditPrompt}</pre>
                  </div>
                ) : null}
              </section>
            ))}
          </div>
        </>
      ) : null}

      {tab === 'prompts' ? (
        <div className="symptom-grid">
          {xPrompts.map((xp) => (
            <article key={xp.id} className="x-card">
              <h3 style={{ margin: '0 0 6px', fontSize: 15 }}>{xp.title}</h3>
              <div style={{ color: 'var(--muted)', fontSize: 12, marginBottom: 8 }}>
                {xp.category}
                {xp.handle ? ` · ${xp.handle}` : ''}
                {xp.date ? ` · ${xp.date}` : ''}
              </div>
              <p style={{ margin: '0 0 10px', fontSize: 13 }}>{xp.takeaway || xp.excerpt}</p>
              <div className="ask-row">
                {xp.url ? (
                  <a className="btn" href={xp.url} target="_blank" rel="noreferrer">
                    查看原帖
                  </a>
                ) : null}
                <CopyButton
                  text={xp.prompt || xp.verbatim || ''}
                  label="复制提示词"
                  className="btn primary"
                />
              </div>
            </article>
          ))}
        </div>
      ) : null}
    </div>
  )
}

function SymptomCard({
  symptom,
  byId,
  onOpenEntry,
}: {
  symptom: VibeSymptom
  byId: Map<string, Entry>
  onOpenEntry: (id: string) => void
}) {
  const program = useMemo(() => {
    const labels = symptom.terms.map((id) => {
      const term = byId.get(id)
      return { id, label: term?.en ?? id }
    })
    // Prefer host-resolved labels inside the Lang program
    void labels
    return buildSymptomProgram({
      ...symptom,
      terms: symptom.terms,
    })
  }, [symptom, byId])
  return (
    <article className="symptom-card">
      <Renderer
        response={program}
        library={knownUnknownsLibrary}
        isStreaming={false}
        onAction={(e) => {
          void handleDomainAction(e)
        }}
      />
      <div className="ask-row" style={{ marginTop: 10 }}>
        <CopyButton text={symptom.fixPrompt} label="复制修复提示词" className="btn primary" />
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
        {symptom.terms.map((id) => {
          const term = byId.get(id)
          return (
            <button key={id} type="button" className="chip" onClick={() => onOpenEntry(id)}>
              {term?.en ?? id}
            </button>
          )
        })}
      </div>
    </article>
  )
}
