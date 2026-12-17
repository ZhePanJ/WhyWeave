# 能力地图：Tree-sitter WASM 代码引用与依赖索引

> 来源：`docs/tree-sitter-code-index-design.md`（设计提案，尚未实现）
> 状态：草案，待确认
> 整理日期：2026-12-16

## 模块划分

| 模块 id | 职责 | 依赖 |
|---|---|---|
| `index-store` | 目录库 `catalog.sqlite` 与单仓库 `index.sqlite` 的 schema、迁移版本、仓库身份（规范化根路径 → `repo_id`）、`index_state`、连接管理、容量与闲置 LRU 淘汰（含 sidecar 统计、`evicted` 标记） | — |
| `grammar-assets` | 构建期从锁定依赖中提取 `web-tree-sitter.wasm` 与选定 grammar WASM，生成 `grammar-manifest.json`，校验文件齐全与版本兼容，提供统一的 asset resolver，开发与打包路径一致 | — |
| `parser-worker` | 懒启动 Parser Worker；按需加载运行时与 grammar 并缓存；按语言适配器把语法树归一化为声明、作用域、引用点、结构关系（import/call/extends/implements/type_use）；返回可序列化事实 | `grammar-assets` |
| `repo-scanner` | 仓库文件枚举与忽略规则（`.gitignore`、`.git`、依赖目录、构建产物）、主进程路径校验与读取、SHA-256 与解析器/grammar 版本判定、单文件事务替换、首次全量扫描代次与 `partial`/`truncated` 状态、进度上报 | `index-store`、`parser-worker` |
| `symbol-binder` | 单仓库内绑定：词法作用域 → import/模块路径 → 静态类型线索；输出 `resolved`/`ambiguous`/`unresolved`/`unsupported`、解析方法与候选；仅 `resolved` 计入精确引用数；从 `call` 引用点组织调用层级 | `index-store`、`repo-scanner` |
| `index-query-ipc` | 主进程 `IndexService` 与 preload 暴露的最小 IPC：索引状态（当前仓库/空间汇总）、引用计数、引用位置、调用方/被调用方、依赖边与候选、刷新与取消任务 | `index-store`、`repo-scanner`、`symbol-binder` |
| `reader-index-ui` | 代码阅读器界面：已解析引用数、可能候选（含原因）、未解析/不支持、索引不完整状态；点击结果按仓库相对路径和行号打开文件 | `index-query-ipc` |
| `incremental-indexing` | 文件监听标记变化、空间重开时哈希校验、单文件增量重解析与受影响引用重绑定、Worker 回收 | `symbol-binder`、`repo-scanner` |

## 依赖方向与构建顺序

```text
index-store ─────────────┐
                         ├─→ repo-scanner ─→ symbol-binder ─→ index-query-ipc ─→ reader-index-ui
grammar-assets ─→ parser-worker ─┘                 │
                                                   └─→ incremental-indexing
```

构建顺序：`index-store`、`grammar-assets`（可并行）→ `parser-worker` → `repo-scanner` → `symbol-binder` → `index-query-ipc` → `reader-index-ui`；`incremental-indexing` 在 `symbol-binder` 之后可与 `index-query-ipc`/`reader-index-ui` 并行。

## 与设计文档阶段的对应

- 阶段一（索引基础）：`index-store`、`grammar-assets`、`parser-worker`、`repo-scanner`、`symbol-binder` 的最小闭包（单文件词法绑定，不跨文件时明确显示候选/未解析）
- 阶段二（符号绑定与调用关系）：`symbol-binder` 的跨文件 import / 静态类型 / 调用 / 继承实现，以及新增语言适配器
- 阶段三（增量与体验）：`incremental-indexing` 与 `reader-index-ui` 的进度、失败/截断、取消重试

## 已确认决策

1. 规格范围：阶段一至阶段三全部纳入本计划，各模块规格均为 V1。
2. 首批语言：Java、JavaScript、Python。
3. SQLite 驱动：使用 Electron 45 内置 Node 24 自带的 `node:sqlite`（`DatabaseSync`）。已在本机 Electron 运行时验证可用，无需原生编译与 Electron ABI 重编译。
4. 测试方式：引入 Node 内置 `node:test` + `node:assert/strict`，零新增依赖；UI 与打包产物使用手动验证清单。
5. Grammar 来源：按语言单独引入 npm 包并精确锁定版本；构建脚本提取 WASM 并生成 manifest，提供更新脚本和版本产出。
6. 阶段一包含阅读器最小界面：文件中类/方法等声明的引用计数，以及右键菜单打开引用列表。

## 未决事项（在对应模块规格中标注）

- 容量上限、闲置天数、单文件大小和文件数默认值：先给暂定值，实测后校准。
- 各语言 grammar 包是否直接提供预编译 WASM 及其版本兼容矩阵：实现开始时验证并锁定。
