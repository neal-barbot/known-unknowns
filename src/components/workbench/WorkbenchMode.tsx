import {
  Renderer,
  type ActionEvent,
  type OpenUIError,
} from '@openuidev/react-lang'
import { useCallback, useEffect, useMemo, useState } from 'react'
import type { Database, Entry } from '../../types/database'
import { copyText } from '../../lib/copy'
import { handleDomainAction } from '../../openui/handle-action'
import { setOpenUIHost } from '../../openui/host'
import { knownUnknownsLibrary } from '../../openui/library'
import {
  loadWorkbenchPresetId,
  loadWorkbenchProgram,
  loadWorkbenchState,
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
  const [sourceOpen, setSourceOpen] = useState(false)
  const [copiedNotice, setCopiedNotice] = useState<string | null>(null)
  const [runtimeErrors, setRuntimeErrors] = useState<OpenUIError[]>([])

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
    setRuntimeErrors([])
  }, [])

  const loadPreset = (id: string) => {
    const preset = getPreset(id)
    if (!preset) return
    setPresetId(id)
    saveWorkbenchPresetId(id)
    applyProgram(preset.program, { resetState: true })
    setSourceOpen(false)
  }

  const onStateUpdate = useCallback((state: Record<string, unknown>) => {
    setInitialState(state)
    saveWorkbenchState(state)
  }, [])

  const onError = useCallback((errs: OpenUIError[]) => {
    const hard = (errs || []).filter((e) => e.severity !== 'warning')
    setRuntimeErrors(hard)
  }, [])

  const onAction = useCallback(
    async (event: ActionEvent) => {
      const result = await handleDomainAction(event, tools)
      if (result.kind === 'radar_changed') {
        setRendererEpoch((n) => n + 1)
        return
      }
      if (result.kind === 'to_assistant') {
        const text = [
          result.message,
          result.context ? `\n[context]\n${JSON.stringify(result.context, null, 2)}` : '',
          result.formState
            ? `\n[formState]\n${JSON.stringify(result.formState, null, 2)}`
            : '',
        ]
          .filter(Boolean)
          .join('')
        const ok = await copyText(text)
        if (ok) {
          setCopiedNotice('已复制结构化提示词')
          window.setTimeout(() => setCopiedNotice(null), 1500)
        }
      }
    },
    [tools],
  )

  return (
    <div className="workbench-layout" data-testid="workbench-mode">
      <aside className="workbench-side">
        <div className="workbench-hero">
          <h1>交互工作台</h1>
          <p>用本地术语数据与可交互组件探索场景——筛选、对比、自检，全部即时可用。</p>
        </div>

        <div className="workbench-presets" role="tablist" aria-label="场景预设">
          {WORKBENCH_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              className="workbench-preset"
              role="tab"
              aria-selected={presetId === p.id}
              data-active={presetId === p.id ? 'true' : 'false'}
              onClick={() => loadPreset(p.id)}
            >
              <span>{p.title}</span>
              <small>{p.summary}</small>
            </button>
          ))}
        </div>
      </aside>

      <section className="workbench-main">
        <div className="workbench-main-bar">
          <div className="workbench-mobile-presets" aria-label="场景切换">
            {WORKBENCH_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                className="chip"
                aria-pressed={presetId === p.id}
                onClick={() => loadPreset(p.id)}
              >
                {p.title}
              </button>
            ))}
          </div>
          <button
            type="button"
            className="btn ghost workbench-source-toggle"
            aria-expanded={sourceOpen}
            onClick={() => setSourceOpen((v) => !v)}
          >
            {sourceOpen ? '收起源码' : '查看 OpenUI 源码'}
          </button>
        </div>

        {copiedNotice ? (
          <p className="workbench-toast" role="status">
            {copiedNotice}
          </p>
        ) : null}

        <div className="workbench-renderer openui-panel-body">
          {runtimeErrors.length > 0 ? (
            <div className="workbench-runtime-errors" role="alert">
              <strong>运行提示</strong>
              <ul>
                {runtimeErrors.map((e, i) => (
                  <li key={`${e.code}-${i}`}>
                    {e.message}
                    {e.hint ? ` — ${e.hint}` : ''}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          <Renderer
            key={rendererEpoch}
            response={program}
            library={knownUnknownsLibrary}
            isStreaming={false}
            toolProvider={tools}
            initialState={initialState}
            onStateUpdate={onStateUpdate}
            onAction={(e) => void onAction(e)}
            onError={onError}
          />
        </div>

        {sourceOpen ? (
          <div className="ask-box openui-panel-body workbench-source-drawer">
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
                className="btn primary"
                onClick={() => applyProgram(draft)}
              >
                应用并渲染
              </button>
            </div>
            <details className="workbench-prompt-details">
              <summary>System Prompt（只读）</summary>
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
            </details>
          </div>
        ) : null}
      </section>
    </div>
  )
}
