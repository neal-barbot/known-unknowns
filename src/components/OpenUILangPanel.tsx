import { useEffect, useMemo, useState } from 'react'
import { Renderer } from '@openuidev/react-lang'
import { openuiLibrary, openuiPromptOptions } from '@openuidev/react-ui'
import type { Entry } from '../types/database'
import {
  buildCompareProgram,
  buildDefaultAskPrompt,
  buildTermCardProgram,
} from '../lib/openui-programs'

type Tab = 'view' | 'source' | 'ask'

export function OpenUILangPanel({ entry }: { entry: Entry }) {
  const defaultProgram = useMemo(() => buildTermCardProgram(entry), [entry])
  const [tab, setTab] = useState<Tab>('view')
  const [source, setSource] = useState(defaultProgram)
  const [ask, setAsk] = useState('')
  const [apiKey, setApiKey] = useState(() => localStorage.getItem('ou_byok') || '')
  const [baseUrl, setBaseUrl] = useState(
    () => localStorage.getItem('ou_base') || 'https://api.openai.com/v1',
  )
  const [model, setModel] = useState(
    () => localStorage.getItem('ou_model') || 'gpt-4o-mini',
  )
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    setSource(buildTermCardProgram(entry))
    setTab('view')
    setError(null)
  }, [entry.id])

  const runAsk = async () => {
    if (!apiKey.trim()) {
      setError('可选：填入 OpenAI 兼容 API Key 后即可生成动态 OpenUI 视图。词典/画廊/症状无需 Key。')
      return
    }
    setBusy(true)
    setError(null)
    localStorage.setItem('ou_byok', apiKey.trim())
    localStorage.setItem('ou_base', baseUrl.trim())
    localStorage.setItem('ou_model', model.trim())
    try {
      const system = buildDefaultAskPrompt(openuiLibrary.prompt(openuiPromptOptions))
      const user = `词条：${entry.en} / ${entry.zh}\n简介：${entry.brief}\n对比：${JSON.stringify(entry.effectCompare)}\n用户问题：${ask || '用 OpenUI Lang 可视化这个术语的大白话 vs 专业术语差异'}`
      const res = await fetch(`${baseUrl.replace(/\/$/, '')}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey.trim()}`,
        },
        body: JSON.stringify({
          model: model.trim(),
          temperature: 0.2,
          messages: [
            { role: 'system', content: system },
            { role: 'user', content: user },
          ],
        }),
      })
      if (!res.ok) throw new Error(`API ${res.status}: ${await res.text()}`)
      const json = await res.json()
      const content = json.choices?.[0]?.message?.content
      if (!content) throw new Error('Empty model response')
      setSource(String(content))
      setTab('view')
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="openui-panel">
      <div className="openui-panel-head">
        <strong style={{ fontSize: 13 }}>OpenUI Lang</strong>
        <div className="openui-panel-tabs" role="tablist">
          {(
            [
              ['view', '渲染'],
              ['source', '源码 / 实时编辑'],
              ['ask', 'BYOK 生成'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              onClick={() => setTab(id)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <div className="openui-panel-body">
        {tab === 'view' ? (
          <Renderer
            response={source}
            library={openuiLibrary}
            isStreaming={false}
            onError={(errs) => {
              if (errs?.length) console.warn('OpenUI Lang', errs)
            }}
          />
        ) : null}
        {tab === 'source' ? (
          <div className="ask-box">
            <textarea
              className="openui-source"
              value={source}
              onChange={(e) => setSource(e.target.value)}
              spellCheck={false}
              aria-label="OpenUI Lang 源码"
            />
            <div className="ask-row">
              <button
                type="button"
                className="btn"
                onClick={() => setSource(buildTermCardProgram(entry))}
              >
                重置词条卡片
              </button>
              <button
                type="button"
                className="btn"
                onClick={() => setSource(buildCompareProgram(entry))}
              >
                仅对比视图
              </button>
              <button type="button" className="btn primary" onClick={() => setTab('view')}>
                应用并渲染
              </button>
            </div>
          </div>
        ) : null}
        {tab === 'ask' ? (
          <div className="ask-box">
            <textarea
              value={ask}
              onChange={(e) => setAsk(e.target.value)}
              placeholder="可选：描述你想生成的 OpenUI 视图…"
            />
            <div className="ask-row">
              <input
                type="password"
                placeholder="API Key（仅保存在本机）"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                autoComplete="off"
              />
              <input
                placeholder="Base URL"
                value={baseUrl}
                onChange={(e) => setBaseUrl(e.target.value)}
              />
              <input
                placeholder="Model"
                value={model}
                onChange={(e) => setModel(e.target.value)}
              />
              <button type="button" className="btn primary" disabled={busy} onClick={runAsk}>
                {busy ? '生成中…' : '生成视图'}
              </button>
            </div>
            {error ? (
              <p style={{ color: 'var(--warn)', margin: 0, fontSize: 13 }}>{error}</p>
            ) : (
              <p style={{ color: 'var(--muted)', margin: 0, fontSize: 12 }}>
                词典、画廊与症状雷达 100% 静态可用；此框仅在你提供自备 Key 时调用模型。
              </p>
            )}
          </div>
        ) : null}
      </div>
    </div>
  )
}
