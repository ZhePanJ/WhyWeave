# Implementation Plan: Tree-sitter WASM 代码引用与依赖索引

Source spec: `spec/capability-map.md`、`spec/SPEC-index-store.md`、`spec/SPEC-grammar-assets.md`、`spec/SPEC-parser-worker.md`、`spec/SPEC-repo-scanner.md`、`spec/SPEC-symbol-binder.md`、`spec/SPEC-index-query-ipc.md`、`spec/SPEC-reader-index-ui.md`、`spec/SPEC-incremental-indexing.md`
设计来源：`docs/tree-sitter-code-index-design.md`
任务清单：`tasks/todo.md`

## Overview

为 WhyWeave 增加本地代码引用与依赖索引：构建期打包 Tree-sitter 运行时与 Java/JavaScript/Python grammar WASM；主进程用 `node:sqlite` 管理按仓库隔离的索引数据库；Parser Worker 按需加载 grammar 并输出归一化语法事实；扫描器与绑定器生成可解释的引用/调用/依赖关系；阅读器提供最小界面（声明引用计数、右键菜单打开引用列表）；最后补齐文件监听、增量重绑定、Worker 回收与 LRU 淘汰。实现按垂直切片推进，每个阶段结束后系统保持可运行、可手动验证。

## Architecture Decisions

- **SQLite 驱动用 Electron 内置 `node:sqlite`**：Electron 45 内置 Node 24.23.0 已实测可用，无原生依赖与 ABI 重编译负担；写入由 `IndexService` 串行、事务短小，重解析在 Worker 中。
- **测试用 `node:test`**：零新依赖；纯 Node 逻辑写自动化测试，UI/打包走手动清单。
- **Grammar 按语言独立包精确锁定**：`web-tree-sitter` 与 `tree-sitter-java/javascript/python` 锁定版本；构建脚本提取 WASM 并生成带版本/哈希/来源/许可证的 manifest，更新脚本产出可追踪的版本变化。
- **单仓库隔离**：每个仓库一个 `index.sqlite`；`repo_id` 由规范化真实根路径派生；项目空间只归组，不参与解析、不合并图查询。
- **主进程掌握文件访问**：Worker 仅接收相对路径和文本以及主进程读取的 WASM 字节，不自行读文件。
- **数据结构沿用设计文档 5.2**：`files`、`scopes`、`symbols`、`reference_sites`、`reference_bindings`、`reference_candidates`、`index_state` 与目录库 `repository_cache`。
- **绑定优先级固定**：词法作用域 → import/模块路径 → 静态类型线索 → 候选/未解析；仅 `resolved` 计入精确计数。
- **模块布局**：`code-index/` 下按 `store/ assets/ parser/ scan/ binder/ maintenance/` 拆分，测试放 `tests/` 对应子目录，构建脚本放 `scripts/`，资源产物放 `assets/tree-sitter/`。

## Dependency Graph

```text
T1 语法资产管线 ─ T2 资源解析/打包
        └───────────────┐
T3 存储 schema ─ T4 LRU 淘汰
        │               │
T8 扫描忽略/枚举         │
        │               ▼
T9 单文件重建 ─ T10 全量代次/进度/取消
        │
T11 词法绑定 ─ T16 模块解析 ─ T17 静态类型/调用/继承
        │                         │
T12 Service/查询 ─ T13 IPC/preload │
        │                         │
T14 阅读器计数 UI ─ T15 右键引用列表 │
                                  │
T20 监听 ─ T21 增量重绑定 ─ T22 重开哈希校验
                     │
                     ├─ T24 Worker 回收与淘汰协调
                     └─ T23 取消/重试/失败 UI
T18 调用层级/依赖查询（依赖 T12、T17）
T19 语言能力表（依赖 T6、T7、T16、T17）
T1 + T24 → T25 性能校准与打包验证
T5 Worker+JS ─ T6 Java ─ T7 Python（依赖 T1、T2）
```

## Task List

### Phase 1: 索引基础（垂直切片，Tasks 1-15）

- [x] Task 1: 锁定运行时与 grammar 包，构建期提取 WASM 并生成 manifest
- [x] Task 2: 提供开发/打包统一的资源解析器并接入打包文件清单
- [x] Task 3: 建立目录库与单仓库索引库 schema、仓库身份与基础读写
- [x] Task 4: 实现缓存容量统计与 LRU/闲置淘汰
- [x] Task 5: 实现 Parser Worker 协议与 JavaScript 适配器
- [x] Task 6: 增加 Java 适配器
- [x] Task 7: 增加 Python 适配器

#### Checkpoint A: 基础层就绪（Tasks 1-7）
- [ ] `npm test` 全部通过
- [ ] `npm run grammars:prepare` 成功且打包资源齐全
- [ ] 三种语言样例在 Worker 中解析出事实，语法错误/不支持状态正确
- [ ] 人工复核基础层后再继续

