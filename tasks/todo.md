# Task List: Tree-sitter WASM 代码引用与依赖索引

计划文档：`tasks/plan.md` ｜ 规格：`spec/capability-map.md` 与 `spec/SPEC-*.md`
验证约定：自动测试命令 `npm test`（映射到 `node --test tests/`，Task 1 添加该脚本）；打包检查 `npm run package:dir`。

## Phase 1: 索引基础

### Task 1: 锁定运行时与 grammar 包，构建期提取 WASM 并生成 manifest

**Description:** 确认 `tree-sitter-java`、`tree-sitter-javascript`、`tree-sitter-python` 的 WASM 供给方式，精确锁定 `web-tree-sitter` 与三个 grammar 包版本；编写准备脚本提取选定 WASM 到 `assets/tree-sitter/` 并生成含版本/哈希/来源/许可证的 `grammar-manifest.json`；提供更新脚本；添加 `manifest.js` 加载与校验；添加 `npm test` 和 grammar 脚本入口。

**Acceptance criteria:**
- [ ] 依赖以精确版本锁定，若某 grammar 包缺少可用 WASM 则停下报告而不是静默回退
- [ ] `npm run grammars:prepare` 产出运行时 WASM、三个 grammar WASM 与 manifest，缺失/哈希不符/加载冒烟失败时非零退出
- [ ] `npm run grammars:update` 更新指定包版本并重新生成 manifest，输出旧新版本
- [ ] manifest 能读出运行时与每个 grammar 的确切版本、扩展名、哈希、来源、license

**Verification:**
- [ ] `npm run grammars:prepare` 成功且生成文件齐全
- [ ] `node --test tests/assets/` 通过
- [ ] 手动检查 `assets/tree-sitter/grammar-manifest.json` 字段完整

**Dependencies:** None

**Files likely touched:**
- `package.json`
- `scripts/prepare-grammars.js`
- `scripts/update-grammars.js`
- `code-index/assets/manifest.js`
- `tests/assets/manifest.test.js`

**Estimated scope:** Medium

### Task 2: 提供开发/打包统一的资源解析器并接入打包文件清单

**Description:** 实现 `resolver.js`，在开发启动与打包应用中解析 `assets/tree-sitter/` 资源绝对路径并可读取为字节；把 `code-index/**` 加入 Electron Builder `build.files`，排除测试与规格文件，保证 Worker 与模块进入安装包。

**Acceptance criteria:**
- [ ] 开发环境与打包目录环境均能通过同一接口读取 manifest 与 WASM 字节
- [ ] 缺失资源时报错信息包含缺失文件名
- [ ] `build.files` 包含 `code-index/**`，`tests/**`、`spec/**`、`tasks/**` 不进入安装包

**Verification:**
- [ ] `node --test tests/assets/resolver.test.js` 通过
- [ ] `npm run package:dir` 后检查 `resources/app.asar` 或解包内容含 `code-index/` 与 `assets/tree-sitter/`

**Dependencies:** Task 1

**Files likely touched:**
- `code-index/assets/resolver.js`
- `tests/assets/resolver.test.js`
- `package.json`
- `scripts/package-platform.js`

**Estimated scope:** Small

### Task 3: 建立目录库与单仓库索引库 schema、仓库身份与基础读写

**Description:** 实现 SQLite 连接封装、迁移执行（`PRAGMA user_version`）、目录库 `repository_cache` 与仓库库 `files/scopes/symbols/reference_sites/reference_bindings/reference_candidates/index_state` 建表及唯一约束；由规范化真实根路径稳定派生 `repo_id`；提供事务辅助、WAL/外键/busy_timeout 设置、索引状态读写与最后访问时间更新接口。

**Acceptance criteria:**
- [ ] 目录库与仓库库初始化幂等，重复打开不破坏数据
- [ ] 关键唯一约束与设计文档 5.2 一致，仓库库不含项目空间表
- [ ] 相同目录名不同路径仓库获得不同 `repo_id`，同一路径稳定得到同一 `repo_id`
- [ ] 事务失败回滚；目录库记录索引路径、大小、状态、最近访问与索引时间

**Verification:**
- [ ] `node --test tests/store/` 通过
- [ ] 临时目录重复打开并检查 `PRAGMA user_version` 与表结构

**Dependencies:** None

