import {
  action,
  defineComponent,
  useTriggerAction,
} from '@openuidev/react-lang'
import { useState } from 'react'
import { z } from 'zod/v4'
import { copyText } from '../../lib/copy'
import { getHostHandlers } from '../host'

export const SymptomCard = defineComponent({
  name: 'SymptomCard',
  description:
    'Vibe Coding symptom diagnosis card with why, fix prompt + copy action, and related term links',
  props: z.object({
    symptom: z.string().nullable().optional().describe('Symptom headline'),
    category: z.string().nullable().optional().describe('Symptom category'),
    why: z.string().nullable().optional().describe('Why this happens'),
    fixPrompt: z.string().nullable().optional().describe('Repair prompt to copy into an AI coding tool'),
    related: z
      .array(
        z.object({
          id: z.string(),
          label: z.string(),
        }),
      )
      .nullable()
      .optional(),
    onCopyFix: action().optional().describe('Optional action after copying fix prompt'),
    onRelated: action().optional(),
  }),
  component: ({ props, bindSource }) => {
    const triggerAction = useTriggerAction()
    const [copied, setCopied] = useState(false)

    const symptom = props.symptom || '加载中…'
    const category = props.category || ''
    const why = props.why || ''
    const fixPrompt = props.fixPrompt || ''
    const related = props.related ?? []

    const copyFix = async () => {
      if (!fixPrompt) return
      const ok = await copyText(fixPrompt)
      if (!ok) return
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1400)
      if (props.onCopyFix) {
        void triggerAction('复制修复提示词', undefined, props.onCopyFix)
      }
    }

    return (
      <article className="ou-symptom-card symptom-card" {...bindSource?.()}>
        <header>
          <h3 {...bindSource?.('symptom')}>{symptom}</h3>
          {category ? (
            <div className="ou-section-label" {...bindSource?.('category')}>
              {category}
            </div>
          ) : null}
        </header>
        <div className="ou-symptom-why">
          <span className="ou-section-label">为什么会这样</span>
          <p {...bindSource?.('why')}>{why || '等待 list_symptoms 结果…'}</p>
        </div>
        <div className="ou-symptom-fix">
          <div className="audit-head">
            <span className="ou-section-label">修复思路</span>
            <button type="button" className="btn primary" onClick={copyFix} disabled={!fixPrompt}>
              {copied ? '已复制' : '复制修复提示词'}
            </button>
          </div>
          <pre className="audit-prompt" {...bindSource?.('fixPrompt')}>
            {fixPrompt || '…'}
          </pre>
        </div>
        {related.length > 0 ? (
          <div className="ou-chip-row" style={{ marginTop: 10 }}>
            {related.map((r) => (
              <button
                key={r.id}
                type="button"
                className="chip"
                onClick={() => {
                  if (props.onRelated) {
                    void triggerAction(r.label, undefined, props.onRelated)
                    return
                  }
                  getHostHandlers().onOpenTerm?.(r.id)
                }}
              >
                {r.label}
              </button>
            ))}
          </div>
        ) : null}
      </article>
    )
  },
})
