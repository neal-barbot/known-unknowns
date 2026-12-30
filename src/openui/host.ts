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

export function setOpenUIHost( partial: {
  data?: Database
  byId?: Map<string, Entry>
  night?: boolean
  handlers?: OpenUIHostHandlers
}) {
  if (partial.data) host.data = partial.data
  if (partial.byId) host.byId = partial.byId
  if (typeof partial.night === 'boolean') host.night = partial.night
  if (partial.handlers) host.handlers = { ...host.handlers, ...partial.handlers }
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
