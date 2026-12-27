# WhyWeave Hook 扩展实现手册

English version: [hook-extension-guide.md](hook-extension-guide.md)

本手册说明如何为 WhyWeave 接入新的 AI 编程工具 Hook。内容覆盖当前 Hook 契约、扩展开发步骤，以及提交 Pull Request 前需要完成的验证。

## 1. 范围与设计边界

`whyweave-hook` 是独立的短生命周期命令行程序。AI 编程工具把它配置为命令 Hook，通过 stdin 传入一个 JSON 事件；Hook 将采集结果写入本地目录后立即返回。

接入新客户端时必须保持以下边界：

- Hook 不启动 Electron、不调用模型、不读取无关文件，也不阻塞客户端会话。
- Hook 采用尽力采集策略：采集失败要写入诊断记录，但仍需向客户端返回合法响应。
- 只允许持久化客户端事件中的白名单字段。不要保存完整转录、工具调用、环境变量或凭据。
- 仓库快照在事件发生时根据本地 Git 工作区生成，不在事后再从当前仓库状态反推。
- 客户端特有的解析逻辑放在适配器层。存储、快照和记录读取代码应消费标准化数据，不要按客户端名称分支。

## 2. 数据流

```text
客户端生命周期事件
        |
        v
stdin JSON 负载
        |
        v
hook/src/cli.ts
  解析参数、读取 stdin、调用 captureEvent、输出客户端协议要求的 stdout
        |
        v
hook/src/adapters.ts
  normalizeEvent(client, raw) 校验输入后分发
        |
        v
hook/src/clients/index.ts -> hook/src/clients/<client>.ts
  ClientAdapter.normalize() -> NormalizedInput
        |
        v
hook/src/store.ts
  captureEvent(client, raw, captureDirectory)
    - 生成基于内容的幂等键和事件 id
    - 获取锁
    - SessionStart / Stop：调用 captureWorkspaceSnapshot()
    - UserPromptSubmit：调用 inspectWorkspace() 只检查仓库元数据
    - 未知事件：生成最小事件信封并标记 partial
    - 原子写入 v1/events/<event_id>.json
        |
        v
capture/v1/
  events/<event_id>.json
  snapshots/<snapshot_id>/manifest.json
  snapshots/<snapshot_id>/tracked.patch
  snapshots/<snapshot_id>/untracked/...
  diagnostics/<diagnostic_id>.json
        |
        v
capture-reader.js -> main.js IPC -> renderer.js
```

Electron 应用通过 `capture-reader.js` 读取用户数据目录下的 `capture/v1`。渲染进程不会直接与 Hook 进程通信。

## 3. 标准 Hook 契约

所有客户端适配器都必须输出相同的标准生命周期事件和标准化字段。

### 3.1 标准事件

| 标准事件 | 采集行为 | 持久化的负载字段 |
| --- | --- | --- |
| `SessionStart` | 每个唯一 Git 仓库采集一份工作区快照。 | `session_start_reason` |
| `UserPromptSubmit` | 只检查仓库元数据，不采集文件内容。 | `user_prompt` |
| `Stop` | 每个唯一 Git 仓库采集一份工作区快照。 | `last_assistant_message` |

无法识别的事件名称仍会生成最小事件信封，并标记 `capture_state: "partial"` 与警告。如果客户端使用其他事件名称，请在适配器中映射为上述标准名称，不要让下游代码认识新的客户端专用事件名。

快照事件没有工作目录或没有可解析的 Git 仓库时，事件会标记为 `failed` 或 `partial`，并附带警告和诊断记录。声明了但不是 Git 仓库的目录不会中断采集，而是产生警告并将事件标记为 `partial`。

### 3.2 标准化输入字段

`hook/src/types.ts` 中的 `NormalizedInput` 是适配器输出契约：

