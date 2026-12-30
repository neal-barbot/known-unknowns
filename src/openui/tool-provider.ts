import type { Database, Entry, TopicSection } from '../types/database'
import { filterEntries } from '../lib/search'
import { isFeaturedDemo } from '../lib/demo-engine.js'

const RADAR_STORAGE_KEY = 'vibe_radar_checked_v1'

function loadRadarIds(): Set<string> {
  try {
    const raw = localStorage.getItem(RADAR_STORAGE_KEY)
    if (!raw) return new Set()
    const parsed = JSON.parse(raw)
    return new Set(Array.isArray(parsed) ? parsed.map(String) : [])
  } catch {
    return new Set()
  }
}

function saveRadarIds(ids: Set<string>) {
  localStorage.setItem(RADAR_STORAGE_KEY, JSON.stringify([...ids]))
}

function topicIdSet(
  topics: TopicSection[] | undefined,
  section: string | undefined,
  name: string | undefined,
): Set<string> | null {
  if (!section || !name || !topics?.length) return null
  for (const [sec, items] of topics) {
    if (sec !== section) continue
    for (const [topicName, ids] of items) {
      if (topicName === name) return new Set(ids)
    }
  }
  return null
}

function radarTotals(data: Database, checked: Set<string>) {
  const totalCount = data.vibeStages.reduce((n, s) => n + s.items.length, 0)
  const checkedCount = [...checked].filter((id) =>
    data.vibeStages.some((s) => s.items.some((i) => i.id === id)),
  ).length
  const progress = totalCount ? Math.round((checkedCount / totalCount) * 100) : 0
  return { checkedCount, totalCount, progress }
}

function mapTermSummary(e: Entry) {
  return {
    id: e.id,
    en: e.en,
    zh: e.zh,
    cat: e.cat,
    brief: e.brief,
    abbr: e.abbr ?? '',
  }
}

export type ToolProviderMap = Record<
  string,
  (args: Record<string, unknown>) => Promise<unknown>
>

/** Build a local toolProvider over database.json + localStorage radar state. */
export function createToolProvider(
  data: Database,
  byId: Map<string, Entry>,
): ToolProviderMap {
  return {
    async search_terms(args) {
      const query = String(args.query ?? '')
      const category = args.category ? String(args.category) : null
      const group =
        typeof args.group === 'number'
          ? args.group
          : args.group != null && args.group !== ''
            ? Number(args.group)
            : null
      const sourceId = args.sourceId ? String(args.sourceId) : null
      const topicIds = topicIdSet(
        data.topics,
        args.topicSection ? String(args.topicSection) : undefined,
        args.topicName ? String(args.topicName) : undefined,
      )
      const limit = Math.min(Math.max(Number(args.limit) || 40, 1), 200)
      const rows = filterEntries(data.entries, {
        query,
        category,
        group: Number.isFinite(group as number) ? (group as number) : null,
        sourceId,
        topicIds,
      })
      return {
        rows: rows.slice(0, limit).map(mapTermSummary),
        total: rows.length,
      }
    },

    async get_term(args) {
      const id = String(args.id ?? '')
      const entry = byId.get(id)
      if (!entry) return { id, error: 'not_found' }
      const sources = (entry.src ?? [])
        .map((sid) => data.sources.find((s) => s.id === sid))
        .filter(Boolean)
        .map((s) => ({
          id: s!.id,
          name: s!.name,
          license: s!.license,
          url: s!.url ?? '',
        }))
      return {
        id: entry.id,
        en: entry.en,
        zh: entry.zh,
        cat: entry.cat,
        abbr: entry.abbr ?? '',
        brief: entry.brief,
        detail: entry.detail,
        example: entry.example ?? '',
        contrast: entry.contrast ?? '',
        code: entry.code ?? '',
        related: entry.related ?? [],
        src: entry.src ?? [],
        effectCompare: entry.effectCompare,
        sources,
      }
    },

    async list_symptoms(args) {
      const category = args.category ? String(args.category) : ''
      const q = String(args.query ?? '')
        .trim()
        .toLowerCase()
      const rows = data.vibeSymptoms.filter((s) => {
        if (category && category !== '全部' && s.cat !== category) return false
        if (!q) return true
        const hay = [s.symptom, s.why, s.cat, ...(s.keywords || [])]
          .join(' ')
          .toLowerCase()
        return hay.includes(q)
      })
      return { rows }
    },

    async get_stage_radar(args) {
      const checked = loadRadarIds()
      const stageId = args.stageId ? String(args.stageId) : ''
      const stages = (stageId
        ? data.vibeStages.filter((s) => s.id === stageId)
        : data.vibeStages
      ).map((stage) => ({
        id: stage.id,
        no: stage.no,
        title: stage.title,
        when: stage.when,
        auditPrompt: stage.auditPrompt,
        items: stage.items.map((item) => ({
          id: item.id,
          title: item.title,
          pitfall: item.pitfall,
          terms: item.terms,
          checked: checked.has(item.id),
        })),
      }))
      return { stages, ...radarTotals(data, checked) }
    },

    async list_gallery(args) {
      const featured = Boolean(args.featured)
      const q = String(args.query ?? '')
        .trim()
        .toLowerCase()
      const limit = Math.min(Math.max(Number(args.limit) || 48, 1), 300)
      let list = data.entries
      if (featured) list = list.filter((e) => isFeaturedDemo(e))
      if (q) {
        list = list.filter((e) =>
          [e.en, e.zh, e.brief, e.cat].join(' ').toLowerCase().includes(q),
        )
      }
      return {
        rows: list.slice(0, limit).map((e) => ({
          id: e.id,
          en: e.en,
          zh: e.zh,
          cat: e.cat,
          brief: e.brief,
          featured: Boolean(e.liveDemo?.proCode),
        })),
      }
    },

    async list_x_prompts(args) {
      const q = String(args.query ?? '')
        .trim()
        .toLowerCase()
      const rows = data.xPrompts
        .filter((xp) => {
          if (!q) return true
          return [xp.title, xp.category, xp.takeaway, xp.excerpt, xp.prompt]
            .filter(Boolean)
            .join(' ')
            .toLowerCase()
            .includes(q)
        })
        .map((xp) => ({
          id: xp.id,
          title: xp.title,
          category: xp.category,
          takeaway: xp.takeaway || xp.excerpt || '',
          prompt: xp.prompt || xp.verbatim || '',
          url: xp.url || '',
        }))
      return { rows }
    },

    async toggle_radar_item(args) {
      const itemId = String(args.itemId ?? '')
      const checked = loadRadarIds()
      if (checked.has(itemId)) checked.delete(itemId)
      else checked.add(itemId)
      saveRadarIds(checked)
      return { itemId, checked: checked.has(itemId), ...radarTotals(data, checked) }
    },

    async reset_radar() {
      saveRadarIds(new Set())
      return radarTotals(data, new Set())
    },
  }
}