**Files likely touched:**
- `code-index/store/migrations.js`
- `code-index/store/repository.js`
- `code-index/store/catalog.js`
- `tests/store/schema.test.js`
- `tests/store/catalog.test.js`

**Estimated scope:** Medium

### Task 4: 实现缓存容量统计与 LRU/闲置淘汰

**Description:** 实现容量统计（含 `-wal`、`-shm`）、按 `last_accessed_at` 的 LRU 回收与闲置期淘汰；跳过活动/正在索引仓库；淘汰时关闭连接并删除 `index.sqlite` 及 sidecar，目录库标记 `evicted` 且保留身份与访问元数据；提供显式访问入口更新 `last_accessed_at`。

**Acceptance criteria:**
- [ ] 超预算按最久未使用淘汰非活动仓库直至回到预算内；单个活动仓库超预算时保留
- [ ] 超过闲置天数可淘汰；活动仓库不被淘汰
- [ ] 淘汰删除索引文件及 `-wal`/`-shm`，状态变 `evicted`，再次访问可重新创建空库
- [ ] 状态轮询不更新 `last_accessed_at`，显式访问入口才更新

**Verification:**
- [ ] `node --test tests/store/eviction.test.js` 通过
- [ ] 检查临时目录淘汰后无索引及 sidecar 残留

**Dependencies:** Task 3

**Files likely touched:**
- `code-index/store/eviction.js`
- `code-index/store/catalog.js`
- `tests/store/eviction.test.js`

**Estimated scope:** Small

### Task 5: 实现 Parser Worker 协议与 JavaScript 适配器

**Description:** 实现 Worker 入口与主进程客户端：初始化 `web-tree-sitter` 运行时（接收主进程传入的 WASM 字节）、按扩展名懒加载 grammar 并缓存 grammar/parser/query、解析后释放语法树；定义请求/响应协议（相对路径、语言、文本 → 归一化事实或 `parse_error`/`unsupported`）；实现 JavaScript 适配器输出声明、作用域、引用点与结构关系，排除注释/字符串/声明名。

**Acceptance criteria:**
- [ ] 首次请求才创建 Worker；同一语言 grammar 只加载一次；返回内容可结构化克隆
- [ ] JavaScript 样例输出声明、作用域树、read/write/call/import/extends/implements/type_use 引用点与范围
- [ ] 注释、字符串、声明节点名不产生普通引用；语法错误返回 `parse_error`，未知扩展名返回 `unsupported`
- [ ] Worker 不访问文件系统，资源从主进程传入

**Verification:**
- [ ] `node --test tests/parser/worker.test.js` 通过
- [ ] 手动解析含遮蔽、类继承、导入、调用的大样例并抽查范围

**Dependencies:** Task 1, Task 2

**Files likely touched:**
- `code-index/parser/worker.js`
- `code-index/parser/worker-client.js`
- `code-index/parser/adapters/index.js`
- `code-index/parser/adapters/javascript.js`
- `tests/parser/worker.test.js`

**Estimated scope:** Medium

### Task 6: 增加 Java 适配器

**Description:** 实现 Java Tree-sitter 查询适配器，归一化类/接口/方法/字段声明、作用域、引用点与 import/extends/implements/type_use/call 关系。

**Acceptance criteria:**
- [ ] Java 样例产生类、接口、方法、字段声明及对应作用域
- [ ] import、extends、implements、方法调用与类型使用角色正确
- [ ] 注释与字符串中的标识符不计入引用

**Verification:**
- [ ] `node --test tests/parser/java.test.js` 通过

**Dependencies:** Task 5

**Files likely touched:**
- `code-index/parser/adapters/java.js`
- `tests/parser/java.test.js`

**Estimated scope:** Small

### Task 7: 增加 Python 适配器

**Description:** 实现 Python Tree-sitter 查询适配器，归一化类/函数/变量声明、作用域、引用点与 import/call/继承关系。

**Acceptance criteria:**
- [ ] Python 样例产生类、函数、参数与局部作用域声明
- [ ] import/from import、调用、类型标注与继承关系角色正确
- [ ] 注释、字符串与 docstring 中的名字不计入引用

**Verification:**
- [ ] `node --test tests/parser/python.test.js` 通过

**Dependencies:** Task 5

**Files likely touched:**
- `code-index/parser/adapters/python.js`
- `tests/parser/python.test.js`

