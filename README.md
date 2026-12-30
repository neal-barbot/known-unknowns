# 探索已知的未知

面向 Vibe Coding 与软件工程实践的 **软件开发与 AI 术语词典**、**交互灵感画廊** 与 **症状反查 / 盲区雷达**。本仓库已用 [OpenUI](https://www.openui.com/docs)（`@openuidev/react-ui` + `@openuidev/react-lang`）重建为 React + TypeScript + Vite 应用。

- **在线访问（GitHub Pages）**：`https://neal-barbot.github.io/known-unknowns/`
- **词典模式**：1,356 个术语，即时搜索（`/` / `⌘K`），分类筛选，大白话 vs 专业术语横向对比，OpenUI Lang 渲染与实时编辑
- **灵感画廊**：全部词条可编辑 iframe 沙盒（34 精修 + 生成演示），框架切换与 AI 提示词复制
- **症状与盲区**：44 症状反查、6 阶段 / 30 项盲区清单（`localStorage`）、15 条 X 提示词

## 架构概览

```
src/
  components/     # 词典 / 画廊 / 症状 UI + OpenUI Lang 面板
  hooks/          # 数据加载、主题、盲区勾选
  lib/
    demo-engine.js      # 从 legacy 移植的演示生成引擎
    openui-programs.ts  # 词条 / 症状的 OpenUI Lang 程序
    search.ts           # 规范化与排序搜索
  styles/app.css  # 应用壳层样式（叠加 OpenUI tokens）
public/data/database.json   # 静态术语库（零 API Key 可用）
legacy/index.html           # 原始单文件站点，供数据同步
scripts/sync-database.mjs   # 从 legacy HTML 重新导出 JSON
```

UI 壳层使用 OpenUI `ThemeProvider`；词条卡片、对比视图与症状诊断通过 `@openuidev/react-lang` 的 `<Renderer>` 渲染 OpenUI Lang。可选 BYOK（OpenAI 兼容）生成动态视图，但词典 / 画廊 / 症状雷达完全静态运行。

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
