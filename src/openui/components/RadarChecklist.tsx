import {
  action,
  defineComponent,
  useTriggerAction,
} from '@openuidev/react-lang'
import { useState } from 'react'
import { z } from 'zod/v4'
import { copyText } from '../../lib/copy'
import { formatTermLabel, getHostHandlers } from '../host'

const RadarItemSchema = z.object({
  id: z.string(),
  title: z.string(),
  pitfall: z.string(),
  terms: z.array(z.string()).optional(),
  checked: z.boolean().optional(),
})

export const RadarChecklist = defineComponent({
  name: 'RadarChecklist',
  description:
    'Stage blind-spot checklist with audit prompt copy and toggle actions bound to Mutation/@Run',
  props: z.object({
    stageTitle: z.string().nullable().optional().describe('Stage title'),
    stageWhen: z.string().nullable().optional().describe('When this stage applies'),
    items: z
      .array(RadarItemSchema)
      .nullable()
      .optional()
      .describe('Blind-spot items with checked flags'),
    auditPrompt: z.string().optional().describe('Stage audit prompt'),
    progressLabel: z.string().optional().describe('e.g. "12/30 · 40%"'),
    onToggle: action()
      .optional()
      .describe(
        'Action for each toggle — typically Action([@Set($itemId, id), @Run(toggleMut), @Run(radarQ)])',
      ),
    onReset: action().optional().describe('Reset all checks via Mutation'),
    onOpenTerm: action().optional(),
  }),
  component: ({ props, bindSource }) => {
    const triggerAction = useTriggerAction()
    const [copied, setCopied] = useState(false)
    const items = props.items ?? []
    const checkedCount = items.filter((i) => i.checked).length

    const toggle = (itemId: string, title: string) => {
      if (props.onToggle) {
        void triggerAction(title, undefined, props.onToggle, (stored) => ({
          ...stored,
          itemId,
        }))
        return
      }
      void triggerAction(title, undefined, {
        steps: [
          {
            type: 'custom_action',
            name: 'ToggleRadarItem',
            params: { itemId },
          },
        ],
      })
    }

    const copyAudit = async () => {
      if (!props.auditPrompt) return
      const ok = await copyText(props.auditPrompt)
      if (!ok) return
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1400)
    }

    return (
      <section className="ou-radar-checklist stage-card" {...bindSource?.()}>
        <div className="ou-radar-checklist-head">
          <div>
            <h3 {...bindSource?.('stageTitle')}>{props.stageTitle || '加载中…'}</h3>
            <p className="ou-term-card-cat" {...bindSource?.('stageWhen')}>
              {props.stageWhen || ''}
            </p>
          </div>
          <div className="ou-radar-progress">
            {props.progressLabel || `${checkedCount}/${items.length}`}
            {props.onReset ? (
              <button
                type="button"
                className="btn"
                onClick={() => void triggerAction('重置清单', undefined, props.onReset)}
              >
                重置
              </button>
            ) : null}
          </div>
        </div>
        <div className="ou-radar-items">
          {items.map((item) => (
            <label key={item.id} className="check-item">
              <input
                type="checkbox"
                checked={Boolean(item.checked)}
                onChange={() => toggle(item.id, item.title)}
              />
              <span>
                <strong>{item.title}</strong>
                <div style={{ color: 'var(--muted)', fontSize: 13, marginTop: 4 }}>
                  {item.pitfall}
                </div>
                {(item.terms?.length ?? 0) > 0 ? (
                  <div className="ou-chip-row" style={{ marginTop: 8 }}>
                    {item.terms!.map((id) => (
                      <button
                        key={id}
                        type="button"
                        className="chip"
                        onClick={(e) => {
                          e.preventDefault()
                          if (props.onOpenTerm) {
                            void triggerAction(id, undefined, props.onOpenTerm, (s) => ({
                              ...s,
                              termId: id,
                            }))
                            return
                          }
                          getHostHandlers().onOpenTerm?.(id)
                        }}
                      >
                        {formatTermLabel(id)}
                      </button>
                    ))}
                  </div>
                ) : null}
              </span>
            </label>
          ))}
        </div>
        {props.auditPrompt ? (
          <div className="audit-block">
            <div className="audit-head">
              <strong>自查提示词</strong>
              <button type="button" className="btn" onClick={copyAudit}>
                {copied ? '已复制' : '复制自查提示词'}
              </button>
            </div>
            <pre className="audit-prompt" {...bindSource?.('auditPrompt')}>
              {props.auditPrompt}
            </pre>
          </div>
        ) : null}
      </section>
    )
  },
})
