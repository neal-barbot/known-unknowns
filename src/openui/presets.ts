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
    title: '术语对比与实时沙盒',
    summary: '搜索术语、左右对比，并复制可直接粘贴给 AI 的提示词',
    program: `root = Card([header, picker, termCard, sandbox, promptCard, askRow])
header = CardHeader("术语对比与实时沙盒", "本地数据 · 即时筛选 · 可复制提示词")
$termId = "throttle"
$framework = "React"
$runKey = 0
$q = ""
search = Query("search_terms", {query: $q, limit: 12}, {rows: [], total: 0})
picker = TermPicker($termId, $q, search.rows)
term = Query("get_term", {id: $termId}, {en: "", zh: "", cat: "", brief: "", detail: "", example: "", contrast: "", effectCompare: {plainAsk: "", plainResult: "", proAsk: "", proResult: ""}, related: [], sources: []})
termCard = TermCompareCard(@FormatTermTitle(term.en, term.zh, term.abbr), term.cat, term.brief, term.effectCompare.plainAsk, term.effectCompare.plainResult, term.effectCompare.proAsk, term.effectCompare.proResult, term.detail, null, term.contrast)
sandbox = LiveSandbox($termId, null, null, "左侧大白话场景 · 右侧专业实现", false, $runKey)
promptCard = PromptBuilder($termId, $framework, "可复制 AI 提示词")
askRow = Buttons([Button("复制教学提示词", @CopyText("请基于当前术语写一版大白话 vs 专业术语的对比教学卡片，并给出可交互演示建议。"), "primary")])`,
  },
  {
    id: 'symptom-desk',
    title: 'Vibe Coding 症状诊断台',
    summary: '按关键词与分类筛选症状，查看原因与修复提示词',
    program: `root = Card([header, filters, tip, grid, ask])
header = CardHeader("Vibe Coding 症状诊断台", "按分类与关键词即时筛选，全部本地运行")
$cat = "全部"
$q = ""
qField = FormControl("关键词", Input("q", "页面卡顿 / 掉帧 / 竞态…", "text", null, $q))
catField = FormControl("分类", Select("cat", [SelectItem("全部", "全部"), SelectItem("页面卡顿与性能", "页面卡顿与性能"), SelectItem("交互与布局坑", "交互与布局坑"), SelectItem("接口与并发", "接口与并发"), SelectItem("数据库与缓存", "数据库与缓存"), SelectItem("安全与上线", "安全与上线"), SelectItem("AI 协作跑偏", "AI 协作跑偏")], null, null, $cat))
filters = Form("symFilters", Buttons([]), [qField, catField])
symptoms = Query("list_symptoms", {category: $cat, query: $q}, {rows: []})
tip = Callout("info", "本地运行", "修改关键词或分类会自动刷新结果，无需联网。")
grid = SymptomList(symptoms.rows)
ask = Buttons([Button("复制排查清单提示", @CopyText("请根据当前症状过滤结果，生成一份分步骤排查清单，并标注优先修复项。"), "primary")])`,
  },
  {
    id: 'radar-audit',
    title: '上线前盲区自检台',
    summary: '六阶段盲区清单，进度自动保存在本机',
    program: `root = Card([header, board, actions])
header = CardHeader("上线前盲区自检台", "勾选进度保存在本机，可随时继续")
$itemId = ""
radar = Query("get_stage_radar", {}, {stages: [], checkedCount: 0, totalCount: 30, progress: 0})
toggleMut = Mutation("toggle_radar_item", {itemId: $itemId})
resetMut = Mutation("reset_radar", {})
board = RadarBoard(radar.stages, radar.checkedCount, radar.totalCount, radar.progress)
actions = Buttons([Button("清空全部勾选", Action([@Run(resetMut), @Run(radar)]), "secondary"), Button("复制未勾选盲区总结提示", @CopyText("请根据当前盲区雷达勾选进度，总结尚未勾选的高风险项并给出修复优先序。"), "primary")])`,
  },
]

export function getPreset(id: string): WorkbenchPreset | undefined {
  return WORKBENCH_PRESETS.find((p) => p.id === id)
}
