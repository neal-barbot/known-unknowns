import type { Entry } from '../types/database'

export function norm(x: string): string {
  return x
    .normalize('NFKC')
    .toLowerCase()
    .replace(/α/g, 'alpha')
    .replace(/[^a-z0-9\u3400-\u9fff+#*]/g, '')
}

export function score(entry: Entry, query: string, words: string[]): number {
  if (!query) return 0
  const keys = entry.keys
  const platformKeys = entry.platformKeys ?? []
  if (keys.includes(query) || platformKeys.includes(query)) return 0
  if (
    keys.some((k) => k.startsWith(query)) ||
    platformKeys.some((k) => k.startsWith(query))
  ) {
    return 1
  }
  if (keys.some((k) => k.includes(query))) return 2
  if (words.length > 1 && words.every((w) => keys.some((k) => k.includes(w)))) {
    return 3
  }
  if (entry.text?.includes(query)) return 8
  return 999
}

export function filterEntries(
  entries: Entry[],
  opts: {
    query: string
    category: string | null
    group: number | null
    sourceId: string | null
    topicIds?: Set<string> | null
  },
): Entry[] {
  const { query, category, group, sourceId, topicIds } = opts
  let list = entries

  if (topicIds) {
    list = list.filter((e) => topicIds.has(e.id))
  }
  if (group != null) {
    list = list.filter((e) => e.group === group)
  }
  if (category) {
    list = list.filter((e) => e.cat === category)
  }
  if (sourceId) {
    list = list.filter((e) => e.src?.includes(sourceId))
  }

  const q = norm(query)
  const words = query
    .trim()
    .split(/\s+/)
    .map(norm)
    .filter(Boolean)

  if (!q) return list

  return list
    .map((t) => [t, score(t, q, words)] as const)
    .filter(([, s]) => s < 999)
    .sort((a, b) => a[1] - b[1] || a[0].en.localeCompare(b[0].en))
    .map(([t]) => t)
}

export function enrichEntry(
  entry: Entry,
  officialNames: Record<string, string> = {},
): Entry {
  const platformNames = Object.keys(entry.official ?? {}).flatMap((id) => {
    if (id === 'openai') return ['OpenAI']
    if (id === 'claude') return ['Claude', 'Anthropic']
    return [officialNames[id] ?? id]
  })
  const platformKeys = platformNames.flatMap((name) =>
    entry.keys.map((key) => norm(name) + key),
  )
  const text = norm(
    [entry.brief, entry.detail, entry.example, entry.contrast, entry.effect]
      .filter(Boolean)
      .join(' '),
  )
  return { ...entry, platformKeys, text }
}
