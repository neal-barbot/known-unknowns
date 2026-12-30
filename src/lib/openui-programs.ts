import type { Entry, VibeSymptom } from '../types/database'

/** Escape a string for OpenUI Lang double-quoted literals. */
export function ouStr(value: string): string {
  return JSON.stringify(value ?? '')
}

export function buildTermCardProgram(entry: Entry): string {
  const title =
    entry.zh && entry.zh.toLowerCase() !== entry.en.toLowerCase()
      ? `${entry.en} · ${entry.zh}`
      : entry.en
  const abbr = entry.abbr ? `（${entry.abbr}）` : ''
  const lines = [
    `root = Stack([header, brief, compare, detail], "column", "m")`,
    `header = CardHeader(${ouStr(title + abbr)}, ${ouStr(entry.cat)})`,
    `brief = TextContent(${ouStr(entry.brief)}, "default")`,
    `plainCard = Card([plainHead, plainAsk, plainRes], "sunk")`,
    `plainHead = TextContent(${ouStr('大白话提问')}, "small-heavy")`,
    `plainAsk = TextCallout("neutral", ${ouStr('提问')}, ${ouStr(entry.effectCompare.plainAsk)})`,
    `plainRes = TextCallout("warning", ${ouStr('常见结果')}, ${ouStr(entry.effectCompare.plainResult)})`,
    `proCard = Card([proHead, proAsk, proRes], "card")`,
    `proHead = TextContent(${ouStr('专业术语提问')}, "small-heavy")`,
    `proAsk = TextCallout("info", ${ouStr('提问')}, ${ouStr(entry.effectCompare.proAsk)})`,
    `proRes = TextCallout("success", ${ouStr('预期结果')}, ${ouStr(entry.effectCompare.proResult)})`,
    `compare = Stack([plainCard, proCard], "row", "m", "stretch", "start", true)`,
    `detail = MarkDownRenderer(${ouStr(entry.detail)})`,
  ]
  if (entry.code) {
    lines.push(
      `code = CodeBlock("text", ${ouStr(entry.code)})`,
      `root = Stack([header, brief, compare, detail, code], "column", "m")`,
    )
  }
  return lines.join('\n')
}

export function buildCompareProgram(entry: Entry): string {
  return [
    `root = Stack([plainCard, proCard], "row", "m", "stretch", "start", true)`,
    `plainCard = Card([plainHead, plainAsk, plainRes], "sunk")`,
    `plainHead = CardHeader(${ouStr('大白话提问')}, ${ouStr('模糊描述，结果靠猜')})`,
    `plainAsk = TextContent(${ouStr(entry.effectCompare.plainAsk)})`,
    `plainRes = Callout("warning", ${ouStr('常见结果')}, ${ouStr(entry.effectCompare.plainResult)})`,
    `proCard = Card([proHead, proAsk, proRes], "card")`,
    `proHead = CardHeader(${ouStr('专业术语提问')}, ${ouStr('边界清楚，可验证')})`,
    `proAsk = TextContent(${ouStr(entry.effectCompare.proAsk)})`,
    `proRes = Callout("success", ${ouStr('预期结果')}, ${ouStr(entry.effectCompare.proResult)})`,
  ].join('\n')
}

export function buildSymptomProgram(symptom: VibeSymptom): string {
  return [
    `root = Stack([head, why, fix], "column", "s")`,
    `head = CardHeader(${ouStr(symptom.symptom)}, ${ouStr(symptom.cat)})`,
    `why = TextCallout("warning", ${ouStr('为什么会这样')}, ${ouStr(symptom.why)})`,
    `fix = Callout("info", ${ouStr('修复思路')}, ${ouStr(symptom.fixPrompt)})`,
  ].join('\n')
}

export function buildDefaultAskPrompt(libraryPrompt: string): string {
  return `${libraryPrompt}

You help explore software-engineering and AI terminology.
Respond ONLY with OpenUI Lang that starts with root = Stack(...).
Prefer Card, TextContent, Callout, Tabs, CodeBlock, and side-by-side Stack rows.`
}
