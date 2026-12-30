import {
  mergeStatements,
  Renderer,
  type ActionEvent,
  type OpenUIError,
} from '@openuidev/react-lang'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { Database, Entry } from '../../types/database'
import { handleDomainAction } from '../../openui/handle-action'
import { setOpenUIHost } from '../../openui/host'
import { knownUnknownsLibrary } from '../../openui/library'
import {
  loadByokConfig,
  loadWorkbenchPresetId,
  loadWorkbenchProgram,
  loadWorkbenchState,
  saveByokConfig,
  saveWorkbenchPresetId,
  saveWorkbenchProgram,
  saveWorkbenchState,
} from '../../openui/persistence'
import { WORKBENCH_PRESETS, getPreset } from '../../openui/presets'
import {
  buildWorkbenchLibraryPrompt,
  buildWorkbenchSystemPrompt,
} from '../../openui/prompt'
import { createToolProvider } from '../../openui/tool-provider'

type InspectorTab = 'ui' | 'prompt' | 'lang'
type GenStatus = 'idle' | 'streaming' | 'error'

function extractOpenUILang(content: string): string {
  const fenced = content.match(/```(?:openui-lang|openui)?\s*([\s\S]*?)```/i)
  if (fenced?.[1]) return fenced[1].trim()
  if (content.includes('root =')) return content.trim()
  return content.trim()
}

