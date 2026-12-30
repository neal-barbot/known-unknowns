import {
  action,
  defineComponent,
  useTriggerAction,
} from '@openuidev/react-lang'
import { z } from 'zod/v4'
import { formatTermLabel, getHostHandlers } from '../host'

export const TermCompareCard = defineComponent({
  name: 'TermCompareCard',
  description:
    'Term brief with horizontal 大白话 vs 专业术语 comparison, example, contrast, related term buttons, and source/license attribution (incl. MDN CC BY-SA 2.5)',
  props: z.object({
    title: z.string().nullable().optional().describe('Display title, e.g. "Throttle · 节流"'),
    category: z.string().nullable().optional().describe('Category label'),
    brief: z.string().nullable().optional().describe('One-line brief'),
    plainAsk: z.string().nullable().optional().describe('Plain-language ask'),
    plainResult: z.string().nullable().optional().describe('Typical plain result'),
    proAsk: z.string().nullable().optional().describe('Professional ask'),
    proResult: z.string().nullable().optional().describe('Expected pro result'),
    detail: z.string().nullable().optional().describe('Markdown detail'),
    example: z.string().nullable().optional(),
    contrast: z.string().nullable().optional(),
    related: z
      .array(
        z.object({
          id: z.string(),
          label: z.string(),
        }),
      )
      .nullable()
      .optional()
      .describe('Related term chips'),
    sources: z
      .array(
        z.object({
          id: z.string(),
          name: z.string(),
          license: z.string(),
          url: z.string().optional(),
        }),
      )
      .nullable()
      .optional(),
    onRelated: action().optional().describe('Fired when a related term is clicked; prefer OpenTerm'),
  }),
  component: ({ props, bindSource }) => {
    const triggerAction = useTriggerAction()
    const sources = props.sources ?? []
    const related = props.related ?? []
    const hasMdn = sources.some((s) => s.id === 'md')
    const title = props.title || '加载中…'
    const category = props.category || ''
    const brief = props.brief || ''
    const plainAsk = props.plainAsk || ''
    const plainResult = props.plainResult || ''
    const proAsk = props.proAsk || ''
    const proResult = props.proResult || ''

    return (
      <article className="ou-term-card" {...bindSource?.()}>
        <header className="ou-term-card-head">
          <div>
            <h3 {...bindSource?.('title')}>{title}</h3>
            <div className="ou-term-card-cat" {...bindSource?.('category')}>
              {category}
            </div>
          </div>
        </header>
        <p className="ou-term-card-brief" {...bindSource?.('brief')}>
          {brief || '等待 get_term 结果…'}
        </p>
        <div className="ou-compare-grid">
          <div className="ou-compare-pane sunk">
            <strong>大白话提问</strong>
            <p {...bindSource?.('plainAsk')}>{plainAsk}</p>
            <div className="ou-compare-result warn">
              <span>常见结果</span>
              <p {...bindSource?.('plainResult')}>{plainResult}</p>
            </div>
          </div>
          <div className="ou-compare-pane">
            <strong>专业术语提问</strong>
            <p {...bindSource?.('proAsk')}>{proAsk}</p>
            <div className="ou-compare-result ok">
              <span>预期结果</span>
              <p {...bindSource?.('proResult')}>{proResult}</p>
            </div>
          </div>
        </div>
        {props.example ? (
          <div className="ou-term-meta">
            <strong>示例</strong>
            <p {...bindSource?.('example')}>{props.example}</p>
          </div>
        ) : null}
        {props.contrast ? (
          <div className="ou-term-meta">
            <strong>辨析</strong>
            <p {...bindSource?.('contrast')}>{props.contrast}</p>
          </div>
        ) : null}
        {props.detail ? (
          <div className="ou-term-detail" {...bindSource?.('detail')}>
            {props.detail}
          </div>
        ) : null}
        {related.length > 0 ? (
          <div className="ou-related-row">
            <strong>相关术语</strong>
            <div className="ou-chip-row">
              {related.map((r) => {
                const label =
                  r.label && r.label !== r.id ? r.label : formatTermLabel(r.id)
                return (
                  <button
                    key={r.id}
                    type="button"
                    className="chip"
                    onClick={() => {
                      if (props.onRelated) {
                        void triggerAction(label, undefined, props.onRelated)
                        return
                      }
                      getHostHandlers().onOpenTerm?.(r.id)
                    }}
                  >
                    {label}
                  </button>
                )
              })}
            </div>
          </div>
        ) : null}
        {sources.length > 0 ? (
          <footer className="entry-sources ou-term-sources">
            <div className="entry-sources-head">
              <strong>资料来源与许可</strong>
              <button
                type="button"
                className="btn ghost"
                onClick={() => getHostHandlers().onOpenCredits?.()}
              >
                查看全部来源
              </button>
            </div>
            <ul className="entry-sources-list">
              {sources.map((s) => (
                <li key={s.id}>
                  {s.url ? (
                    <a href={s.url} target="_blank" rel="noreferrer">
                      {s.name}
                    </a>
                  ) : (
                    <span>{s.name}</span>
                  )}
                  <span className="license-pill">{s.license}</span>
                </li>
              ))}
            </ul>
            {hasMdn ? (
              <p className="entry-sources-note">
                本篇含 MDN 改编内容，依{' '}
                <a
                  href="https://creativecommons.org/licenses/by-sa/2.5/"
                  target="_blank"
                  rel="noreferrer"
                >
                  CC BY-SA 2.5
                </a>{' '}
                相同方式共享；转载或改编需保留署名、来源、许可与变更说明。
              </p>
            ) : null}
          </footer>
        ) : null}
      </article>
    )
  },
})
