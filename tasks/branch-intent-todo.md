# Task List: 第三方 AI 代码意图推断（分支级 V1）

关联计划：`tasks/branch-intent-plan.md`

## Task 1: 建立 `intent/` TypeScript 工程、构建脚本与共享契约
- [x] 新增 `intent/tsconfig.json`、`intent/tsconfig.renderer.json` 与 `intent/src/shared/contracts.d.ts`
- [x] 根 `package.json` 增加 `intent:build`、`intent:typecheck`，并接入 `prestart`、`pretest` 与打包脚本
- [x] 打包 `build.files` 包含 `intent/dist/**`，`.gitignore` 忽略 `intent/dist/`
- [x] 验证：`npm run intent:build` 通过

## Task 2: 安全 Git 客户端与分支范围
- [x] 新增 `intent/src/main/git/git-client.ts`：`execFile` 封装、超时、缓冲区、abort 和错误分类
- [x] 新增 `intent/src/main/git/branch-scope.ts`：`origin/HEAD` → `main` → `master` → 用户指定，merge-base、状态和用户指定基线校验
- [x] 覆盖 detached/no-base/no-changes/非 Git 仓库，支持多仓库作用域
- [x] 验证：`tests/intent/branch-scope.test.js` 通过

## Task 3: Diff 构建、预算与变更单元
- [x] 新增 `intent/src/main/git/diff-builder.ts`：name-status 解析、hunk 解析、未提交/未跟踪可选项、忽略规则、字符/文件预算与工作区指纹
- [x] 新增 `intent/src/main/git/change-units.ts`：hunk/符号/关键词提取，代码索引不可用时降级
- [x] 验证：`tests/intent/diff-builder.test.js`、`change-units.test.js` 通过

## Task 4: 项目资料 Markdown 存储
- [x] 新增 `intent/src/main/materials/store.ts`：项目空间隔离目录、`.md` 扩展名校验、复制/保存内容、内容哈希、列表、删除、路径越界保护
- [x] 新增 `intent/src/main/evidence/source-reader.ts`：读取上传资料并生成来源元数据
- [x] 覆盖非法扩展名、路径穿越、删除清理
- [x] 验证：`tests/intent/materials.test.js` 通过

## Task 5: 原始 Hook 事件与每轮用户输入
- [x] 新增 `intent/src/main/capture/event-reader.ts`：读取 `capture/v1/events/*.json`，兼容事件基础校验、排序和 source 哈希
- [x] 新增 `intent/src/main/evidence/user-input.ts`：每个 `UserPromptSubmit` 独立证据，保留 event_id/session/turn/roundIndex/原文分段
- [x] 新增 `intent/src/main/capture/association.ts`：`branch_exact`（分支名或 head_sha 祖先）+ `session_linked`（同 session/turn 的 Stop 事件），无关联丢弃并统计
- [x] 新增 `intent/src/main/capture/author-notes.ts`：提取 `whyweave_author_note`
- [x] 验证：`tests/intent/user-input.test.js` 覆盖同会话多轮 + 单 Stop、detached/无分支、跨分支丢弃

## Task 6: 切块与补充证据
- [x] 新增 `intent/src/main/evidence/markdown-chunker.ts`：标题层级、围栏代码块跳过、段落/长段切分、行号与哈希
- [x] 新增 `intent/src/main/evidence/text-chunker.ts`：长文本分段与哈希
- [x] 新增 `intent/src/main/evidence/comments.ts`、`commits.ts`：变更附近注释和 `mergeBase..HEAD` 提交证据
- [x] 验证：`tests/intent/chunkers.test.js`、`evidence-collectors.test.js` 通过

## Task 7: 本地 SQLite 证据索引
- [x] 新增 `intent/src/main/index/schema.ts`、`store.ts`、`tokenizer.ts`、`indexer.ts`
- [x] 实现 content_hash 增量更新/删除、来源与 chunk/terms 表、项目资料和事件源索引
- [x] 中文 2-gram + 英文/标识符分词，版本变更可触发清理
- [x] 验证：`tests/intent/evidence-index.test.js` 通过

## Task 8: 混合检索与候选证据校验
- [x] 新增 `intent/src/main/retrieval/query-builder.ts`、`bm25.ts`、`hybrid.ts`
- [x] 新增 `intent/src/main/validation/evidence-validator.ts`、`intent/src/main/safety/path-guard.ts`
- [x] 实现路径/符号精确匹配 + BM25、去重、排序、来源/字符预算、统计；命中必须校验来源、路径、行号/轮次与摘录
- [x] 支持 `excludedUserInputIds` / `excludedRecordIds` 预留过滤字段
- [x] 验证：`tests/intent/hybrid-retrieval.test.js` 通过

## Checkpoint: Evidence
- [x] `npm test` 中所有新增 `tests/intent/*` 通过
- [x] 证据统计包含 discarded/unassociated 与截断信息

## Task 9: 提示词与结果校验
- [x] 新增 `intent/src/main/prompt/branch-inference.ts`（`branch-infer-v1`）
- [x] 新增 `intent/src/main/validation/result-validator.ts`、`secret-scan.ts`
- [x] 实现证据 ID 白名单/回填、代码引用范围、basis/support/confidence 一致性、置信度上限、冲突与截断规则
- [x] 验证：`tests/intent/prompt-validator.test.js` 通过

## Task 10: Provider 适配、存储与服务编排
- [x] 新增 `intent/src/main/provider/legacy-adapter.ts` 适配现有 `inference/provider.js`
- [x] 新增 `intent/src/main/storage/cache-key.ts`、`result-store.ts`、`preview-cache.ts`
- [x] 新增 `intent/src/main/service.ts`、`intent/src/main/bootstrap.ts`：预览（不调用模型）/确认令牌/generate/cancel/stale 状态机/单作用域串行
- [x] 验证：`tests/intent/service.test.js` 通过（fake provider，覆盖 stale/取消/失败保留旧结果）

## Task 11: IPC、preload 与 main 装配
- [x] 新增 `intent/src/main/ipc.ts` 注册 `intent:*`、材料列表/上传/删除通道
- [x] `preload.js` 增加新白名单方法；`main.js` 装配项目空间解析、资料选择对话框、provider 适配和通知
- [x] 复用 `inferences:config:*`；旧 `inferences:*` 不变
- [x] 验证：`node --check`、`npm test`、启动应用加载模块无报错

## Task 12: Renderer TS 控制器与界面接入
- [x] 新增 `intent/src/renderer/branch-intent-ui.ts` 编译经典脚本并接入 `index.html`
- [x] 在项目资料入口提供 `.md` 上传/列表/删除；在变更理解入口提供分支范围、确认弹窗、结果/证据/定位/重新生成/取消/stale 状态
- [x] 补充 `styles.css` 与 `i18n.js` 中英文文案
- [x] 验证：真实 Electron 手动验证；`npm run package:dir` 检查产物

## Task 13: 最终验证与文档同步
- [x] 补齐实现与文档差异（PRD/技术方案/ADR）
- [x] `npm test`、`npm run intent:typecheck`、`npm run intent:build` 全部通过
- [x] 手动验证多轮用户输入、项目资料上传/删除、无证据 `inference`、缓存失效
