export type WorkbenchPreset = {
  id: string
  title: string
  summary: string
  program: string
}

/**
 * Built-in OpenUI Lang workbench presets — run locally via Renderer + toolProvider
 * with zero API key.
 */
export const WORKBENCH_PRESETS: WorkbenchPreset[] = [
  {
    id: 'term-sandbox',
    title: '术语深度对比与实时沙盒',
    summary: '$termId + Query(get_term) + TermCompareCard / LiveSandbox / PromptBuilder（$framework）',
    program: `root = Card([header, filters, termCard, sandbox, promptCard, askRow])
header = CardHeader("术语深度对比与实时沙盒", "本地 Query · $variables · 零 LLM")
$termId = "throttle"
$framework = "React"
$runKey = 0
$q = ""
filters = Form("filters", Buttons([searchHint]), [qField, termField, fwField])
searchHint = Button("刷新检索", Action([@Run(search)]), "secondary")
qField = FormControl("搜索", Input("q", "关键词…", "text", null, $q))
search = Query("search_terms", {query: $q, limit: 12}, {rows: [], total: 0})
termField = FormControl("当前术语 id", Input("termId", "throttle", "text", null, $termId))
fwField = FormControl("框架", Select("framework", [SelectItem("HTML/CSS/JS", "HTML/CSS/JS"), SelectItem("React", "React"), SelectItem("Vue", "Vue")], null, null, $framework))
term = Query("get_term", {id: $termId}, {en: "", zh: "", cat: "", brief: "", detail: "", example: "", contrast: "", effectCompare: {plainAsk: "", plainResult: "", proAsk: "", proResult: ""}, related: [], sources: []})
termCard = TermCompareCard(@FormatTermTitle(term.en, term.zh, term.abbr), term.cat, term.brief, term.effectCompare.plainAsk, term.effectCompare.plainResult, term.effectCompare.proAsk, term.effectCompare.proResult, term.detail, term.example, term.contrast)
sandbox = LiveSandbox($termId, null, null, "左侧大白话场景 · 右侧专业实现", true, $runKey)
promptCard = PromptBuilder($termId, $framework, "可复制 AI 提示词")
askRow = Buttons([Button("请基于当前术语再生成一版教学卡片", @ToAssistant("请基于当前 $termId 术语，用 TermCompareCard 重新组织一版更适合教学的对比卡片", {termId: $termId, framework: $framework}), "primary"), Button("重新运行沙盒", Action([@Set($runKey, $runKey + 1)]), "secondary")])`,
  },
  {
    id: 'symptom-desk',
    title: 'Vibe Coding 症状诊断台',
    summary: '$cat / $q + Query(list_symptoms) + SymptomCard，筛选全程本地执行',
    program: `root = Card([header, filters, tip, grid, ask])
header = CardHeader("Vibe Coding 症状诊断台", "list_symptoms · 本地过滤")
$cat = "全部"
$q = ""
filters = Form("symFilters", null, [qField, catField])
qField = FormControl("关键词", Input("q", "页面卡顿 / 掉帧 / 竞态…", "text", null, $q))
catField = FormControl("分类", Select("cat", [SelectItem("全部", "全部"), SelectItem("页面卡顿与性能", "页面卡顿与性能"), SelectItem("交互与布局坑", "交互与布局坑"), SelectItem("接口与并发", "接口与并发"), SelectItem("数据库与缓存", "数据库与缓存"), SelectItem("安全与上线", "安全与上线"), SelectItem("AI 协作跑偏", "AI 协作跑偏")], null, null, $cat))
symptoms = Query("list_symptoms", {category: $cat, query: $q}, {rows: []})
tip = Callout("info", "本地运行", "修改关键词或分类会自动重新 Query，不会调用 LLM。")
grid = SymptomCard(symptoms.rows[0].symptom, symptoms.rows[0].cat, symptoms.rows[0].why, symptoms.rows[0].fixPrompt)
ask = Buttons([Button("根据症状生成排查清单", @ToAssistant("根据当前症状过滤结果，生成一份分步骤排查清单 UI", {category: $cat, query: $q}), "primary")])`,
  },
  {
    id: 'radar-audit',
    title: '上线前盲区自检台',
    summary: 'Query(get_stage_radar) + Mutation(toggle/reset) + RadarChecklist · 状态写入 localStorage',
    program: `root = Card([header, progress, stage0, stage1, actions])
header = CardHeader("上线前盲区自检台", "Mutation + localStorage 持久化")
$itemId = ""
radar = Query("get_stage_radar", {}, {stages: [{title: "", when: "", auditPrompt: "", items: []}, {title: "", when: "", auditPrompt: "", items: []}], checkedCount: 0, totalCount: 30, progress: 0})
toggleMut = Mutation("toggle_radar_item", {itemId: $itemId})
resetMut = Mutation("reset_radar", {})
progress = TextContent("进度 " + radar.checkedCount + "/" + radar.totalCount + " · " + radar.progress + "%", "large-heavy")
stage0 = RadarChecklist("" + radar.stages[0].title, "" + radar.stages[0].when, radar.stages[0].items, "" + radar.stages[0].auditPrompt, radar.checkedCount + "/" + radar.totalCount)
stage1 = RadarChecklist("" + radar.stages[1].title, "" + radar.stages[1].when, radar.stages[1].items, "" + radar.stages[1].auditPrompt)
actions = Buttons([Button("清空全部勾选", Action([@Run(resetMut), @Run(radar)]), "secondary"), Button("请总结我还没勾的盲区", @ToAssistant("根据当前盲区雷达勾选进度，总结尚未勾选的高风险项并给出修复优先序", {progress: radar.progress}), "primary")])`,
  },
]

export function getPreset(id: string): WorkbenchPreset | undefined {
  return WORKBENCH_PRESETS.find((p) => p.id === id)
}
