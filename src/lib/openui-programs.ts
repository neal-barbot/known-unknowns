import type { Entry, VibeSymptom } from '../types/database'
import { formatTermLabel, getHostEntry } from '../openui/host'

/** Escape a string for OpenUI Lang double-quoted literals. */
export function ouStr(value: string): string {
  return JSON.stringify(value ?? '')
}

function labelForId(id: string, byId?: Map<string, Entry>): string {
  const hit = byId?.get(id) ?? getHostEntry(id)
  if (!hit) return formatTermLabel(id)
  if (hit.zh && hit.zh.toLowerCase() !== hit.en.toLowerCase()) {
    return `${hit.en} · ${hit.zh}`
  }
  return hit.en
}

function relatedLiteral(entry: Entry, byId?: Map<string, Entry>): string {
  const related = (entry.related ?? [])
    .slice(0, 8)
    .map((id) => `{id: ${ouStr(id)}, label: ${ouStr(labelForId(id, byId))}}`)
  return `[${related.join(', ')}]`
}

function termTitle(entry: Entry): string {
  const base =
    entry.zh && entry.zh.toLowerCase() !== entry.en.toLowerCase()
      ? `${entry.en} · ${entry.zh}`
      : entry.en
  return entry.abbr ? `${base}（${entry.abbr}）` : base
}

function exampleIfDistinct(entry: Entry): string {
  const example = (entry.example || '').trim()
  if (!example) return ''
  const plain = (entry.effectCompare?.plainAsk || '').trim()
  if (plain && example === plain) return ''
  return example
}

/** Domain TermCompareCard program — clean reading view (no sources; host renders once). */
export function buildTermCardProgram(entry: Entry, byId?: Map<string, Entry>): string {
  return [
    `root = Card([termCard, sandbox, prompt])`,
    `$framework = "HTML/CSS/JS"`,
    `$runKey = 0`,
    `termCard = TermCompareCard(${ouStr(termTitle(entry))}, ${ouStr(entry.cat)}, ${ouStr(entry.brief)}, ${ouStr(entry.effectCompare.plainAsk)}, ${ouStr(entry.effectCompare.plainResult)}, ${ouStr(entry.effectCompare.proAsk)}, ${ouStr(entry.effectCompare.proResult)}, ${ouStr(entry.detail)}, ${ouStr(exampleIfDistinct(entry))}, ${ouStr(entry.contrast || '')}, ${relatedLiteral(entry, byId)}, null)`,
    `sandbox = LiveSandbox(${ouStr(entry.id)}, null, null, null, false, $runKey)`,
    `prompt = PromptBuilder(${ouStr(entry.id)}, $framework)`,
  ].join('\n')
}

export function buildCompareProgram(entry: Entry): string {
  return [
    `root = Card([termCard])`,
    `termCard = TermCompareCard(${ouStr(termTitle(entry))}, ${ouStr(entry.cat)}, ${ouStr(entry.brief)}, ${ouStr(entry.effectCompare.plainAsk)}, ${ouStr(entry.effectCompare.plainResult)}, ${ouStr(entry.effectCompare.proAsk)}, ${ouStr(entry.effectCompare.proResult)}, null, ${ouStr(exampleIfDistinct(entry))}, ${ouStr(entry.contrast || '')})`,
  ].join('\n')
}

export function buildSymptomProgram(
  symptom: VibeSymptom,
  byId?: Map<string, Entry>,
): string {
  const related = (symptom.terms ?? [])
    .map((id) => `{id: ${ouStr(id)}, label: ${ouStr(labelForId(id, byId))}}`)
    .join(', ')
  return [
    `root = SymptomCard(${ouStr(symptom.symptom)}, ${ouStr(symptom.cat)}, ${ouStr(symptom.why)}, ${ouStr(symptom.fixPrompt)}, [${related}])`,
  ].join('\n')
}
