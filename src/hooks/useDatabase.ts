import { useEffect, useMemo, useState } from 'react'
import type { Database, Entry } from '../types/database'
import { enrichEntry } from '../lib/search'

type State =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; data: Database; entries: Entry[]; byId: Map<string, Entry> }

export function useDatabase(): State {
  const [state, setState] = useState<State>({ status: 'loading' })

  useEffect(() => {
    let cancelled = false
    const url = `${import.meta.env.BASE_URL}data/database.json`
    fetch(url)
      .then((r) => {
        if (!r.ok) throw new Error(`Failed to load database (${r.status})`)
        return r.json()
      })
      .then((data: Database) => {
        if (cancelled) return
        const officialNames = data.officialNames ?? {}
        const entries = data.entries.map((e) => enrichEntry(e, officialNames))
        const byId = new Map(entries.map((e) => [e.id, e]))
        setState({ status: 'ready', data: { ...data, entries }, entries, byId })
      })
      .catch((err: Error) => {
        if (!cancelled) setState({ status: 'error', message: err.message })
      })
    return () => {
      cancelled = true
    }
  }, [])

  return state
}

export function useEntryIndex(entries: Entry[] | undefined) {
  return useMemo(() => {
    if (!entries) return new Map<string, Entry>()
    return new Map(entries.map((e) => [e.id, e]))
  }, [entries])
}
