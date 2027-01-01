import { useEffect, useMemo, useState } from 'react'
import { Renderer, type ActionEvent, type OpenUIError } from '@openuidev/react-lang'
import type { Database, Entry } from '../types/database'
import { handleDomainAction } from '../openui/handle-action'
import { knownUnknownsLibrary } from '../openui/library'
import { createToolProvider } from '../openui/tool-provider'
import { buildTermCardProgram } from '../lib/openui-programs'

/**
 * Clean dictionary reading view — renders the term card directly with no
 * developer OpenUI / BYOK chrome.
 */
export function OpenUILangPanel({
  entry,
  data,
  byId,
}: {
  entry: Entry
  data: Database
  byId: Map<string, Entry>
}) {
  const program = useMemo(() => buildTermCardProgram(entry, byId), [entry, byId])
  const [epoch, setEpoch] = useState(0)
  const [runtimeErrors, setRuntimeErrors] = useState<OpenUIError[]>([])
  const tools = useMemo(() => createToolProvider(data, byId), [data, byId])

  useEffect(() => {
    setRuntimeErrors([])
    setEpoch((n) => n + 1)
  }, [entry.id])

  const onAction = async (event: ActionEvent) => {
    const result = await handleDomainAction(event, tools)
    if (result.kind === 'radar_changed') setEpoch((n) => n + 1)
  }

  return (
    <div className="term-reader-panel">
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
        response={program}
        library={knownUnknownsLibrary}
        isStreaming={false}
        toolProvider={tools}
        onAction={(e) => void onAction(e)}
        onError={(errs) =>
          setRuntimeErrors((errs || []).filter((e) => e.severity !== 'warning'))
        }
      />
    </div>
  )
}