**Estimated scope:** Small

#### Checkpoint: A（Tasks 1-7）
- [ ] `npm test` 全部通过
- [ ] `npm run grammars:prepare` 成功，资源文件与 manifest 齐全
- [ ] 三语言样例在 Worker 中解析成功，语法错误/不支持状态正确
- [ ] `npm run package:dir` 产物含 `code-index/` 与 `assets/tree-sitter/`
- [ ] 人工复核基础层后再继续

### Task 8: 实现忽略规则与仓库文件枚举（含上限与截断标记）

**Description:** 实现默认排除（`.git`、依赖目录、构建产物）与 `.gitignore` 合并规则；枚举仓库文件并识别语言扩展名，统计单文件大小/文件数上限与截断标志；不访问仓库外路径。

**Acceptance criteria:**
- [ ] 符合 `.gitignore` 与默认排除的路径不进入扫描列表
- [ ] 超单文件大小/文件数上限被跳过或截断并给出明确标志（暂定 1 MB、20,000）
- [ ] 符号链接与越界路径不跟随
- [ ] 枚举结果包含相对路径、大小、mtime 与语言或 `unsupported`

**Verification:**
- [ ] `node --test tests/scan/ignore.test.js tests/scan/walker.test.js` 通过

**Dependencies:** Task 3

**Files likely touched:**
- `code-index/scan/ignore.js`
- `code-index/scan/walker.js`
- `tests/scan/ignore.test.js`
- `tests/scan/walker.test.js`

**Estimated scope:** Small

### Task 9: 实现单文件事务重建与语法事实持久化

**Description:** 实现扫描器单文件处理：主进程读取文本、计算 SHA-256、判定内容哈希与解析器/grammar/绑定器版本是否需重建（mtime/size 仅预筛）；单文件事务内删除旧作用域/符号/引用事实并写入 Worker 返回的新事实，更新 `files` 与相关行；解析失败/不支持仍记录文件状态。

**Acceptance criteria:**
- [ ] 未变化且版本一致的文件不重新解析；mtime/size 相同但内容变化仍重建
- [ ] 重建在单事务内完成，失败回滚并保留旧事实
- [ ] `files` 记录 SHA-256、大小、mtime、语言、grammar 版本与解析状态
- [ ] 不保存完整源码

**Verification:**
- [ ] `node --test tests/scan/scanner.test.js` 通过（单文件部分）

**Dependencies:** Task 4, Task 5, Task 8

**Files likely touched:**
- `code-index/scan/scanner.js`
- `tests/scan/scanner.test.js`

**Estimated scope:** Medium

### Task 10: 实现完整扫描代次清理、索引状态、进度与取消

**Description:** 编排单仓库全量扫描：记录扫描代次与 `index_state`（状态、进度、最后成功时间、截断/错误信息）；仅在完整成功后按代次删除未出现旧文件，`partial`/`truncated`/失败不删除旧行；支持进度回调和取消且取消后状态一致。

**Acceptance criteria:**
- [ ] 完整扫描删除已消失文件记录；截断/失败/取消扫描保留旧记录并标记状态
- [ ] 进度报告包含扫描阶段与已处理/总数等可展示信息
- [ ] 扫描分片执行，不长时间阻塞事件循环
- [ ] `index_state` 记录扫描代次、版本哈希与最近成功时间

**Verification:**
- [ ] `node --test tests/scan/scanner.test.js` 通过（全量/取消/截断部分）

**Dependencies:** Task 9

**Files likely touched:**
- `code-index/scan/scanner.js`
- `tests/scan/scanner.test.js`

**Estimated scope:** Medium

### Task 11: 实现词法作用域绑定、候选/未解析状态写入与全仓绑定入口

**Description:** 实现 `symbol-binder` 的最小闭环：按词法作用域把引用点绑定到最近可见声明（含参数、局部变量、当前类型内声明与遮蔽），写入 `reference_bindings`（状态、解析方法、置信等级）与 `reference_candidates`；声明本身不作为引用点；提供基于已缓存语法的全仓绑定入口，供后续跨文件规则扩展。

**Acceptance criteria:**
- [ ] 局部变量/参数遮蔽外部同名符号时绑定到最近可见声明
- [ ] 无可靠目标标记 `unresolved`，不支持语言为 `unsupported`，解析方法记录为 `lexical_scope` 等
- [ ] 声明节点不计入引用；实现待解析/失效绑定重绑定流程
- [ ] 绑定只使用当前仓库数据库中的事实

