# Implementation Plan: 第三方 AI 代码意图推断（分支级 V1）

Source spec: `docs/third-party-ai-code-intent-inference-prd.md`  
设计来源：`docs/third-party-ai-code-intent-inference-tech-design.md`、`docs/decisions/0001-0007`  
任务清单：`tasks/branch-intent-todo.md`

## Overview

按技术方案实现独立 TypeScript `intent/` 工作区的分支级代码意图推断后端与最小可验证链路：分支范围 merge-base Diff、每轮 Hook 用户输入与项目资料 Markdown 证据、本地 SQLite 证据索引与路径/符号 + BM25 混合检索、证据与模型结果校验、缓存/持久化、provider 适配、IPC 与界面控制器。旧 `inference/*.js` 流程保持不动。

已确认约束：

1. 文档证据只来自项目空间“项目资料”中手动上传的 `.md` 文件，不自动扫描仓库文档；需补齐项目资料上传/列表/删除与存储。
2. Hook 用户输入只接受 `branch_exact` / `session_linked`，丢弃无法关联的输入，不使用 `time_window`。
3. 历史用户输入/对话仅自动检索筛选，数据结构与 IPC 预留 `excludedUserInputIds` / `excludedRecordIds`。
4. 复用现有 `inferences:config` 的 provider/model/API Key/连接测试。

## Architecture Decisions

- 新代码全部放在 `intent/src/**/*.ts`，通过 `intent/tsconfig.json`（主进程 CJS）和 `intent/tsconfig.renderer.json`（经典脚本）编译到 `intent/dist`。
- 分支范围与 Diff 使用独立 TS Git 客户端，不复用 `project-diff.js` 的 Diff 计算。
- 证据采集直接读取 `capture/v1/events/*.json`，确保同会话每轮 `UserPromptSubmit` 独立成块。
- 证据索引使用 `node:sqlite`，文档仅索引项目资料上传的 `.md`；注释/提交按分支范围即时生成候选。
- V1 检索为路径/符号精确匹配 + 本地 BM25，不实现向量检索。
- 模型只返回证据 ID，由服务端校验并回填摘录、校验代码引用、约束置信度上限。
- 新分支流程使用独立 `intent:*` IPC 与 `userData/intent-inferences/v1` 存储，旧流程兼容。

## Task List

### Phase 1: TypeScript 地基与分支事实层
- [x] Task 1: 建立 `intent/` TypeScript 工程、根构建脚本与共享契约
- [x] Task 2: 实现安全 Git 客户端、基线识别与 merge-base 分支范围
- [x] Task 3: 实现 Diff 构建、预算/忽略规则与变更单元提取

### Checkpoint: Foundation
- [x] `npm run intent:build` 通过
- [x] 分支范围与 Diff 单元测试通过

### Phase 2: 统一证据与本地检索
- [x] Task 4: 项目资料 Markdown 存储与上传/列表/删除服务
- [x] Task 5: 原始 Hook 事件读取、每轮用户输入与分支关联（仅 exact/session）
- [x] Task 6: Markdown/文本切块、作者说明/注释/提交证据采集
- [x] Task 7: SQLite 证据索引、中英文分词与增量更新
- [x] Task 8: 混合召回、去重排序、预算裁剪与候选证据校验

### Checkpoint: Evidence
- [x] 多轮用户输入、项目资料和跨分支丢弃测试通过
- [x] 混合检索与证据校验测试通过

### Phase 3: 推断、存储与接入
- [x] Task 9: 分支提示词、模型结果校验与置信度规则
- [x] Task 10: provider 适配、缓存键/结果存储、服务编排与取消
- [x] Task 11: `intent:*` IPC、preload 与 main.js 装配（含材料上传）
- [x] Task 12: TS renderer 控制器、页面/样式/i18n 接入

### Checkpoint: End-to-End
- [x] 单元/集成测试全部通过
- [x] Electron 手动流程与打包产物验证

## Risks and Mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| TypeScript 编译产物未随启动/测试更新 | 加载旧代码或缺失模块 | 将 `intent:build` 加入 `prestart`、`pretest` 和打包流程 |
| Hook 事件缺少分支元数据 | 部分历史输入被丢弃 | 只接受 exact/session，统计丢弃数量并展示；不猜测关联 |
| 项目资料模块原为占位 | 需要补上传/存储/UI | 最小实现项目空间隔离资料目录与 IPC，不扩大格式范围 |
| 模型伪造引用 | 结论不可信 | 只接受证据 ID，服务端回填摘录并校验代码引用/置信度 |
| 大 Diff/大文档超预算 | 请求过大或漏证据 | 确定性预算裁剪并记录引入截断/遗漏 |

## Open Questions

无阻塞实现的问题；后续若需扩展自动扫描仓库文档、更多资料格式、手动勾选证据或独立模型配置，另行评估 V2。
