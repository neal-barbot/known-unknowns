import {
  defineComponent,
  useTriggerAction,
} from '@openuidev/react-lang'
import { useState } from 'react'
import { z } from 'zod/v4'
import { copyText } from '../../lib/copy'
import { formatTermLabel, getHostHandlers } from '../host'

const ItemSchema = z.object({
  id: z.string(),
  title: z.string(),
  pitfall: z.string(),
  terms: z.array(z.string()).optional(),
  checked: z.boolean().optional(),
})

const StageSchema = z.object({
  id: z.string().optional(),
  no: z.number().optional(),
  title: z.string().optional(),
  when: z.string().optional(),
  auditPrompt: z.string().optional(),
  items: z.array(ItemSchema).optional(),
})

export const RadarBoard = defineComponent({
  name: 'RadarBoard',
  description:
    'Render all blind-spot radar stages from get_stage_radar with per-stage checked/total counts',
  props: z.object({
    stages: z.array(StageSchema).nullable().optional(),
    checkedCount: z.number().optional(),
    totalCount: z.number().optional(),
    progress: z.number().optional(),
  }),
  component: ({ props, bindSource }) => {
    const stages = props.stages ?? []
    const checkedCount = props.checkedCount ?? 0
    const totalCount = props.totalCount ?? 0
    const progress = props.progress ?? 0

    return (
      <div className="ou-radar-board" {...bindSource?.()}>
        <div className="ou-radar-board-progress">
          <strong>
            盲区自检进度 {checkedCount}/{totalCount}
          </strong>
          <span>{progress}%</span>
        </div>
        <div className="progress" aria-hidden="true">
          <span style={{ width: `${progress}%` }} />
        </div>
        <div className="ou-radar-board-grid">
          {stages.map((stage, i) => {
            const items = stage.items ?? []
            const stageChecked = items.filter((it) => it.checked).length
            const title =
              stage.no != null && stage.title
                ? `${stage.no}. ${stage.title}`
                : stage.title || `阶段 ${i + 1}`
            return (
              <StageBlock
                key={stage.id || i}
                title={title}
                when={stage.when || ''}
                items={items}
                auditPrompt={stage.auditPrompt || ''}
                progressLabel={`${stageChecked}/${items.length}`}
              />
            )
          })}
        </div>
      </div>
    )
  },
})

function StageBlock({
  title,
  when,
  items,
  auditPrompt,
  progressLabel,
}: {
  title: string
  when: string
  items: z.infer<typeof ItemSchema>[]
  auditPrompt: string
  progressLabel: string
}) {
  const triggerAction = useTriggerAction()
  const [copied, setCopied] = useState(false)

  const toggle = (itemId: string, itemTitle: string) => {
    void triggerAction(itemTitle, undefined, {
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
    if (!auditPrompt) return
    const ok = await copyText(auditPrompt)
    if (!ok) return
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1400)
  }

  return (
    <section className="ou-radar-checklist stage-card">
      <div className="ou-radar-checklist-head">
        <div>
          <h3>{title}</h3>
          <p className="ou-term-card-cat">{when}</p>
        </div>
        <div className="ou-radar-progress">{progressLabel}</div>
      </div>
      <div className="ou-radar-items">
        {items.map((item) => (
          <label
            key={item.id}
            className={`check-item${item.checked ? ' checked' : ''}`}
          >
            <input
              type="checkbox"
              checked={Boolean(item.checked)}
              onChange={() => toggle(item.id, item.title)}
            />
            <span>
              <strong>{item.title}</strong>
              <div className="check-pitfall">{item.pitfall}</div>
              {(item.terms?.length ?? 0) > 0 ? (
                <div className="ou-chip-row" style={{ marginTop: 8 }}>
                  {item.terms!.map((id) => (
                    <button
                      key={id}
                      type="button"
                      className="chip"
                      onClick={(e) => {
                        e.preventDefault()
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
      {auditPrompt ? (
        <div className="audit-block">
          <div className="audit-head">
            <span className="ou-section-label">自查提示词</span>
            <button type="button" className="btn" onClick={copyAudit}>
              {copied ? '已复制' : '复制自查提示词'}
            </button>
          </div>
          <pre className="audit-prompt">{auditPrompt}</pre>
        </div>
      ) : null}
    </section>
  )
}