**Verification:**
- [ ] `node --test tests/binder/lexical.test.js` 通过

**Dependencies:** Task 3, Task 9

**Files likely touched:**
- `code-index/binder/binder.js`
- `code-index/binder/lexical.js`
- `code-index/binder/candidates.js`
- `tests/binder/lexical.test.js`

**Estimated scope:** Medium

### Task 12: 实现 `IndexService` 与引用/符号查询层

**Description:** 实现 `IndexService`：按仓库管理扫描、绑定与数据库连接，写操作串行化，懒启动 Worker，提供索引状态/启动/刷新入口与访问时间更新；实现查询层：文件声明列表、已解析引用计数（只统计 `resolved`）、引用位置、候选列表、符号查找。确保项目空间状态只做汇总。

**Acceptance criteria:**
- [ ] 精确计数只统计 `status = 'resolved'` 且绑定到目标符号的引用点，候选单独查询
- [ ] 声明列表可按文件返回类/方法等符号及其计数
- [ ] 同一仓库并发查询与写入安全；重复启动不重复扫描
- [ ] 只有显式打开仓库或关系查询更新 `last_accessed_at`

**Verification:**
- [ ] `node --test tests/service.test.js tests/queries.test.js` 通过

**Dependencies:** Task 10, Task 11

**Files likely touched:**
- `code-index/service.js`
- `code-index/queries.js`
- `tests/service.test.js`
- `tests/queries.test.js`

**Estimated scope:** Medium

### Task 13: 接入索引 IPC 通道与 preload 暴露

**Description:** 注册索引 IPC 通道并做参数校验（仓库/空间与相对路径），在 `preload.js` 的 `whyWeave` 上追加索引状态、启动/刷新/取消、声明计数、引用位置、候选与调用/依赖查询接口；主进程入口接入 `IndexService` 生命周期；可选状态更新事件。

**Acceptance criteria:**
- [ ] preload 暴露设计文档第 9 节所需接口，renderer 不接触数据库与文件系统
- [ ] 非法或仓库外路径被拒绝，错误返回结构可被界面识别
- [ ] 应用退出时关闭数据库与 Worker，写操作保持串行
- [ ] 空状态（未索引）返回明确状态而非异常

**Verification:**
- [ ] `node --test tests/ipc/ipc.test.js` 通过（参数校验与空状态路由逻辑）
- [ ] `npm start` 手动调用接口返回合理结果

**Dependencies:** Task 12

**Files likely touched:**
- `code-index/ipc.js`
- `preload.js`
- `main.js`
- `tests/ipc/ipc.test.js`

**Estimated scope:** Medium

### Task 14: 阅读器展示声明引用计数、索引状态与进度

**Description:** 在阅读器中增加当前文件声明列表（类/方法/函数等），显示已解析引用计数与候选数量；对未索引、索引中进度、不完整/截断、解析失败、grammar 不支持状态做明确展示；未接入语言不显示为零引用。

**Acceptance criteria:**
- [ ] 打开已索引文件时声明列表展示类/方法等及已解析引用计数
- [ ] 未索引/不支持语言显示对应状态而非 0；索引中显示进度；不完整状态有提示
- [ ] 普通文件阅读不触发 Worker 初始化；轮询状态不刷新 LRU 时间
- [ ] 界面无新增前端依赖

**Verification:**
- [ ] 手动：`npm start` 打开样例仓库，检查声明计数、四种状态与进度显示
- [ ] 可抽离纯函数经 `node --test` 覆盖

**Dependencies:** Task 13

**Files likely touched:**
- `renderer.js`
- `index.html`
- `styles.css`

**Estimated scope:** Medium

### Task 15: 阅读器右键菜单与引用列表面板（含跳转打开）

**Description:** 为声明列表项和编辑器内声明位置提供右键菜单“查找引用”，打开引用列表面板：已解析引用与可能候选分组展示，候选可展开原因与解析状态，未解析/不支持单独呈现；点击条目按仓库相对路径与行号通过现有阅读器打开并定位。

