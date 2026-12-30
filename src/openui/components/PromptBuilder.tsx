import {
  defineComponent,
  reactive,
  useStateField,
} from '@openuidev/react-lang'
import { useMemo, useState } from 'react'
import { z } from 'zod/v4'
import { galleryPrompt } from '../../lib/demo-engine.js'
import { copyText } from '../../lib/copy'
import { getHostEntry } from '../host'

const FRAMEWORKS = ['HTML/CSS/JS', 'React', 'Vue'] as const

export const PromptBuilder = defineComponent({
  name: 'PromptBuilder',
  description:
    'Framework-switchable (HTML/CSS/JS, React, Vue) copyable AI prompt card bound to reactive $framework',
  props: z.object({
    entryId: z.string().describe('Entry id to build a gallery-style AI prompt for'),
    framework: reactive(z.string().optional()).describe(
      'Bound $framework — one of HTML/CSS/JS, React, Vue',
    ),
    title: z.string().optional(),
  }),
  component: ({ props, bindSource }) => {
    const frameworkField = useStateField(
      'framework',
      props.framework ?? 'HTML/CSS/JS',
    )
    const framework = String(frameworkField.value ?? 'HTML/CSS/JS')
    const entry = getHostEntry(props.entryId)
    const [copied, setCopied] = useState(false)

    const prompt = useMemo(() => {
      if (!entry) return ''
      return galleryPrompt(entry, framework)
    }, [entry, framework])

    const copy = async () => {
      const ok = await copyText(prompt)
      if (!ok) return
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1400)
    }

    return (
      <section className="ou-prompt-builder" {...bindSource?.()}>
        <div className="ou-prompt-builder-head">
          <strong {...bindSource?.('title')}>
            {props.title || (entry ? `${entry.en} AI 提示词` : 'AI 提示词')}
          </strong>
          <div className="ou-chip-row" role="tablist" aria-label="框架切换">
            {FRAMEWORKS.map((fw) => (
              <button
                key={fw}
                type="button"
                className="chip"
                role="tab"
                aria-selected={framework === fw}
                data-active={framework === fw ? 'true' : 'false'}
                onClick={() => frameworkField.setValue(fw)}
              >
                {fw}
              </button>
            ))}
          </div>
          <button
            type="button"
            className="btn primary"
            disabled={!prompt}
            onClick={copy}
            data-testid="prompt-copy"
          >
            {copied ? '已复制' : '复制提示词'}
          </button>
        </div>
        <pre className="ou-prompt-body" data-framework={framework}>
          {prompt || '未找到词条，无法生成提示词。'}
        </pre>
      </section>
    )
  },
})
