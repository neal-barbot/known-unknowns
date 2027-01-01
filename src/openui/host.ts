import type { Database, Entry, Source } from '../types/database'

export type OpenUIHostHandlers = {
  onOpenTerm?: (id: string) => void
  onOpenCredits?: () => void
  onCopy?: (text: string) => void
}

type Host = {
  data: Database | null
  byId: Map<string, Entry>
  night: boolean
  handlers: OpenUIHostHandlers
}

const host: Host = {
  data: null,
  byId: new Map(),
  night: false,
  handlers: {},
}

type NightListener = (night: boolean) => void
const nightListeners = new Set<NightListener>()

export function setOpenUIHost(partial: {
  data?: Database
  byId?: Map<string, Entry>
  night?: boolean
  handlers?: OpenUIHostHandlers
}) {
  if (partial.data) host.data = partial.data
  if (partial.byId) host.byId = partial.byId
  if (typeof partial.night === 'boolean' && partial.night !== host.night) {
    host.night = partial.night
    nightListeners.forEach((fn) => fn(host.night))
  } else if (typeof partial.night === 'boolean') {
    host.night = partial.night
  }
  if (partial.handlers) host.handlers = { ...host.handlers, ...partial.handlers }
}

export function subscribeHostNight(listener: NightListener): () => void {
  nightListeners.add(listener)
  return () => nightListeners.delete(listener)
}

export function getHostData(): Database | null {
  return host.data
}

export function getHostEntry(id: string): Entry | undefined {
  return host.byId.get(id)
}

export function getHostSources(): Source[] {
  return host.data?.sources ?? []
}

export function getHostNight(): boolean {
  return host.night
}

export function getHostHandlers(): OpenUIHostHandlers {
  return host.handlers
}

/** Resolve a term id to a bilingual display label. */
export function formatTermLabel(id: string): string {
  const entry = host.byId.get(id)
  if (!entry) return id
  if (entry.zh && entry.zh.toLowerCase() !== entry.en.toLowerCase()) {
    return `${entry.en} · ${entry.zh}`
  }
  return entry.en
}
