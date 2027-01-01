import { useEffect, useMemo, useState } from 'react'
import {
  getDemoForEntry,
  sandboxDoc,
  sandboxDefaults,
  sandboxEdits,
} from '../lib/demo-engine.js'
import type { Entry } from '../types/database'

type Demo = {
  plainCode: string
  proCode: string
  plainLabel?: string
  proLabel?: string
  hint?: string
}

export function SandboxPair({
  entry,
  night,
  editable = false,
  mobileSide,
}: {
  entry: Entry
  night: boolean
  editable?: boolean
  /** On mobile, show only one side at a time. */
  mobileSide?: 'plain' | 'pro' | 'both'
}) {
  const demo = useMemo(() => getDemoForEntry(entry) as Demo | null, [entry])
  const [plain, setPlain] = useState('')
  const [pro, setPro] = useState('')
  // Lightbox defaults to collapsed code editors unless explicitly editable.
  const [showCode, setShowCode] = useState(Boolean(editable))
  const [runKey, setRunKey] = useState(0)

  useEffect(() => {
    if (!demo) return
    const stored = sandboxEdits.get(entry.id) as
      | { plain: string; pro: string }
      | undefined
    const defaults = sandboxDefaults(entry, demo) as {
      plain: string
      pro: string
    }
    setPlain(stored?.plain ?? defaults.plain)
    setPro(stored?.pro ?? defaults.pro)
    setShowCode(Boolean(editable))
    setRunKey((k) => k + 1)
  }, [entry, demo, editable])

  if (!demo) return null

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
    setRunKey((k) => k + 1)
  }

  const rerun = () => setRunKey((k) => k + 1)
  const side = mobileSide ?? 'both'
  const showPlain = side === 'both' || side === 'plain'
  const showPro = side === 'both' || side === 'pro'

  return (
    <section className="live-sandbox">
      <div className="reader-toolbar">
        <button type="button" className="btn" onClick={() => setShowCode((v) => !v)}>
          {showCode ? '收起代码' : '编辑代码'}
        </button>
        <button type="button" className="btn" onClick={rerun} data-testid="sandbox-rerun">
          重新运行
        </button>
        <button type="button" className="btn" onClick={reset}>
          重置
        </button>
        {demo.hint ? <span className="sandbox-hint">{demo.hint}</span> : null}
      </div>
      <div className={`sandbox-grid${side !== 'both' ? ' sandbox-grid-single' : ''}`}>
        {showPlain ? (
          <SandboxSide
            key={`plain-${runKey}`}
            label={demo.plainLabel || '大白话 / 仅场景'}
            code={plain}
            night={night}
            showCode={showCode}
            runKey={runKey}
            onChange={(v) => persist('plain', v)}
          />
        ) : null}
        {showPro ? (
          <SandboxSide
            key={`pro-${runKey}`}
            label={demo.proLabel || '专业术语'}
            code={pro}
            night={night}
            showCode={showCode}
            runKey={runKey}
            onChange={(v) => persist('pro', v)}
          />
        ) : null}
      </div>
    </section>
  )
}

function SandboxSide({
  label,
  code,
  night,
  showCode,
  runKey,
  onChange,
}: {
  label: string
  code: string
  night: boolean
  showCode: boolean
  runKey: number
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