export function WorkbenchMode({
  data,
  byId,
  night,
  onOpenEntry,
  onOpenCredits,
}: {
  data: Database
  byId: Map<string, Entry>
  night: boolean
  onOpenEntry: (id: string) => void
  onOpenCredits: () => void
}) {
  const defaultPreset = WORKBENCH_PRESETS[0]
  const [presetId, setPresetId] = useState(() =>
    loadWorkbenchPresetId(defaultPreset.id),
  )
  const [program, setProgram] = useState(() =>
    loadWorkbenchProgram(defaultPreset.program),
  )
  const [draft, setDraft] = useState(program)
  const [initialState, setInitialState] = useState<Record<string, unknown> | undefined>(
    () => loadWorkbenchState(),
  )
  const [rendererEpoch, setRendererEpoch] = useState(0)
  const [inspector, setInspector] = useState<InspectorTab>('ui')
  const [ask, setAsk] = useState('')
  const [byok, setByok] = useState(loadByokConfig)
  const [status, setStatus] = useState<GenStatus>('idle')
  const [streamText, setStreamText] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [runtimeErrors, setRuntimeErrors] = useState<OpenUIError[]>([])
  const [lastAction, setLastAction] = useState<string | null>(null)
  const abortRef = useRef<AbortController | null>(null)

  const tools = useMemo(() => createToolProvider(data, byId), [data, byId])
  const systemPrompt = useMemo(() => buildWorkbenchSystemPrompt(), [])
  const libraryPrompt = useMemo(() => buildWorkbenchLibraryPrompt(), [])

  useEffect(() => {
    setOpenUIHost({
      data,
      byId,
      night,
      handlers: {
        onOpenTerm: onOpenEntry,
        onOpenCredits,
      },
    })
  }, [data, byId, night, onOpenEntry, onOpenCredits])

  const applyProgram = useCallback((next: string, opts?: { resetState?: boolean }) => {
    setProgram(next)
    setDraft(next)
    saveWorkbenchProgram(next)
    if (opts?.resetState) {
      setInitialState(undefined)
      saveWorkbenchState({})
    }
    setRendererEpoch((n) => n + 1)
    setError(null)
    setRuntimeErrors([])
    setStreamText('')
    setStatus('idle')
  }, [])

  const loadPreset = (id: string) => {
    const preset = getPreset(id)
    if (!preset) return
    setPresetId(id)
    saveWorkbenchPresetId(id)
    applyProgram(preset.program, { resetState: true })
  }

  const onStateUpdate = useCallback((state: Record<string, unknown>) => {
    setInitialState(state)
    saveWorkbenchState(state)
  }, [])

  const onError = useCallback((errs: OpenUIError[]) => {
    const hard = (errs || []).filter((e) => e.severity !== 'warning')
    setRuntimeErrors(hard)
  }, [])

  const runGenerate = useCallback(
    async (opts?: {
      userMessage?: string
      context?: unknown
      editMode?: boolean
      repair?: boolean
    }) => {
      if (!byok.apiKey.trim()) {
        setError('可选：填入 OpenAI 兼容 API Key 后即可流式生成 / 增量编辑 OpenUI Lang。')
        return
      }
      abortRef.current?.abort()
      const ac = new AbortController()
      abortRef.current = ac
      setStatus('streaming')
      setError(null)
      setRuntimeErrors([])
      saveByokConfig({
        apiKey: byok.apiKey.trim(),
        baseUrl: byok.baseUrl.trim(),
        model: byok.model.trim(),
      })

      const userMessage =
        opts?.userMessage ||
        ask ||
        '请基于当前工作台，用领域组件生成一个可交互的 OpenUI 视图。'

      const messages: { role: string; content: string }[] = [
        { role: 'system', content: systemPrompt },
      ]

      if (opts?.editMode || opts?.repair) {
        messages.push({
          role: 'assistant',
          content: program,
        })
        messages.push({
          role: 'user',
          content: opts?.repair
            ? `上一次 OpenUI Lang 解析/运行出错，请输出 editMode 补丁（只写需修改或新增的语句）以修复：\n${JSON.stringify(runtimeErrors, null, 2)}\n\n用户意图：${userMessage}`
            : `请以 editMode 增量更新当前程序（只输出变更语句）。用户意图：${userMessage}\n附加上下文：${JSON.stringify(opts?.context ?? {})}`,
        })
      } else {
        messages.push({
          role: 'user',
          content: `${userMessage}\n附加上下文：${JSON.stringify(opts?.context ?? {})}`,
        })
      }

      try {
        const res = await fetch(`${byok.baseUrl.replace(/\/$/, '')}/chat/completions`, {
          method: 'POST',
          signal: ac.signal,
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${byok.apiKey.trim()}`,
          },
          body: JSON.stringify({
            model: byok.model.trim(),
            temperature: 0.2,
            stream: true,
            messages,
          }),
        })
        if (!res.ok) throw new Error(`API ${res.status}: ${await res.text()}`)
        if (!res.body) throw new Error('Empty stream body')

        const reader = res.body.getReader()
        const decoder = new TextDecoder()
        let full = ''
        let buffer = ''
        while (true) {
          const { done, value } = await reader.read()
          if (done) break
          buffer += decoder.decode(value, { stream: true })
          const parts = buffer.split('\n')
          buffer = parts.pop() || ''
          for (const line of parts) {
            const trimmed = line.trim()
            if (!trimmed.startsWith('data:')) continue
            const payload = trimmed.slice(5).trim()
            if (payload === '[DONE]') continue
            try {
              const json = JSON.parse(payload)
              const delta = json.choices?.[0]?.delta?.content
              if (delta) {
                full += delta
                setStreamText(full)
              }
            } catch {
              // ignore partial JSON
            }
          }
        }

        const extracted = extractOpenUILang(full)
        const next =
          opts?.editMode || opts?.repair
            ? mergeStatements(program, extracted)
            : extracted
        applyProgram(next)
        setStatus('idle')
        setInspector('ui')
      } catch (err) {
        if ((err as Error).name === 'AbortError') return
        setStatus('error')
        setError(err instanceof Error ? err.message : String(err))
      }
    },
    [ask, byok, program, runtimeErrors, systemPrompt, applyProgram],
  )

  const runGenerateRef = useRef(runGenerate)
  runGenerateRef.current = runGenerate

  const onAction = useCallback(
    async (event: ActionEvent) => {
      setLastAction(
        `${event.type}: ${event.humanFriendlyMessage || JSON.stringify(event.params)}`,
      )
      const result = await handleDomainAction(event, tools)
      if (result.kind === 'radar_changed') {
        setRendererEpoch((n) => n + 1)
        return
      }
      if (result.kind === 'to_assistant') {
        const contextBlock = JSON.stringify(
          {
            context: result.context,
            formState: result.formState,
          },
          null,
          2,
        )
        setAsk(`${result.message}\n\n[context]\n${contextBlock}`)
        setInspector('ui')
        if (byok.apiKey.trim()) {
          void runGenerateRef.current({
            userMessage: result.message,
            context: { context: result.context, formState: result.formState },
            editMode: true,
          })
        } else {
          setError(
            '@ToAssistant 已收到意图与 formState。填写 BYOK API Key 后可一键续写；当前预设仍完全本地可用。',
          )
        }
      }
    },
    [tools, byok.apiKey],
  )

  const response = status === 'streaming' && streamText ? streamText : program

  return (
    <div className="workbench-layout" data-testid="workbench-mode">
      <aside className="workbench-side">
        <div className="workbench-hero">
          <h1>AI 工作台（OpenUI）</h1>
          <p>
            原生 Generative UI 运行时：`$variables` · `Query()` · `Mutation()` ·
            `@ToAssistant`。预设无需 API Key；BYOK 时才流式调用模型。
          </p>
        </div>

        <div className="workbench-presets">
          <strong>内置预设</strong>
          {WORKBENCH_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              className="workbench-preset"
              data-active={presetId === p.id ? 'true' : 'false'}
              onClick={() => loadPreset(p.id)}
            >
              <span>{p.title}</span>
              <small>{p.summary}</small>
            </button>
          ))}
        </div>

        <div className="ask-box workbench-byok">
          <strong>BYOK 生成 / 续写</strong>
          <textarea
            value={ask}
            onChange={(e) => setAsk(e.target.value)}
            placeholder="描述要生成或增量编辑的界面… 也可由 @ToAssistant 自动填入"
            rows={4}
          />
          <div className="ask-row">
            <input
              type="password"
              placeholder="API Key（仅本机）"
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
          </div>
          <div className="ask-row">
            <button
              type="button"
              className="btn primary"
              disabled={status === 'streaming'}
              onClick={() => void runGenerate({ editMode: false })}
            >
              {status === 'streaming' ? '生成中…' : '生成视图'}
            </button>
            <button
              type="button"
              className="btn"
              disabled={status === 'streaming'}
              onClick={() => void runGenerate({ editMode: true })}
            >
              增量编辑
            </button>
            <button
              type="button"
              className="btn"
              disabled={status === 'streaming' || runtimeErrors.length === 0}
              onClick={() => void runGenerate({ repair: true, editMode: true })}
              data-testid="self-repair"
            >
              一键自修复
            </button>
          </div>
          {error ? (
            <p className="workbench-error" role="alert">
              {error}
            </p>
          ) : (
            <p className="workbench-hint">
              词典 / 画廊 / 症状模式仍 100% 离线可用。工作台预设同样零 Key。
            </p>
          )}
          {lastAction ? (
            <p className="workbench-hint" data-testid="last-action">
              最近 Action：{lastAction}
            </p>
          ) : null}
        </div>
      </aside>

      <section className="workbench-main">
        <div className="openui-panel-head workbench-tabs">
          <strong style={{ fontSize: 13 }}>OpenUI Runtime</strong>
          <div className="openui-panel-tabs" role="tablist">
            {(
              [
                ['ui', '实时渲染'],
                ['lang', 'OpenUI Lang'],
                ['prompt', 'System Prompt'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={inspector === id}
                onClick={() => setInspector(id)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {inspector === 'ui' ? (
          <div className="workbench-renderer openui-panel-body">
            {runtimeErrors.length > 0 ? (
              <div className="workbench-runtime-errors" role="alert">
                <strong>运行时 / 解析错误</strong>
                <ul>
                  {runtimeErrors.map((e, i) => (
                    <li key={`${e.code}-${i}`}>
                      [{e.source}/{e.code}] {e.message}
                      {e.hint ? ` — ${e.hint}` : ''}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
            <Renderer
              key={rendererEpoch}
              response={response}
              library={knownUnknownsLibrary}
              isStreaming={status === 'streaming'}
              toolProvider={tools}
              initialState={initialState}
              onStateUpdate={onStateUpdate}
              onAction={(e) => void onAction(e)}
              onError={onError}
            />
          </div>
        ) : null}

        {inspector === 'lang' ? (
          <div className="ask-box openui-panel-body">
            <textarea
              className="openui-source"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              spellCheck={false}
              aria-label="OpenUI Lang 源码"
              data-testid="workbench-lang"
            />
            <div className="ask-row">
              <button
                type="button"
                className="btn"
                onClick={() => {
                  const preset = getPreset(presetId)
                  if (preset) applyProgram(preset.program, { resetState: true })
                }}
              >
                重置为当前预设
              </button>
              <button
                type="button"
                className="btn"
                onClick={() => {
                  // Intentionally invalid root component for onError demo
                  applyProgram(
                    `root = Card([broken])\nbroken = NotARealComponent("demo-error")`,
                    { resetState: false },
                  )
                  setInspector('ui')
                }}
                data-testid="inject-malformed"
              >
                注入错误（演示 onError）
              </button>
              <button
                type="button"
                className="btn primary"
                onClick={() => applyProgram(draft)}
              >
                应用并渲染
              </button>
            </div>
          </div>
        ) : null}

        {inspector === 'prompt' ? (
          <div className="ask-box openui-panel-body">
            <p className="workbench-hint">
              由 <code>generateSystemPrompt</code> 官方生成（tools / toolCalls / bindings /
              editMode / inlineMode / examples / toolExamples 已开启）。下方另附{' '}
              <code>library.prompt</code> 等价输出供对照。
            </p>
            <label className="workbench-prompt-label">generateSystemPrompt</label>
            <textarea
              className="openui-source"
              readOnly
              value={systemPrompt}
              spellCheck={false}
              data-testid="system-prompt"
            />
            <label className="workbench-prompt-label">library.prompt</label>
            <textarea
              className="openui-source"
              readOnly
              value={libraryPrompt}
              spellCheck={false}
            />
          </div>
        ) : null}
      </section>
    </div>
  )
}