- [x] Task 8: 实现忽略规则与仓库文件枚举（含上限与截断标记）
- [x] Task 9: 实现单文件事务重建与语法事实持久化
- [x] Task 10: 实现完整扫描代次清理、索引状态、进度与取消
- [x] Task 11: 实现词法作用域绑定、候选/未解析状态写入与全仓绑定入口
- [x] Task 12: 实现 `IndexService` 与引用/符号查询层
- [x] Task 13: 接入索引 IPC 通道与 preload 暴露
- [x] Task 14: 阅读器展示声明引用计数、索引状态与进度
- [x] Task 15: 阅读器右键菜单与引用列表面板（含跳转打开）

#### Checkpoint B: 阶段一端到端（Tasks 8-15）
- [ ] `npm test` 全部通过
- [ ] `npm start` 打开样例仓库可索引 Java/JavaScript/Python，声明显示已解析计数
- [ ] 右键打开引用列表并点击定位文件行；候选/未解析/不完整状态可见
- [ ] 普通阅读不启动 Worker；状态轮询不改变 LRU 访问时间
- [ ] 人工复核阶段一验收后再继续

### Phase 2: 符号绑定与调用关系（Tasks 16-19）

- [x] Task 16: 实现 import/别名/导出与仓库内模块路径解析
- [x] Task 17: 实现静态类型、方法调用、继承与实现关系绑定
- [x] Task 18: 补齐调用层级、类型依赖边与候选查询接口
- [x] Task 19: 建立语言能力表并补齐三语言的结构关系提取

#### Checkpoint C: 阶段二验收（Tasks 16-19）
- [ ] 同名不同作用域不合并；歧义进入候选且不计入精确计数
- [ ] 接口调用保留接口方法；跨仓库导入不解析到其他仓库
- [ ] 调用方/被调用方与依赖边查询方向正确
- [ ] 人工复核阶段二验收后再继续

### Phase 3: 增量与体验（Tasks 20-25）

- [x] Task 20: 实现文件变化监听、防抖与扫描协调
- [x] Task 21: 实现单文件增量重解析与同仓库重新绑定
- [x] Task 22: 空间重开时的哈希校验与遗漏变化补齐
- [x] Task 23: 补齐取消/重试与失败/截断/grammar 状态界面
- [x] Task 24: 实现 Worker 空闲回收与活动仓库的淘汰协调
- [ ] Task 25: 性能校准默认值、打包应用验证与文档更新

#### Checkpoint D: 完成（Tasks 20-25）
- [ ] 设计文档第 11 节全部验收标准满足
- [ ] 删除/过期索引 LRU 清理后可自动重建并显示进度
- [ ] `npm test`、`npm run grammars:prepare`、`npm run package:dir` 通过
- [ ] 打包后的 Electron 应用内加载全部 grammar 解析样例并手动验证 UI
- [ ] 准备 PR 说明与 UI 截图

## Parallelization Opportunities

- 可并行：Task 1（grammar-assets）与 Task 3（index-store 基础）无共享代码；Task 6、Task 7 两个语言适配器在 Task 5 完成后可并行。
- 必须顺序：Task 3 → 4 → 9 → 10 → 11 → 12 → 13 → 14 → 15 主链路；Task 11 → 16 → 17 绑定链路；Task 20 → 21 → 22 增量链路。
- 需协调：Task 13 IPC 契约与 Task 14/15 界面；Task 19 能力表与三语言适配器。

## Risks and Mitigations

| 风险 | 影响 | 缓解 |
|---|---|---|
| 某些 grammar npm 包不自带预编译 WASM | 高 | Task 1 首先验证三包内容与版本兼容；若缺失停下确认替代包或构建工具链（Ask first） |
| `node:sqlite` 同步 API 阻塞主进程 | 中 | 写入串行且事务短小；扫描与解析在 Worker；只在导入/查询时同步访问；实测后决定是否批量持久化 |
| 打包后资源路径或 Worker 文件缺失 | 高 | Task 2 接入 `build.files` 与统一 resolver；Checkpoint D 在 `package:dir` 应用内逐 grammar 冒烟 |
| 三语言查询规则复杂、语法节点差异大 | 中 | 每语言独立适配器与样例测试；Task 19 用能力表明确支持范围 |
| 文件监听跨平台不可靠（尤其 Linux 无递归 watch） | 中 | 监听仅作标记变化，空间重开哈希校验兜底；非递归平台退化周期校验 |
| 全仓重绑定在大仓库性能不足 | 中 | 首版全仓绑定，Task 25 实测后决定是否引入按导出名收缩范围 |
| 索引数据库体积/旧数据残留 | 中 | 按仓库分库 + LRU 文件级淘汰；完整扫描才按代次清理 |
| 绑定误判导致引用计数错误 | 高 | 歧义必须进入候选，仅 `resolved` 计数；验收明确同名不同作用域、接口调用、跨仓库场景 |

## Open Questions

- 三个 grammar 包是否自带可用于 `web-tree-sitter` 的 WASM，及与锁定运行时版本的兼容矩阵（Task 1 首项验证）。
- 容量、闲置期、单文件大小与扫描文件数的最终默认值（暂定 512 MB、30 天、1 MB、20,000；Task 25 校准）。
- 阅读器声明列表的承载位置（侧边大纲或编辑器内联徽标）与是否需要独立状态推送事件（Task 14/15 按现有 UI 结构定）。
- 非递归监听平台的周期校验间隔与 Worker 空闲回收阈值（Task 20/24 实测确定）。