| 字段 | 含义 | 说明 |
| --- | --- | --- |
| `client` | 客户端标识，同时写入 `source.client`。 | 必须加入 `Client` 联合类型。 |
| `hookEvent` | 标准事件名称。 | 支持的生命周期事件使用 `SessionStart`、`UserPromptSubmit` 或 `Stop`。 |
| `sessionId` | 客户端会话标识。 | `capture-reader.js` 用它把输入和 Stop 事件归到同一会话。 |
| `turnId` | 可选轮次标识。 | 可用时用于关联多仓库 Stop 记录。 |
| `cwd` | 主项目或工作区目录。 | 解析仓库时优先使用。 |
| `workspaceDirectories` | 客户端声明的附加工作区目录。 | 只能来自客户端实际提供的负载字段或显式会话元数据（例如 Codex 从 `transcript_path` 首行 `session_meta.payload.runtime_workspace_roots` 读取），不要从 prompt、回复或转录正文中猜测目录。 |
| `sessionStartReason` | 客户端给出的 `SessionStart` 原因。 | 只在 `SessionStart` 持久化；缺失时写 `null`。 |
| `userPrompt` | `UserPromptSubmit` 的用户输入。 | 只在 `UserPromptSubmit` 持久化。 |
| `lastAssistantMessage` | `Stop` 的最后一条助手回复。 | 只在 `Stop` 持久化。 |
| `clientVersion` | 可获得的客户端版本。 | 写入 `source.client_version`。 |

### 3.3 WhyWeave 消费的事件字段

事件 schema 当前为 `schema_version: 2`：

- `source.client`、`source.client_version`、`source.hook_event`
- `session.session_id`、`session.turn_id`
- `workspace.cwd`、`workspace.directories`、`workspace.repositories[]`（`root`、`branch`、`head_sha`、`remote_identity`、`repository_id`）
- `payload.session_start_reason`、`payload.user_prompt`、`payload.last_assistant_message`
- `snapshot_refs[]`、`capture_state`、`warnings[]`
- `event_id`、`idempotency_key`、`captured_at`

`capture-reader.js` 按标准 `hook_event` 名称、`session_id` 和可选 `turn_id` 分组记录。新增字段应保持可选并有文档说明，不能静默改变已有字段语义。

快照清单（`capture/v1/snapshots/<snapshot_id>/manifest.json`）使用 `scope: "worktree_vs_head"`，记录 `repository`、`git_status`、`tracked_patch`、`untracked_files`、`excluded_files`、`capture_state` 和 `warnings`。适配器通常不需要修改这里，因为快照只消费 `NormalizedInput.cwd` 与 `workspaceDirectories`。

### 3.4 进程 I/O 契约

- **stdin：** 一个 UTF-8 JSON 对象，最大 10 MiB。无效 JSON 或非对象负载会生成诊断记录，并向客户端返回安全响应。
- **stdout：** 必须严格符合客户端协议。Codex 期望 `{}`，Qoder 期望空 stdout。不要把诊断或日志写到 stdout。
- **stderr：** 可以输出人类可读的错误与重复事件提示。诊断内容不能包含 prompt、回复或源码。
- **退出状态：** 采集失败不能阻塞客户端；安装和卸载的参数或配置错误才以非零状态退出。
- **写入：** 事件、快照和诊断都使用原子写入。重试通过基于内容的幂等键去重。

## 4. 其他 AI 编程工具的接入评估

当前仓库已支持 `codex` 和 `qoder`。是否容易接入其他工具，主要取决于客户端是否暴露**可配置的外部命令 Hook**，以及能否提供稳定的生命周期事件。

### 4.1 判断标准

| 难度 | 客户端特征 | 主要改动范围 |
| --- | --- | --- |
| 低 | 提供命令 Hook；通过 stdin 传入 JSON；有会话开始、用户提交 prompt、回合结束等生命周期事件；配置为可合并的 JSON 文件 | 新增 `hook/src/clients/<client>.ts`、加入 `Client` 与注册表、补充 `hook-onboarding.js` 检测/安装与显示名称、增加安装指南和脱敏样本测试 |
| 中 | 有命令 Hook，但事件名称或语义不同；缺少 `turn_id`、附加工作区目录等可选字段；配置结构需要嵌套映射或有特殊权限要求 | 在适配器中做事件/字段映射，明确降级行为与已知限制；可能需要在配置写入/引导中处理客户端差异 |
| 高 / 当前不适合 | 没有稳定的外部命令 Hook；只能通过 IDE 插件、SDK 或专有协议接入；无法观察会话开始、用户输入和回合结束 | 不能只新增适配器完成，需要新的桥接进程、插件或会话文件监听方案，超出当前 Hook 架构范围 |

接入前先确认目标客户端能稳定提供：

1. 可配置的命令 Hook，且可区分会话开始、用户 prompt 提交、回合结束（或能合理映射到 `SessionStart`、`UserPromptSubmit`、`Stop`）。
2. 事件 JSON 中包含会话 id、工作目录和 prompt / 最终回复等标准化字段。
3. 可接受的 stdout / 退出码协议，且不会因 Hook 失败阻塞客户端。
4. 配置文件可以安全合并，安装和卸载不会破坏用户的无关配置。

