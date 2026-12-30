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
}: {
  entry: Entry
  night: boolean
  editable?: boolean
}) {
  const demo = useMemo(() => getDemoForEntry(entry) as Demo | null, [entry])
  const [plain, setPlain] = useState('')
  const [pro, setPro] = useState('')
  const [showCode, setShowCode] = useState(editable)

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
  }, [entry, demo])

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
  }

  return (
    <section className="live-sandbox">
      <div className="reader-toolbar">
        <button type="button" className="btn" onClick={() => setShowCode((v) => !v)}>
          {showCode ? '收起代码' : '编辑代码'}
        </button>
        <button
          type="button"
          className="btn"
          onClick={() => {
            setPlain((p) => p)
            setPro((p) => p)
          }}
        >
          重新运行
        </button>
        <button type="button" className="btn" onClick={reset}>
          重置
        </button>
        {demo.hint ? (
          <span style={{ color: 'var(--muted)', fontSize: 12 }}>{demo.hint}</span>
        ) : null}
      </div>
      <div className="sandbox-grid">
        <SandboxSide
          label={demo.plainLabel || '大白话 / 仅场景'}
          code={plain}
          night={night}
          showCode={showCode}
          onChange={(v) => persist('plain', v)}
        />
        <SandboxSide
          label={demo.proLabel || '专业术语'}
          code={pro}
          night={night}
          showCode={showCode}
          onChange={(v) => persist('pro', v)}
        />
      </div>
    </section>
  )
}

function SandboxSide({
  label,
  code,
  night,
  showCode,
  onChange,
}: {
  label: string
  code: string
  night: boolean
  showCode: boolean
  onChange: (value: string) => void
}) {
  const [srcdoc, setSrcdoc] = useState('')

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSrcdoc(sandboxDoc(code, night))
    }, 180)
    return () => window.clearTimeout(timer)
  }, [code, night])

  return (
    <div className="sandbox-col">
      <div className="sandbox-badge">{label}</div>
      <iframe title={label} sandbox="allow-scripts" srcDoc={srcdoc} />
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
