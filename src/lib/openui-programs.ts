import type { Entry, VibeSymptom } from '../types/database'
import { getHostSources } from '../openui/host'

/** Escape a string for OpenUI Lang double-quoted literals. */
export function ouStr(value: string): string {
  return JSON.stringify(value ?? '')
}

function relatedLiteral(entry: Entry): string {
  const related = (entry.related ?? [])
    .slice(0, 8)
    .map((id) => `{id: ${ouStr(id)}, label: ${ouStr(id)}}`)
  return `[${related.join(', ')}]`
}

function sourcesLiteral(entry: Entry): string {
  const all = getHostSources()
  const byId = new Map(all.map((s) => [s.id, s]))
  const items = (entry.src ?? [])
    .map((id) => byId.get(id))
    .filter(Boolean)
    .map(
      (s) =>
        `{id: ${ouStr(s!.id)}, name: ${ouStr(s!.name)}, license: ${ouStr(s!.license)}, url: ${ouStr(s!.url || '')}}`,
    )
  return `[${items.join(', ')}]`
}

function termTitle(entry: Entry): string {
  const base =
    entry.zh && entry.zh.toLowerCase() !== entry.en.toLowerCase()
      ? `${entry.en} · ${entry.zh}`
      : entry.en
  return entry.abbr ? `${base}（${entry.abbr}）` : base
}

/** Domain TermCompareCard program (openuiChatLibrary-compatible Card root). */
export function buildTermCardProgram(entry: Entry): string {
  return [
    `root = Card([termCard, sandbox, prompt])`,
    `$framework = "HTML/CSS/JS"`,
    `$runKey = 0`,
    `termCard = TermCompareCard(${ouStr(termTitle(entry))}, ${ouStr(entry.cat)}, ${ouStr(entry.brief)}, ${ouStr(entry.effectCompare.plainAsk)}, ${ouStr(entry.effectCompare.plainResult)}, ${ouStr(entry.effectCompare.proAsk)}, ${ouStr(entry.effectCompare.proResult)}, ${ouStr(entry.detail)}, ${ouStr(entry.example || '')}, ${ouStr(entry.contrast || '')}, ${relatedLiteral(entry)}, ${sourcesLiteral(entry)})`,
    `sandbox = LiveSandbox(${ouStr(entry.id)}, null, null, null, false, $runKey)`,
    `prompt = PromptBuilder(${ouStr(entry.id)}, $framework)`,
  ].join('\n')
}

export function buildCompareProgram(entry: Entry): string {
  return [
    `root = Card([termCard])`,
    `termCard = TermCompareCard(${ouStr(termTitle(entry))}, ${ouStr(entry.cat)}, ${ouStr(entry.brief)}, ${ouStr(entry.effectCompare.plainAsk)}, ${ouStr(entry.effectCompare.plainResult)}, ${ouStr(entry.effectCompare.proAsk)}, ${ouStr(entry.effectCompare.proResult)}, null, ${ouStr(entry.example || '')}, ${ouStr(entry.contrast || '')})`,
  ].join('\n')
}

export function buildSymptomProgram(symptom: VibeSymptom): string {
  const related = (symptom.terms ?? [])
    .map((id) => `{id: ${ouStr(id)}, label: ${ouStr(id)}}`)
    .join(', ')
  return [
    `root = Card([card])`,
    `card = SymptomCard(${ouStr(symptom.symptom)}, ${ouStr(symptom.cat)}, ${ouStr(symptom.why)}, ${ouStr(symptom.fixPrompt)}, [${related}])`,
  ].join('\n')
}