### 4.2 候选工具初步评估

以下判断基于公开 Hook 文档和当前 `ClientAdapter` 架构，落地前仍需按目标版本的真实负载核实：

| 工具 | 结论 | 说明 |
| --- | --- | --- |
| Qoder | 已支持 | 现有适配器在 `hook/src/clients/qoder.ts`。 |
| Codex | 已支持 | 现有适配器在 `hook/src/clients/codex.ts`。 |
| Claude Code | 容易，预计低到中等改动 | 官方提供命令 Hooks、stdin JSON 负载和 `SessionStart`、`UserPromptSubmit`、`Stop` 等生命周期事件；主要工作是核对字段名、配置路径/结构和 stdout 协议后新增适配器。参考 [Hooks reference](https://code.claude.com/docs/en/hooks) 与 [Hooks guide](https://code.claude.com/docs/en/hooks-guide)。 |
| Gemini CLI | 较容易，预计低到中等改动 | 官方有 Hooks 文档和事件参考，允许在生命周期节点执行脚本或程序；需要核实事件名称、字段、配置位置以及输出协议后映射到标准事件。参考 [Gemini CLI hooks](https://geminicli.com/docs/hooks/) 与 [Hooks reference](https://geminicli.com/docs/hooks/reference/)。 |
| Cursor | 视版本而定，预计中等改动 | 已有 Hooks 能力，但不同版本的事件集合、配置格式和字段演进较快；接入前必须确认目标版本是否提供所需的会话开始/提交/结束事件及 JSON stdin 负载，不要直接照搬第三方文章字段。 |
| 只有插件 / SDK、没有命令 Hook 的工具 | 当前不适合直接接入 | 需要新增插件或 SDK 桥接，或者在客户端提供稳定会话文件后新增读取路径；不能复用现有“短生命周期命令行 + stdin JSON”模型。 |

建议优先评估 Claude Code 和 Gemini CLI，因为它们的 Hook 模型与当前标准事件最接近。每接入一个客户端，应同时提交：适配器、注册表变更、`hook-onboarding.js` 检测与安装支持、脱敏 fixture、安装指南，以及按第 7 节完成的手动验证记录。

## 5. 接入新客户端：逐步操作

仓库当前的示例客户端是 `codex` 和 `qoder`。每个客户端位于独立的 `hook/src/clients/<client>.ts` 并实现同一 `ClientAdapter` 接口；修改其中一个客户端的适配器不应影响其他客户端。

### 第 1 步：采集真实负载样本

针对每个支持的生命周期事件，检查客户端实际传给命令 Hook 的 JSON。记录字段名、事件名称大小写、可选字段，以及客户端如何解释 stdout。

加入测试样本或文档前先脱敏。重点关注：

- 客户端是否提供 `session_id`、`turn_id`、`cwd` 或附加工作区目录。
- prompt 和最终回复的字段名是否与现有客户端相同。
- 事件名是 PascalCase、snake_case，还是可以配置。
- 客户端要求空 stdout、JSON stdout，还是有特定 JSON 结构。

如果客户端没有暴露附加工作区目录，就让 `workspaceDirectories` 为空并记录限制，不要猜测路径。

### 第 2 步：加入客户端标识

修改 `hook/src/types.ts` 中的 `Client`：

```ts
export type Client = 'codex' | 'qoder' | 'newtool';
```

搜索 `hook/src/` 和 `hook-onboarding.js` 中硬编码的客户端判断与类型穷举。客户端专属文件放在 `hook/src/clients/<client>.ts`，并在 `hook/src/clients/index.ts` 的注册表中加入该适配器。

### 第 3 步：实现适配器并注册

每个客户端一个独立模块，实现 `hook/src/clients/types.ts` 中的 `ClientAdapter` 接口。`hook/src/clients/common.ts` 提供共享的字段读取、标准事件判断和命令参数工具；`hook/src/adapters.ts` 是通用入口，不需要为单个客户端修改。

适配器的职责：

- `id`、`displayName`：客户端标识与帮助/界面显示名称。
- `normalize(raw)`：把客户端特有字段名和事件名称转换成 `NormalizedInput`，白名单必须显式。
- `getNoopResponse()`：返回客户端协议要求的回退 stdout 文本。
- `configEvents`、`defaultConfigPath`、`createHookEntry`、`isManagedHookEntry`：该客户端的配置安装与受管条目识别规则。

新客户端的示意写法（`hook/src/clients/newtool.ts`）：

```ts
import path from 'node:path';
import type { NormalizedInput } from '../types';
import {
  firstText,
  firstTextArray,
  KNOWN_HOOK_EVENTS,
  MANAGED_MARKER,
} from './common';
import type { ClientAdapter, JsonObject } from './types';

function newToolEventName(raw: JsonObject): string {
  const name = firstText(raw, ['hook_event_name', 'event_name', 'event']);
  if (name === 'session_start') return 'SessionStart';
  if (name === 'user_prompt_submit') return 'UserPromptSubmit';
  if (name === 'stop') return 'Stop';
  return name?.trim() || 'Unknown';
}

function normalizeNewToolEvent(raw: JsonObject): NormalizedInput {
  const hookEvent = newToolEventName(raw);
  return {
    client: 'newtool',
    hookEvent,
    sessionId: firstText(raw, ['session_id', 'sessionId']),
    turnId: firstText(raw, ['turn_id', 'turnId']),
    cwd: firstText(raw, ['cwd', 'working_directory']),
    workspaceDirectories: firstTextArray(raw, ['workspace_dirs']),
    sessionStartReason: hookEvent === 'SessionStart' ? firstText(raw, ['source', 'reason']) : null,
    userPrompt: hookEvent === 'UserPromptSubmit' ? firstText(raw, ['prompt', 'user_prompt']) : null,
    lastAssistantMessage: hookEvent === 'Stop' ? firstText(raw, ['last_assistant_message']) : null,
    clientVersion: firstText(raw, ['client_version']),
  };
}

export const newToolAdapter: ClientAdapter = {
  id: 'newtool',
  displayName: 'NewTool',
  configEvents: KNOWN_HOOK_EVENTS,
  normalize: normalizeNewToolEvent,
  getNoopResponse: () => '',
  defaultConfigPath: (projectDirectory) => path.join(projectDirectory, '.newtool', 'hooks.json'),
  createHookEntry: (hookPath, captureDirectory) => ({
    type: 'command',
    command: hookPath,
    args: ['--client', 'newtool', '--capture-dir', captureDirectory, MANAGED_MARKER],
    timeout: 60,
  }),
  isManagedHookEntry: (value) => (
    value !== null
    && typeof value === 'object'
    && !Array.isArray(value)
    && (value as JsonObject).type === 'command'
    && Array.isArray((value as JsonObject).args)
    && ((value as JsonObject).args as unknown[]).includes(MANAGED_MARKER)
  ),
};
```

然后在 `hook/src/clients/index.ts` 中注册：

```ts
const adapters: Record<Client, ClientAdapter> = {
  codex: codexAdapter,
  qoder: qoderAdapter,
  newtool: newToolAdapter,
};
```

`normalizeEvent(client, value)` 已经由 `hook/src/adapters.ts` 统一校验输入为非数组对象后按注册表分发，无需在这里增加分支。

注意：

- 只有真实负载验证过的字段别名才能加入映射。
- 保持负载白名单：字段只能在其对应的标准事件中持久化。
- `workspaceDirectories` 只能来自客户端负载字段或显式会话元数据。例如 Codex 会在已知事件中只读取 `transcript_path` 首行 `session_meta`（上限 1 MiB）获取 `payload.runtime_workspace_roots`，读取失败时回落到 `cwd`；不得读取或持久化完整转录内容。
- 保留原始 prompt 和回复文本；作者说明由 `capture-reader.js` 解析 `### WhyWeave 作者说明` 与 `### WhyWeave Author Note` 块，不要放在适配器里解析。
- 如果客户端引入新的标准生命周期事件，需要同步修改 `KnownHookEvent`、`isKnownEvent`、`isSnapshotEvent`、`captureEvent`、`capture-reader.js` 和界面。不要只在事件文件中写入客户端专用事件名。

### 第 4 步：接入 CLI 协议

通常只需在适配器中实现 `getNoopResponse()`，无需修改 `hook/src/cli.ts`：

- `parseClient`、`listClientIds` 和 `clientHint` 由 `hook/src/clients/index.ts` 注册表驱动。
- 帮助文本使用各适配器的 `displayName`，运行/安装/卸载示例由 `listClientIds()` 生成。
- `respondNoop(client)` 调用该客户端适配器的 `getNoopResponse()`。返回 `''` 表示不写 stdout；返回 `'{}\n'` 表示输出 Codex 协议要求的 JSON。确保返回值严格匹配客户端协议。

不要把诊断文字写到 stdout。

### 第 5 步：加入安装器支持

通常无需修改共享的 `hook/src/install.ts`；它在 `adapter.configEvents` 上循环，并调用适配器方法。修改或新增客户端时，在对应客户端的 `clients/<client>.ts` 中实现：

- `configEvents` 控制写入哪些配置事件键。如果客户端配置键与标准事件名不同，在适配器中映射配置键，但事件文件中的 `hook_event` 仍保持标准名称。
- `defaultConfigPath` 返回客户端默认配置路径。
- `createHookEntry` 生成该客户端的命令条目格式（`command` + `args` 分开，或整串 shell 命令），可使用 `managedCommandArguments(client, captureDirectory)` 与 `shellQuote` 生成受管参数。
- `isManagedHookEntry` 只识别该客户端格式下包含 `--whyweave-managed-by=whyweave-hook-v1` 的条目。重新安装和卸载依靠它只识别 WhyWeave 管理的条目。
- 共享安装器会合并写入并保留无关 JSON 配置；原文件 JSON 无效时报错且不覆盖。
- 如果客户端配置有特殊权限要求，在共享写入逻辑中调整原子写入的文件模式，并在文档中说明。

条目示例：

```json
{
  "type": "command",
  "command": "/path/to/whyweave-hook",
  "args": ["--client", "newtool", "--capture-dir", "/path/to/capture", "--whyweave-managed-by=whyweave-hook-v1"],
  "timeout": 60
}
```

```json
{
  "type": "command",
  "command": "'/path/to/whyweave-hook' '--client' 'newtool' '--capture-dir' '/path/to/capture' '--whyweave-managed-by=whyweave-hook-v1'",
  "timeout": 60
}
```

整串命令格式使用 `shellQuote`，并测试包含空格、引号和 Windows 盘符的路径。

### 第 6 步：检查存储与快照边界

通常 `hook/src/store.ts` 和 `hook/src/snapshot.ts` 不需要加入客户端专用逻辑。

新增客户端字段时检查 `captureEvent`：

- `idempotencyKey(input)` 当前包含客户端、标准事件、会话 id、轮次 id、cwd、SessionStart 原因、prompt、回复和客户端版本。如果新字段应参与去重判断，需要明确加入并记录行为变化。
- 事件 id 由幂等键派生；修改幂等键会改变重试去重和事件标识。
- `captureWorkspaceSnapshot` 先解析 `cwd`，再解析 `workspaceDirectories`，去重后为每个唯一仓库写一份快照。如果客户端能提供多个目录，确认适配器完整传入标准化字段。
- 快照排除规则和大小限制属于共享快照代码，不要放到单个适配器中。
- `UserPromptSubmit` 使用 `inspectWorkspace`，只读取仓库元数据，不要改变这一点。

### 第 7 步：更新 Electron 引导与展示

更新桌面端集成：

- `hook-onboarding.js`：在 `TOOL_DEFINITIONS` 中加入 `id`、`name`、`cliNames`、`cliPaths`、`appNames` 和 `configPath`。安装时会调用 `whyweave-hook install --client <id> --capture-dir <captureDirectory> --config-path <configPath>`。
- `hook-onboarding.js`：如果该客户端有常见配置错误，在 `INSTALL_ERROR_MESSAGES` 中补充用户提示。
- `renderer.js`：在 `getClientLabel(client)` 中加入显示名称。只有界面需要专属颜色时才增加客户端标签样式类。
- `index.html` / `renderer.js`：确认引导工具列表根据检测结果渲染，而不是写死工具 id。
- `capture-reader.js`：通常不需要客户端专用改动。它把 `event.source.client` 作为客户端标识，并按标准事件名构造记录。如果新客户端缺少会话、轮次、prompt 或回复，需要检查 `listSpaceChangeRecords` 的兼容表现。

### 第 8 步：文档与打包

在 `docs/` 下新增客户端安装指南，参考现有 Codex 和 Qoder 指南。至少说明：

- 客户端从哪里读取 Hook 配置，是否需要信任项目。
- 安装和卸载命令。
- 执行 Hook 时的 stdout 要求。
- 支持的生命周期事件和已知限制（例如只暴露主目录 `cwd` 的客户端）。
- 手动验证命令与预期采集文件。

同时在 `hook/README.md` 和 `hook/README.zh-CN.md` 中加入指南链接。

所有适配器共用同一个独立 Hook 可执行文件。打包时运行：

```sh
npm install --prefix hook
npm run hook:build
npm run hook:package
```

`hook/release/whyweave-hook` 会通过 Electron Builder 的 `extraResources` 复制为 `resources/whyweave-hook/`。每个目标平台需要分别构建可执行文件。

## 6. 兼容性与隐私规则

- **只做白名单：** 新增持久化字段时，需要在 `NormalizedInput`、`WhyWeaveEvent`、`capture-reader.js` 和界面代码中显式添加。默认不要持久化完整原始负载。
- **诊断不包含敏感信息：** 诊断文件可以记录阶段、错误码、消息、客户端/事件来源、关联 id 和是否可重试，但不能包含 prompt、回复或源码。
- **遵守快照排除规则：** `.git`、依赖/构建目录、疑似密钥文件、二进制文件和大小限制属于共享行为，不要为新客户端绕过。
- **Schema 变更：** 注意保持 `schema_version` 兼容，已有事件与快照清单必须仍可读取。不可避免的破坏性结构调整需要同步更新读取代码，并在 PR 中说明迁移方式。
- **适配器版本：** 事件和诊断来源当前写入 `adapter_version: 1`。不要在未评估读取端和版本策略的情况下静默改变标准化字段语义。
- **项目空间隔离：** 只有事件中的 `workspace.repositories` 与项目空间配置的仓库匹配时，记录才会出现在该空间。附加工作区目录必须是实际解析出的仓库，不能是任意路径。

## 7. 手动验证清单

仓库已有 `npm test` 自动化测试（主要覆盖桌面端各模块），Hook 适配器改动仍至少验证以下内容：

1. `npm run hook:build` 在严格 TypeScript 下编译成功。
2. 对每个标准事件，通过以下命令输入脱敏样本：
   ```sh
   node hook/dist/cli.js --client newtool --capture-dir /tmp/whyweave-capture < event.json
   ```
   确认 stdout 严格符合客户端协议。
3. 检查 `capture/v1/events/<id>.json`，确认只包含白名单字段，以及预期的 `workspace`、`session`、`payload` 和 `capture_state`。
4. 重复执行同一事件，确认去重后不会生成第二个事件。
5. 对 `SessionStart` 和 `Stop` 检查 `capture/v1/snapshots/<id>/manifest.json`，确认仓库根目录、变更文件和警告；分别测试非 Git 目录和有效仓库。
6. 如果客户端支持附加工作区目录，用两个仓库测试，确认每个仓库各生成一份快照。
7. 输入无效 JSON 和非对象负载，确认生成诊断记录，且 stdout 仍符合客户端协议。
8. 使用包含无关配置的临时配置文件测试安装和卸载，确认无关配置保留、只删除受管条目；测试无效 JSON 时原文件不被覆盖。
9. 在真实客户端会话中验证项目信任和三个事件，确认记录出现在 WhyWeave 对应项目空间的列表和详情页中。
10. 如果有可见的界面或引导改动，使用临时 Electron 配置目录启动应用，验证检测、安装、重新安装和客户端名称展示。

## 8. 贡献者文件地图

| 区域 | 主要文件 |
| --- | --- |
| 客户端类型与事件 schema | `hook/src/types.ts` |
| 客户端负载标准化入口 | `hook/src/adapters.ts` |
| 客户端适配器接口与注册表 | `hook/src/clients/types.ts`、`hook/src/clients/index.ts`、`hook/src/clients/common.ts` |
| 各客户端适配器 | `hook/src/clients/codex.ts`、`hook/src/clients/qoder.ts` 等 |
| 进程协议与 CLI | `hook/src/cli.ts` |
| 客户端配置安装器 | `hook/src/install.ts` |
| 事件存储与幂等 | `hook/src/store.ts` |
| Git 快照与排除规则 | `hook/src/snapshot.ts` |
| 诊断记录 | `hook/src/diagnostics.ts` |
| 原子写入与锁 | `hook/src/atomic.ts` |
| 桌面端检测与安装 | `hook-onboarding.js` |
| 记录转换 | `capture-reader.js` |
| 渲染层名称与界面 | `renderer.js`、`styles.css`、`index.html` |
| 安装指南 | `docs/install-*-hook.md`、`hook/README*.md` |

提交前运行 `git status --short`，确认没有把构建产物、采集数据、凭据或本机配置目录加入变更。
