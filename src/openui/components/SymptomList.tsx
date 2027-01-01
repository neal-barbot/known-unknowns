import { defineComponent } from '@openuidev/react-lang'
import { useState } from 'react'
import { z } from 'zod/v4'
import { copyText } from '../../lib/copy'
import { formatTermLabel, getHostHandlers } from '../host'

const RowSchema = z.object({
  id: z.string().optional(),
  symptom: z.string().nullable().optional(),
  cat: z.string().nullable().optional(),
  why: z.string().nullable().optional(),
  fixPrompt: z.string().nullable().optional(),
  terms: z.array(z.string()).nullable().optional(),
})

/**
 * Renders every matching symptom row from Query(list_symptoms).
 */
export const SymptomList = defineComponent({
  name: 'SymptomList',
  description: 'Render all matching Vibe Coding symptom cards from a Query rows array',
  props: z.object({
    items: z
      .array(RowSchema)
      .nullable()
      .optional()
      .describe('symptoms.rows from list_symptoms'),
  }),
  component: ({ props, bindSource }) => {
    const items = props.items ?? []
    if (!items.length) {
      return (
        <div className="empty-state" {...bindSource?.()}>
          没有匹配的症状
        </div>
      )
    }

    return (
      <div className="ou-symptom-list" {...bindSource?.()}>
        {items.map((row, i) => (
          <SymptomRow
            key={row.id || `${row.symptom}-${i}`}
            symptom={row.symptom || '加载中…'}
            category={row.cat || ''}
            why={row.why || ''}
            fixPrompt={row.fixPrompt || ''}
            terms={row.terms ?? []}
          />
        ))}
      </div>
    )
  },
})

function SymptomRow({
  symptom,
  category,
  why,
  fixPrompt,
  terms,
}: {
  symptom: string
  category: string
  why: string
  fixPrompt: string
  terms: string[]
}) {
  const [copied, setCopied] = useState(false)
  const related = terms.map((id) => ({ id, label: formatTermLabel(id) }))

  const copyFix = async () => {
    if (!fixPrompt) return
    const ok = await copyText(fixPrompt)
    if (!ok) return
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1400)
  }

  return (
    <article className="ou-symptom-card symptom-card">
      <header>
        <h3>{symptom}</h3>
        {category ? <div className="ou-section-label">{category}</div> : null}
      </header>
      <div className="ou-symptom-why">
        <span className="ou-section-label">为什么会这样</span>
        <p>{why || '…'}</p>
      </div>
      <div className="ou-symptom-fix">
        <div className="audit-head">
          <span className="ou-section-label">修复思路</span>
          <button type="button" className="btn primary" onClick={copyFix} disabled={!fixPrompt}>
            {copied ? '已复制' : '复制修复提示词'}
          </button>
        </div>
        <pre className="audit-prompt">{fixPrompt || '…'}</pre>
      </div>
      {related.length > 0 ? (
        <div className="ou-chip-row" style={{ marginTop: 10 }}>
          {related.map((r) => (
            <button
              key={r.id}
              type="button"
              className="chip"
              onClick={() => getHostHandlers().onOpenTerm?.(r.id)}
            >
              {r.label}
            </button>
          ))}
        </div>
      ) : null}
    </article>
  )
}
