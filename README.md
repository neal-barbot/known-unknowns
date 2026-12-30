# 探索已知的未知

面向 Vibe Coding 与软件工程实践的 **软件开发与 AI 术语词典**、**交互灵感画廊**、**症状反查 / 盲区雷达**，以及原生 **AI 工作台（OpenUI）**。本仓库基于 [OpenUI](https://www.openui.com/docs) 1.4.3（`@openuidev/react-ui` + `@openuidev/react-lang` + `@openuidev/lang-core`）重建为 React + TypeScript + Vite 应用。

- **在线访问（GitHub Pages）**：`https://neal-barbot.github.io/known-unknowns/`
- **词典模式**：1,356 个术语，即时搜索（`/` / `⌘K`），分类 / 主题 / 来源筛选，领域组件 `TermCompareCard` + `LiveSandbox` + `PromptBuilder`
- **灵感画廊**：全部词条可编辑 iframe 沙盒（34 精修 + 生成演示），框架切换与 AI 提示词复制
- **症状与盲区**：44 症状反查、6 阶段 / 30 项盲区清单（`localStorage`）、15 条 X 提示词
- **AI 工作台（OpenUI）**：`$variables` · `Query()` · `Mutation()` · `@ToAssistant` 闭环；内置预设零 API Key，BYOK 时流式生成 / editMode 增量编辑

## 架构概览

```
src/
  openui/
    library.ts          # openuiChatLibrary.extend · 领域组件库（模块级单例）
    components/         # TermCompareCard / LiveSandbox / SymptomCard / RadarChecklist / PromptBuilder
    tools.ts            # ToolSpec（search_terms / get_term / … / toggle_radar_item）
    tool-provider.ts    # 本地 toolProvider（database.json + localStorage）
    prompt.ts           # generateSystemPrompt + 完整 PromptOptions
    presets.ts          # 工作台内置 OpenUI Lang 预设
  components/
    workbench/          # AI 工作台 UI + inspector（System Prompt / Lang）
    dictionary|gallery|radar/
  lib/
    demo-engine.js      # 演示生成引擎（LiveSandbox 复用）
    openui-programs.ts  # 词典/症状静态 OpenUI Lang 程序
public/data/database.json
legacy/index.html
scripts/sync-database.mjs
```

常规筛选、框架切换、盲区勾选、术语切换由 OpenUI 反应式运行时在本地执行（零 LLM）。仅在需要新的智能综合 / UI 生成时，才通过 BYOK 调用模型。

## 本地开发

```bash
npm install
npm run dev
```

构建与预览（GitHub Pages 的 `base` 为 `/known-unknowns/`）：

```bash
npm run build
npm run preview
```

## 数据同步

日常若先更新 `legacy/index.html` 中的 `<script id="database">`，执行：

```bash
npm run sync:data
```

会把 JSON 写回 `public/data/database.json`（含全部 entries / liveDemo / vibeSymptoms / vibeStages / xPrompts 等）。

## 部署

推送到 `main` 后，`.github/workflows/deploy.yml` 使用官方 Pages Actions（`configure-pages` / `upload-pages-artifact` / `deploy-pages`）构建并发布。仓库 Settings → Pages 需选择 **GitHub Actions** 作为 source。
