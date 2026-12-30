import {
  generateSystemPrompt,
  type PromptOptions,
  type ToolSpec,
} from '@openuidev/react-lang'
import {
  openuiChatAdditionalRules,
  openuiChatExamples,
} from '@openuidev/react-ui/genui-lib'
import { domainComponentGroups, knownUnknownsLibrary } from './library'
import { domainToolSpecs } from './tools'

const PREAMBLE = `You are the Generative UI engine for「探索已知的未知」— a Vibe Coding terminology dictionary, live demo gallery, and blind-spot radar.

Respond with OpenUI Lang that the browser Renderer executes locally. After the first generation, routine filtering, framework switches, checklist toggles, and Query/Mutation refreshes run inside OpenUI's reactive engine with ZERO additional LLM calls.

Only call for a new model turn when the user needs fresh intelligent synthesis or a structurally new UI.`

const ADDITIONAL_RULES = [
  ...openuiChatAdditionalRules,
  'Always define root = Card([...]) as the entry (openuiChatLibrary root).',
  'Prefer domain components TermCompareCard, LiveSandbox, SymptomCard, RadarChecklist, PromptBuilder when they fit.',
  'Wire search/filters with $variables + Query("search_terms" | "list_symptoms" | ...) so typing or Select changes re-fetch locally.',
  'Persist radar checks with Mutation("toggle_radar_item") / Mutation("reset_radar") and @Run the related Query afterwards.',
  'Bind PromptBuilder framework to $framework (HTML/CSS/JS | React | Vue).',
  'Use @ToAssistant(message, context) when the user intent needs another model turn; include useful context.',
  'In editMode, emit only changed/new statements — the client merges with mergeStatements.',
  ...domainComponentGroups.flatMap((g) => g.notes ?? []),
]

const TOOL_EXAMPLES = [
  `Example — reactive term search (no LLM after first paint):

root = Card([header, search, results])
header = CardHeader("术语检索", "本地 Query · 零 LLM")
$q = ""
$cat = ""
search = FormControl("关键词", Input("q", "搜索术语…", "text", null, $q))
results = Query("search_terms", {query: $q, category: $cat, limit: 20}, {rows: [], total: 0})
list = Table([Col("EN", results.rows.en), Col("ZH", results.rows.zh), Col("分类", results.rows.cat)])`,

  `Example — term compare + live sandbox:

root = Card([header, termCard, sandbox, prompt])
header = CardHeader("术语深度对比", "Query + LiveSandbox + PromptBuilder")
$termId = "throttle"
$framework = "React"
$runKey = 0
term = Query("get_term", {id: $termId}, {})
termCard = TermCompareCard(term.en + " · " + term.zh, term.cat, term.brief, term.effectCompare.plainAsk, term.effectCompare.plainResult, term.effectCompare.proAsk, term.effectCompare.proResult, term.detail, term.example, term.contrast)
sandbox = LiveSandbox($termId, null, null, null, true, $runKey)
prompt = PromptBuilder($termId, $framework)`,

  `Example — radar checklist with Mutation:

root = Card([header, progress, checklist, resetBtn])
header = CardHeader("上线前盲区自检", "Mutation + localStorage")
$itemId = ""
radar = Query("get_stage_radar", {}, {stages: [], checkedCount: 0, totalCount: 0, progress: 0})
toggleMut = Mutation("toggle_radar_item", {itemId: $itemId})
resetMut = Mutation("reset_radar", {})
progress = TextContent("进度 " + radar.checkedCount + "/" + radar.totalCount + " · " + radar.progress + "%")
checklist = RadarChecklist(radar.stages[0].title, radar.stages[0].when, radar.stages[0].items, radar.stages[0].auditPrompt)
resetBtn = Button("清空勾选", Action([@Run(resetMut), @Run(radar)]), "secondary")`,
]

export const workbenchPromptOptions: PromptOptions = {
  preamble: PREAMBLE,
  additionalRules: ADDITIONAL_RULES,
  examples: openuiChatExamples,
  toolExamples: TOOL_EXAMPLES,
  tools: domainToolSpecs as ToolSpec[],
  toolCalls: true,
  bindings: true,
  editMode: true,
  inlineMode: true,
  builtinFunctions: true,
}

/** Official system prompt via generateSystemPrompt / library.prompt with full PromptOptions. */
export function buildWorkbenchSystemPrompt(): string {
  return generateSystemPrompt({
    library: knownUnknownsLibrary.toSpec(),
    promptOptions: workbenchPromptOptions,
  })
}

/** Same content via library.prompt (kept for parity / inspector). */
export function buildWorkbenchLibraryPrompt(): string {
  return knownUnknownsLibrary.prompt(workbenchPromptOptions)
}
