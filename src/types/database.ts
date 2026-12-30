export type EffectCompare = {
  plainAsk: string
  plainResult: string
  proAsk: string
  proResult: string
}

export type LiveDemo = {
  title?: string
  hint?: string
  plainLabel?: string
  proLabel?: string
  plainCode: string
  proCode: string
  spec?: unknown
  generated?: boolean
  archetype?: string
  subArchetype?: string
  archetypeName?: string
}

export type Entry = {
  id: string
  cat: string
  en: string
  zh: string
  abbr?: string
  brief: string
  detail: string
  example?: string
  contrast?: string
  code?: string
  aliases?: string[]
  related?: string[]
  src?: string[]
  official?: Record<string, unknown>
  keys: string[]
  group: number
  effect?: string
  effectCompare: EffectCompare
  liveDemo?: LiveDemo
  /** Enriched at load time */
  platformKeys?: string[]
  text?: string
}

export type Source = {
  id: string
  name: string
  license: string
  revision?: string
  url?: string
  notice?: string
}

export type XPrompt = {
  id: string
  kind: string
  category: string
  title: string
  handle?: string
  name?: string
  url?: string
  date?: string
  metrics?: string
  excerpt?: string
  plain?: string
  plainResult?: string
  takeaway?: string
  prompt?: string
  verbatim?: string
  spec?: unknown
  tools?: string[]
  related?: string[]
  xcard?: boolean
}

export type VibeSymptom = {
  id: string
  cat: string
  symptom: string
  keywords: string[]
  why: string
  terms: string[]
  fixPrompt: string
}

export type VibeStageItem = {
  id: string
  title: string
  pitfall: string
  terms: string[]
}

export type VibeStage = {
  id: string
  no: number
  title: string
  when: string
  items: VibeStageItem[]
  auditPrompt: string
}

/** [sectionName, [[topicName, entryIds], ...]] */
export type TopicSection = [string, [string, string[]][]]

export type Database = {
  topics: TopicSection[]
  officialTopics?: TopicSection[]
  officialNames?: Record<string, string>
  entries: Entry[]
  sources: Source[]
  categories: [string, string[]][]
  licenses?: Record<string, string | [string, string]>
  xPrompts: XPrompt[]
  vibeSymptoms: VibeSymptom[]
  vibeStages: VibeStage[]
}

export type AppMode = 'dict' | 'gallery' | 'radar' | 'workbench'
