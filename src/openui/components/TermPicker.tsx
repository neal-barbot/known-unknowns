import {
  defineComponent,
  reactive,
  useStateField,
} from '@openuidev/react-lang'
import { useMemo } from 'react'
import { z } from 'zod/v4'
import { getHostData, getHostEntry } from '../host'

const POPULAR = [
  { id: 'debounce', label: 'Debounce' },
  { id: 'throttle', label: 'Throttle' },
  { id: 'flipanimation', label: 'FLIP' },
  { id: 'springphysics', label: 'Spring Physics' },
  { id: 'optimisticui', label: 'Optimistic UI' },
  { id: 'retrievalaugmentedgeneration', label: 'RAG' },
  { id: 'agentloop', label: 'Agent Loop' },
] as const

const RowSchema = z.object({
  id: z.string(),
  en: z.string().optional(),
  zh: z.string().optional(),
  cat: z.string().optional(),
  brief: z.string().optional(),
})

export const TermPicker = defineComponent({
  name: 'TermPicker',
  description:
    'Live term search box with popular flagship chips and clickable match results that update $termId via @Set',
  props: z.object({
    termId: reactive(z.string().optional()).describe('Bound $termId'),
    query: reactive(z.string().optional()).describe('Bound $q search text'),
    results: z
      .array(RowSchema)
      .nullable()
      .optional()
      .describe('Rows from Query(search_terms)'),
  }),
  component: ({ props, bindSource }) => {
    const termField = useStateField('termId', props.termId ?? 'throttle')
    const queryField = useStateField('query', props.query ?? '')
    const termId = String(termField.value ?? '')
    const q = String(queryField.value ?? '')
    const current = getHostEntry(termId)
    const data = getHostData()

    const popular = useMemo(() => {
      return POPULAR.map((p) => {
        const hit = data?.entries.find((e) => e.id === p.id || e.en === p.label)
        return { id: hit?.id ?? p.id, label: hit?.en ?? p.label }
      })
    }, [data])

    const results = (props.results ?? []).slice(0, 12)

    return (
      <section className="ou-term-picker" {...bindSource?.()}>
        <div className="ou-term-picker-search">
          <input
            type="search"
            value={q}
            placeholder="搜索术语…"
            aria-label="搜索术语"
            onChange={(e) => queryField.setValue(e.target.value)}
          />
          {current ? (
            <span className="ou-term-picker-current">
              当前：{current.en}
              {current.zh && current.zh !== current.en ? ` · ${current.zh}` : ''}
            </span>
          ) : null}
        </div>
        <div className="ou-term-picker-block">
          <span className="ou-section-label">热门术语</span>
          <div className="ou-chip-row">
            {popular.map((p) => (
              <button
                key={p.id}
                type="button"
                className="chip"
                aria-pressed={termId === p.id}
                data-active={termId === p.id ? 'true' : 'false'}
                onClick={() => termField.setValue(p.id)}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>
        {results.length > 0 ? (
          <div className="ou-term-picker-block">
            <span className="ou-section-label">搜索结果</span>
            <div className="ou-chip-row">
              {results.map((row) => (
                <button
                  key={row.id}
                  type="button"
                  className="chip"
                  aria-pressed={termId === row.id}
                  data-active={termId === row.id ? 'true' : 'false'}
                  onClick={() => termField.setValue(row.id)}
                >
                  {row.en || row.id}
                  {row.zh && row.zh !== row.en ? ` · ${row.zh}` : ''}
                </button>
              ))}
            </div>
          </div>
        ) : null}
      </section>
    )
  },
})
