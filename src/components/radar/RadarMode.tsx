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
          从踩坑症状反查专业术语，对照 6 阶段盲区清单持续清点「未知的未知」，并收藏精选提示词。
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
          <div className="gallery-tools radar-tools">
            <input
              className="radar-search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="搜索症状关键词"
              aria-label="搜索症状"
            />
            <div className="gallery-cat-scroll">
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
            </div>
            <span className="gallery-count">{filteredSymptoms.length} 条</span>
          </div>
          <div className="symptom-grid">
            {filteredSymptoms.map((s) => (
              <SymptomCardView key={s.id} symptom={s} byId={byId} />
            ))}
          </div>
        </>
      ) : null}

      {tab === 'map' ? (
        <div className="radar-map">
          <div className="radar-map-head">
            <strong>
              盲区自检进度 {count}/{totalItems}
            </strong>
            <span>{progress}%</span>
          </div>
          <div className="progress" aria-hidden="true">
            <span style={{ width: `${progress}%` }} />
          </div>
          <div className="radar-stage-grid">
            {stages.map((stage) => {
              const stageChecked = stage.items.filter((item) => checked.has(item.id)).length
              return (
                <section key={stage.id} className="stage-card">
                  <div className="stage-card-head">
                    <h3>
                      {stage.no}. {stage.title}
                    </h3>
                    <span className="stage-count">
                      {stageChecked}/{stage.items.length}
                    </span>
                  </div>
                  <p className="stage-when">{stage.when}</p>
                  {stage.items.map((item) => {
                    const isChecked = checked.has(item.id)
                    return (
                      <label
                        key={item.id}
                        className={`check-item${isChecked ? ' checked' : ''}`}
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => toggle(item.id)}
                        />
                        <span>
                          <strong>{item.title}</strong>
                          <div className="check-pitfall">{item.pitfall}</div>
                          <div className="ou-chip-row">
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
                    )
                  })}
                  {stage.auditPrompt ? (
                    <div className="audit-block">
                      <div className="audit-head">
                        <span className="ou-section-label">自查提示词</span>
                        <CopyButton
                          text={stage.auditPrompt}
                          label="复制自查提示词"
                          className="btn"
                        />
                      </div>
                      <pre className="audit-prompt">{stage.auditPrompt}</pre>
                    </div>
                  ) : null}
                </section>
              )
            })}
          </div>
        </div>
      ) : null}

      {tab === 'prompts' ? (
        <div className="symptom-grid">
          {xPrompts.map((xp) => (
            <article key={xp.id} className="x-card">
              <h3>{xp.title}</h3>
              <div className="x-card-meta">
                {xp.category}
                {xp.handle ? ` · ${xp.handle}` : ''}
                {xp.date ? ` · ${xp.date}` : ''}
              </div>
              <p>{xp.takeaway || xp.excerpt}</p>
              <div className="ask-row x-card-foot">
                {xp.url ? (
                  <a className="btn ghost" href={xp.url} target="_blank" rel="noreferrer">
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

function SymptomCardView({
  symptom,
  byId,
}: {
  symptom: VibeSymptom
  byId: Map<string, Entry>
}) {
  const program = useMemo(() => buildSymptomProgram(symptom, byId), [symptom, byId])
  return (
    <div className="symptom-card-host">
      <Renderer
        response={program}
        library={knownUnknownsLibrary}
        isStreaming={false}
        onAction={(e) => {
          void handleDomainAction(e)
        }}
      />
    </div>
  )
}