**Acceptance criteria:**
- [ ] 右键声明位置可打开引用列表，列出引用文件与位置
- [ ] 候选分组展开显示原因；未解析/不支持单独呈现且不混入精确计数
- [ ] 点击引用位置打开对应文件并定位行
- [ ] 引用预览在打开时读取，不来自索引存储的源码

**Verification:**
- [ ] 手动：`npm start` 在样例仓库走通右键 → 列表 → 跳转；检查候选分组
- [ ] 手动：无索引/不支持文件右键行为合理（提示而非空白）

**Dependencies:** Task 14

**Files likely touched:**
- `renderer.js`
- `index.html`
- `styles.css`

**Estimated scope:** Medium

#### Checkpoint: B（Tasks 8-15）
- [ ] `npm test` 全部通过
- [ ] `npm start` 打开样例仓库完成首次后台索引，Java/JavaScript/Python 声明显示已解析计数
- [ ] 右键菜单打开引用列表并跳转定位；候选/未解析/不完整状态可见
- [ ] 普通阅读不启动 Worker；状态轮询不改变 LRU 访问时间
- [ ] 人工复核阶段一端到端效果后再继续

## Phase 2: 符号绑定与调用关系

### Task 16: 实现 import/别名/导出与仓库内模块路径解析

**Description:** 实现模块解析器：解析显式 import/from import、别名、export/重导出及仓库内相对/项目模块路径，将导入引用绑定到目标文件或目标符号；跨仓库导入标记为外部/未解析；歧义保留候选。接入绑定优先级第二步。

**Acceptance criteria:**
- [ ] JS/Java/Python 的显式导入与别名能解析到同仓库目标符号
- [ ] 重导出/export 链可跟进，相对模块路径规范化正确
- [ ] 跨仓库导入不解析到另一个仓库，标为外部或 `unresolved`
- [ ] 解析方法记录 `import_path`

**Verification:**
- [ ] `node --test tests/binder/modules.test.js` 通过

**Dependencies:** Task 11

**Files likely touched:**
- `code-index/binder/modules.js`
- `code-index/binder/binder.js`
- `tests/binder/modules.test.js`

**Estimated scope:** Medium

### Task 17: 实现静态类型、方法调用、继承与实现关系绑定

**Description:** 基于接收者静态类型、方法签名、继承/实现线索解析调用与类型使用；接口调用保留接口方法作为静态目标；仍有多目标时生成候选及原因；解析方法记录 `static_type`；输出可供调用层级查询的 `call` 关系。

**Acceptance criteria:**
- [ ] 接收者类型/签名明确的跨文件调用与类型使用可解析到目标符号
- [ ] 继承/实现引用点角色正确且关系可查询
- [ ] 接口调用目标为接口方法，不推断实现类
- [ ] 多兼容目标进入候选且不增加精确计数

**Verification:**
- [ ] `node --test tests/binder/types.test.js` 通过

**Dependencies:** Task 16

**Files likely touched:**
- `code-index/binder/types.js`
- `code-index/binder/binder.js`
- `tests/binder/types.test.js`

**Estimated scope:** Medium

### Task 18: 补齐调用层级、类型依赖边与候选查询接口

**Description:** 在查询层与 IPC 中补齐：按 `role = 'call'` 过滤的调用方/被调用方（同一调用方到同一目标汇总次数）、按 `extends`/`implements`/`type_use` 的类型依赖边、符号候选引用列表与解析原因；保持单仓库范围。

**Acceptance criteria:**
- [ ] 调用方/被调用方方向正确，重复调用可汇总次数
- [ ] 类型依赖边可读取继承、实现与类型使用目标
- [ ] 候选引用查询返回原因、解析状态与来源位置
- [ ] 查询不跨仓库合并

**Verification:**
- [ ] `node --test tests/queries.test.js` 通过（调用层级/依赖/候选部分）
- [ ] 手动通过 preload 方法确认返回结构

**Dependencies:** Task 12, Task 17

**Files likely touched:**
- `code-index/queries.js`
- `code-index/ipc.js`
- `preload.js`
- `tests/queries.test.js`

**Estimated scope:** Medium

### Task 19: 建立语言能力表并补齐三语言的结构关系提取

**Description:** 为 Java/JavaScript/Python 定义能力表（声明类别、作用域、引用角色、导入与类型关系支持范围），补齐适配器缺失的结构关系提取，使绑定器可依据能力表判断支持状态并在界面/状态中反映不支持能力。

