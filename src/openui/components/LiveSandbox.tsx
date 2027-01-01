import { defineComponent, reactive, useStateField } from '@openuidev/react-lang'
import { useEffect, useMemo, useState } from 'react'
import { z } from 'zod/v4'
import { useHostNight } from '../../hooks/useHostNight'
import {
  getDemoForEntry,
  sandboxDefaults,
  sandboxDoc,
  sandboxEdits,
} from '../../lib/demo-engine.js'
import { getHostEntry } from '../host'

type Demo = {
  plainCode: string
  proCode: string
  plainLabel?: string
  proLabel?: string
  hint?: string
}

const DEFAULT_FRAME_H = 420
const EXPANDED_FRAME_H = 640

export const LiveSandbox = defineComponent({
  name: 'LiveSandbox',
  description:
    'Editable left/right live iframe sandbox powered by demo-engine (34 flagship + generated demos). Supports rerun via runKey and reset.',
  props: z.object({
    entryId: z.string().describe('Dictionary entry id used to resolve the demo'),
    plainLabel: z.string().optional(),
    proLabel: z.string().optional(),
    hint: z.string().optional(),
    editable: z.boolean().optional().describe('Show code editors by default'),
    runKey: reactive(z.number().optional()).describe(
      'Bump to remount iframes (bind $runKey and @Set)',
    ),
  }),
  component: ({ props, bindSource }) => {
    const entry = getHostEntry(props.entryId)
    const night = useHostNight()
    const runField = useStateField('runKey', props.runKey ?? 0)
    const runKey = Number(runField.value ?? 0)

    const demo = useMemo(() => {
      if (!entry) return null
      return getDemoForEntry(entry) as Demo | null
    }, [entry])

    const [plain, setPlain] = useState('')
    const [pro, setPro] = useState('')
    const [showCode, setShowCode] = useState(Boolean(props.editable))
    const [tall, setTall] = useState(false)

    useEffect(() => {
      if (!entry || !demo) return
      const stored = sandboxEdits.get(entry.id) as
        | { plain: string; pro: string }
        | undefined
      const defaults = sandboxDefaults(entry, demo) as {
        plain: string
        pro: string
      }
      setPlain(stored?.plain ?? defaults.plain)
      setPro(stored?.pro ?? defaults.pro)
    }, [entry, demo])

    if (!entry || !demo) {
      return (
        <div className="ou-sandbox-empty" {...bindSource?.()}>
          未找到词条演示：{props.entryId}
        </div>
      )
    }

    const persist = (side: 'plain' | 'pro', value: string) => {
      const next = {
        plain: side === 'plain' ? value : plain,
        pro: side === 'pro' ? value : pro,
      }
      sandboxEdits.set(entry.id, next)
      if (side === 'plain') setPlain(value)
      else setPro(value)
    }

    const reset = () => {
      sandboxEdits.delete(entry.id)
      const defaults = sandboxDefaults(entry, demo) as {
        plain: string
        pro: string
      }
      setPlain(defaults.plain)
      setPro(defaults.pro)
      runField.setValue(runKey + 1)
    }

    const rerun = () => runField.setValue(runKey + 1)
    const frameH = tall ? EXPANDED_FRAME_H : DEFAULT_FRAME_H

    return (
      <section className="live-sandbox ou-live-sandbox" {...bindSource?.()}>
        <div className="reader-toolbar">
          <button type="button" className="btn" onClick={() => setShowCode((v) => !v)}>
            {showCode ? '收起代码' : '编辑代码'}
          </button>
          <button
            type="button"
            className="btn"
            onClick={rerun}
            data-testid="sandbox-rerun"
          >
            重新运行
          </button>
          <button type="button" className="btn" onClick={reset}>
            重置
          </button>
          <button type="button" className="btn" onClick={() => setTall((v) => !v)}>
            {tall ? '收起高度' : '加高预览'}
          </button>
          {(props.hint || demo.hint) && (
            <span className="sandbox-hint">{props.hint || demo.hint}</span>
          )}
        </div>
        <div className="sandbox-grid">
          <SandboxSide
            key={`plain-${runKey}-${night ? 'n' : 'd'}`}
            label={props.plainLabel || demo.plainLabel || '大白话 / 仅场景'}
            code={plain}
            night={night}
            showCode={showCode}
            runKey={runKey}
            height={frameH}
            onChange={(v) => persist('plain', v)}
          />
          <SandboxSide
            key={`pro-${runKey}-${night ? 'n' : 'd'}`}
            label={props.proLabel || demo.proLabel || '专业术语'}
            code={pro}
            night={night}
            showCode={showCode}
            runKey={runKey}
            height={frameH}
            onChange={(v) => persist('pro', v)}
          />
        </div>
      </section>
    )
  },
})

function SandboxSide({
  label,
  code,
  night,
  showCode,
  runKey,
  height,
  onChange,
}: {
  label: string
  code: string
  night: boolean
  showCode: boolean
  runKey: number
  height: number
  onChange: (value: string) => void
}) {
  const [srcdoc, setSrcdoc] = useState(() => sandboxDoc(code, night))

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSrcdoc(sandboxDoc(code, night))
    }, runKey === 0 ? 180 : 0)
    return () => window.clearTimeout(timer)
  }, [code, night, runKey])

  return (
    <div className="sandbox-col">
      <div className="sandbox-badge">{label}</div>
      <iframe
        key={`${runKey}-${night ? 'n' : 'd'}`}
        title={label}
        sandbox="allow-scripts"
        srcDoc={srcdoc}
        data-run-key={runKey}
        style={{ height }}
      />
      {showCode ? (
        <textarea
          className="sandbox-code"
          spellCheck={false}
          aria-label={`${label} 代码`}
          value={code}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== 'Tab') return
            e.preventDefault()
            const el = e.currentTarget
            const start = el.selectionStart
            const end = el.selectionEnd
            const next = code.slice(0, start) + '  ' + code.slice(end)
            onChange(next)
            requestAnimationFrame(() => {
              el.selectionStart = el.selectionEnd = start + 2
            })
          }}
        />
      ) : null}
    </div>
  )
}
