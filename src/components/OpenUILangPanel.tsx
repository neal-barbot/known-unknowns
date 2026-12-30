import { useEffect, useMemo, useState } from 'react'
import { Renderer, type ActionEvent, type OpenUIError } from '@openuidev/react-lang'
import type { Database, Entry } from '../types/database'
import { handleDomainAction } from '../openui/handle-action'
import { knownUnknownsLibrary } from '../openui/library'
import {
  loadByokConfig,
  saveByokConfig,
} from '../openui/persistence'
import { buildWorkbenchSystemPrompt } from '../openui/prompt'
import { createToolProvider } from '../openui/tool-provider'
import {
  buildCompareProgram,
  buildTermCardProgram,
} from '../lib/openui-programs'

type Tab = 'view' | 'source' | 'ask' | 'prompt'

export function OpenUILangPanel({
  entry,
  data,
  byId,
}: {
  entry: Entry
  data: Database
  byId: Map<string, Entry>
}) {
  const defaultProgram = useMemo(() => buildTermCardProgram(entry), [entry])
  const [tab, setTab] = useState<Tab>('view')
  const [source, setSource] = useState(defaultProgram)
  const [ask, setAsk] = useState('')
  const [byok, setByok] = useState(loadByokConfig)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [runtimeErrors, setRuntimeErrors] = useState<OpenUIError[]>([])
  const [epoch, setEpoch] = useState(0)
  const tools = useMemo(() => createToolProvider(data, byId), [data, byId])
  const systemPrompt = useMemo(() => buildWorkbenchSystemPrompt(), [])

  useEffect(() => {
    setSource(buildTermCardProgram(entry))
    setTab('view')
    setError(null)
    setRuntimeErrors([])
    setEpoch((n) => n + 1)
  }, [entry.id])

  const onAction = async (event: ActionEvent) => {
    const result = await handleDomainAction(event, tools)
    if (result.kind === 'to_assistant') {
      setAsk(result.message)
      setTab('ask')
      setError(
        '@ToAssistant 已捕获用户意图与上下文。提供 BYOK Key 后可生成新视图；词典本身仍离线可用。',
      )
    }
    if (result.kind === 'radar_changed') setEpoch((n) => n + 1)
  }

  const runAsk = async () => {
    if (!byok.apiKey.trim()) {
      setError(
        '可选：填入 OpenAI 兼容 API Key 后即可生成动态 OpenUI 视图。词典/画廊/症状无需 Key。',
      )
      return
    }
    setBusy(true)
    setError(null)
    saveByokConfig({
      apiKey: byok.apiKey.trim(),
      baseUrl: byok.baseUrl.trim(),
      model: byok.model.trim(),
    })
    try {
      const user = `词条：${entry.en} / ${entry.zh}\n简介：${entry.brief}\n对比：${JSON.stringify(entry.effectCompare)}\n用户问题：${ask || '用领域组件可视化这个术语的大白话 vs 专业术语差异，并附 LiveSandbox'}`
      const res = await fetch(`${byok.baseUrl.replace(/\/$/, '')}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${byok.apiKey.trim()}`,
        },
        body: JSON.stringify({
          model: byok.model.trim(),
          temperature: 0.2,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: user },
          ],
        }),
      })
      if (!res.ok) throw new Error(`API ${res.status}: ${await res.text()}`)
      const json = await res.json()
      const content = json.choices?.[0]?.message?.content
      if (!content) throw new Error('Empty model response')
      setSource(String(content))
      setEpoch((n) => n + 1)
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
              ['prompt', 'System Prompt'],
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
          <>
            {runtimeErrors.length > 0 ? (
              <div className="workbench-runtime-errors" role="alert">
                {runtimeErrors.map((e, i) => (
                  <div key={i}>
                    [{e.source}/{e.code}] {e.message}
                  </div>
                ))}
              </div>
            ) : null}
            <Renderer
              key={epoch}
              response={source}
              library={knownUnknownsLibrary}
              isStreaming={false}
              toolProvider={tools}
              onAction={(e) => void onAction(e)}
              onError={(errs) =>
                setRuntimeErrors((errs || []).filter((e) => e.severity !== 'warning'))
              }
            />
          </>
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
              <button
                type="button"
                className="btn primary"
                onClick={() => {
                  setEpoch((n) => n + 1)
                  setTab('view')
                }}
              >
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
                value={byok.apiKey}
                onChange={(e) => setByok((s) => ({ ...s, apiKey: e.target.value }))}
                autoComplete="off"
              />
              <input
                placeholder="Base URL"
                value={byok.baseUrl}
                onChange={(e) => setByok((s) => ({ ...s, baseUrl: e.target.value }))}
              />
              <input
                placeholder="Model"
                value={byok.model}
                onChange={(e) => setByok((s) => ({ ...s, model: e.target.value }))}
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
        {tab === 'prompt' ? (
          <div className="ask-box">
            <textarea
              className="openui-source"
              readOnly
              value={systemPrompt}
              spellCheck={false}
              aria-label="Official system prompt"
            />
          </div>
        ) : null}
      </div>
    </div>
  )
}