**Acceptance criteria:**
- [ ] 能力表列出三语言明确支持的声明、角色与关系，未支持的显式标注
- [ ] 三语言适配器按能力表输出所需结构关系并通过样例验证
- [ ] 不支持能力不会被错误标成已解析
- [ ] 后续新增语言有统一适配器与能力表入口

**Verification:**
- [ ] `node --test tests/parser/capabilities.test.js tests/parser/` 全部通过
- [ ] 人工抽查三语言样例输出与能力表一致

**Dependencies:** Task 6, Task 7, Task 16, Task 17

**Files likely touched:**
- `code-index/parser/adapters/capabilities.js`
- `code-index/parser/adapters/java.js`
- `code-index/parser/adapters/javascript.js`
- `code-index/parser/adapters/python.js`
- `tests/parser/capabilities.test.js`

**Estimated scope:** Medium

#### Checkpoint: C（Tasks 16-19）
- [ ] 同名不同作用域的标识符不被合并为已解析引用
- [ ] 歧义关系进入候选列表，不增加目标符号精确引用计数
- [ ] 接口调用保留接口方法；跨仓库导入不解析到另一仓库
- [ ] 调用方/被调用方与类型依赖边查询结果方向与内容正确
- [ ] `npm test` 全部通过；人工复核阶段二验收后再继续

## Phase 3: 增量与体验

### Task 20: 实现文件变化监听、防抖与扫描协调

**Description:** 为已索引/打开仓库建立文件监听（递归可用时用 `fs.watch`，否则退化周期校验），忽略规则与扫描一致；防抖合并变化路径并生成变化类型（新增/修改/删除）交给增量处理，避免监听事件触发全量扫描。

**Acceptance criteria:**
- [ ] 新增/修改/删除文件产生去抖后的变化集合，忽略路径不触发处理
- [ ] 非递归平台退化为周期校验且不报错
- [ ] 关闭仓库或退出应用时释放监听
- [ ] 后台监听事件不更新 `last_accessed_at`

**Verification:**
- [ ] `node --test tests/maintenance/watcher.test.js` 通过
- [ ] 手动：`npm start` 修改样例文件观察索引更新

**Dependencies:** Task 10, Task 12

**Files likely touched:**
- `code-index/maintenance/watcher.js`
- `tests/maintenance/watcher.test.js`

**Estimated scope:** Small

### Task 21: 实现单文件增量重解析与同仓库重新绑定

**Description:** 接收变化文件集合：校验哈希与版本，仅重建变化文件语法事实；随后基于已缓存语法事实在同一仓库重新绑定受影响引用（首版全仓重新绑定，不重新解析未变化文件）；删除文件的记录与绑定清理。

**Acceptance criteria:**
- [ ] 修改/新增文件只重新解析该文件，未变化文件不重新解析
- [ ] 符号定义变化后同仓库其他文件引用目标随之更新
- [ ] 删除文件的符号/引用记录被清理且相关绑定失效
- [ ] 绑定失败/待解析项状态一致，不保留指向已删除符号的已解析绑定

**Verification:**
- [ ] `node --test tests/maintenance/incremental.test.js` 通过

**Dependencies:** Task 17, Task 20

**Files likely touched:**
- `code-index/maintenance/incremental.js`
- `code-index/service.js`
- `tests/maintenance/incremental.test.js`

**Estimated scope:** Medium

### Task 22: 空间重开时的哈希校验与遗漏变化补齐

**Description:** 打开项目空间或重新访问仓库时校验文件哈希（可复用 mtime/size 预筛），发现监听遗漏的新增/修改/删除并补建索引；完整校验成功后更新扫描代次，异常时保留旧状态并提示。

**Acceptance criteria:**
- [ ] 监听遗漏的文件变化在空间重开时被发现并补建
- [ ] 未变化文件不触发完整重解析
- [ ] 校验中断/失败保留旧索引并标记状态
- [ ] 不影响项目空间其他仓库

**Verification:**
- [ ] `node --test tests/maintenance/incremental.test.js` 通过（重开校验部分）
- [ ] 手动：`npm start` 停掉监听场景下修改文件后重开空间观察补齐

**Dependencies:** Task 21

**Files likely touched:**
- `code-index/maintenance/incremental.js`
- `code-index/service.js`
- `tests/maintenance/incremental.test.js`

**Estimated scope:** Small

### Task 23: 补齐取消/重试与失败/截断/grammar 状态界面

**Description:** 打通界面与服务的任务控制：索引进度、取消、失败/截断、文件解析失败与 grammar 不兼容原因展示，支持重试；状态事件或刷新策略保证界面更新但不刷新 LRU 时间。

**Acceptance criteria:**
- [ ] 界面可看到进度并取消进行中的索引任务，取消后可重试
- [ ] 截断、失败、不支持的 grammar 在索引状态中有可读原因
- [ ] 阅读器在索引不完整时仍可打开文件
- [ ] 界面状态刷新不触发额外语法解析或 `last_accessed_at` 更新

**Verification:**
- [ ] 手动：`npm start` 对大样例仓库启动扫描 → 取消 → 重试，检查状态展示
- [ ] `node --test tests/service.test.js` 通过（取消/重试状态机部分）

**Dependencies:** Task 13, Task 15, Task 21

**Files likely touched:**
- `code-index/service.js`
- `renderer.js`
- `index.html`
- `styles.css`
- `tests/service.test.js`

**Estimated scope:** Medium

### Task 24: 实现 Worker 空闲回收与活动仓库的淘汰协调

**Description:** 实现按仓库/空闲时间的 Worker 回收以释放语言模块；在 LRU 淘汰前停止对应 Worker、检查点并关闭 SQLite 连接；标记当前打开、正在索引或有未完成任务的仓库为活动项不参与淘汰，空闲后运行清理；再次访问 `evicted` 仓库自动重建并显示进度。

**Acceptance criteria:**
- [ ] 空闲 Worker 按阈值回收，活动任务不受影响
- [ ] 淘汰流程先停 Worker/检查点/关连接，再删索引及 sidecar；不删源码或空间元数据
- [ ] 活动或正在索引的仓库不被淘汰；单活动仓库超预算时保留并空闲清理
- [ ] 访问已淘汰仓库时自动重建索引并显示进度

**Verification:**
- [ ] `node --test tests/maintenance/worker-pool.test.js tests/store/eviction.test.js` 通过
- [ ] 手动：`npm start` 触发多个仓库淘汰与重建检查状态

**Dependencies:** Task 4, Task 5, Task 12, Task 21

**Files likely touched:**
- `code-index/maintenance/worker-pool.js`
- `code-index/service.js`
- `tests/maintenance/worker-pool.test.js`

**Estimated scope:** Medium

### Task 25: 性能校准默认值、打包应用验证与文档更新

**Description:** 用代表性样例仓库实测缓存容量、闲置天数、单文件大小、文件数上限、重绑定耗时与查询延迟，调整暂定默认值；检查关键查询走索引；在 `npm run package:dir` 的打包应用中逐个加载 grammar 解析样例并手动走通索引→计数→右键引用列表→跳转；更新 README/docs 使用说明与已知限制。

**Acceptance criteria:**
- [ ] 默认容量/闲置期/扫描上限经实测确定并写入配置与文档
- [ ] 引用计数、引用位置、调用层级查询使用索引而非全表扫描
- [ ] 打包应用内三个 grammar 均可加载解析样例，无网络下载
- [ ] 设计文档第 11 节验收标准逐条核对通过，文档说明用法与限制

**Verification:**
- [ ] `npm test` 全部通过
- [ ] `npm run grammars:prepare` 与 `npm run package:dir` 通过
- [ ] 手动在打包应用中完成样例仓库端到端检查并留存 UI 截图

**Dependencies:** Task 1, Task 24

**Files likely touched:**
- `code-index/store/eviction.js`
- `package.json`
- `README.md`
- `docs/tree-sitter-code-index-design.md`

**Estimated scope:** Medium

#### Checkpoint: D（Tasks 20-25）
- [ ] 设计文档第 11 节全部验收标准满足
- [ ] 达到容量预算或闲置期限后 LRU 清理删除非活动仓库索引及 sidecar，下次访问自动重建并显示进度
- [ ] 活动/正在索引仓库不被淘汰；清理不删除源码或空间元数据
- [ ] `npm test`、`npm run grammars:prepare`、`npm run package:dir` 全部通过
- [ ] 准备 PR 说明、手动验证步骤与 UI 截图
