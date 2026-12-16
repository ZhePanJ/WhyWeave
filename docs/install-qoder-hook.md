# Qoder Hook 安装指南（WhyWeave v0.1）

本指南一步步说明如何把 `whyweave-hook` 安装到本机稳定路径，并让 Qoder（IDE 与 CLI）把 `SessionStart`、`UserPromptSubmit`、`Stop` 三个生命周期事件写入本机收集目录。

Hook 只做采集和落盘：不启动 WhyWeave 窗口、不调用模型、不阻塞会话。

- 适用平台：macOS / Linux / Windows（示例以 macOS 为主，其他平台见各步骤的说明）
- 构建环境需要 Node.js（建议 20+）与 npm；打包出的可执行文件运行时不依赖 Node
- 运行 Hook 需要系统中有 Git（用于仓库快照）
- Qoder IDE 和 Qoder CLI 共用项目级 Hook 配置，安装一次即可同时覆盖两者

> 下文默认：
> - WhyWeave 源码目录：`/path/to/WhyWeave`（替换成你的实际路径）
> - 你的 Git 项目目录：`$PROJECT`（Hook 配置是按项目安装的）
> - 收集目录：`$HOME/Library/Application Support/WhyWeave/capture`

---

## 步骤 1：准备 `whyweave-hook` 可执行文件

任选一种方式。

### 方式 A：从已安装的 WhyWeave 应用复制（推荐）

```sh
mkdir -p "$HOME/.local/bin"
cp "/Applications/WhyWeave.app/Contents/Resources/whyweave-hook/whyweave-hook" "$HOME/.local/bin/whyweave-hook"
chmod +x "$HOME/.local/bin/whyweave-hook"
```

### 方式 B：从源码构建

```sh
cd /path/to/WhyWeave
npm install --prefix hook
npm run hook:build
npm run hook:package
```

`hook:package` 会在 `hook/release/whyweave-hook` 生成自带运行时的独立可执行文件，然后复制到稳定路径：

```sh
mkdir -p "$HOME/.local/bin"
cp hook/release/whyweave-hook "$HOME/.local/bin/whyweave-hook"
chmod +x "$HOME/.local/bin/whyweave-hook"
```

说明：

- `hook:package` 依赖 `@yao-pkg/pkg`，首次执行可能下载对应平台的 Node 运行时，需要网络。
- 需要为每个目标平台分别打包；Windows 上产物为 `whyweave-hook.exe`。
- 不要直接把 `hook/release/` 或 `hook/dist/` 构建目录当作 Hook 路径，重新构建会覆盖或移动它们。先复制到稳定路径。

### 验证可执行文件

```sh
"$HOME/.local/bin/whyweave-hook" --help
```

能看到 `WhyWeave Hook v0.1` 和用法说明即成功。

---

## 步骤 2：准备收集目录

Hook 会把事件写到 `--capture-dir` 下的 `v1/` 子目录。首次写入会自动创建目录，但建议先手动建好并确认可写：

```sh
CAPTURE_DIR="$HOME/Library/Application Support/WhyWeave/capture"
mkdir -p "$CAPTURE_DIR"
```

其他平台参考（以 Electron 用户数据目录约定为准）：

- Windows：`%APPDATA%\WhyWeave\capture`
- Linux：`~/.config/WhyWeave/capture`

> 所有客户端（Codex/Qoder）建议使用同一个收集目录，后续 WhyWeave 统一导入。

---

## 步骤 3：安装 Qoder Hook

在你要采集的项目根目录执行：

```sh
cd "$PROJECT"

"$HOME/.local/bin/whyweave-hook" install \
  --client qoder \
  --capture-dir "$HOME/Library/Application Support/WhyWeave/capture" \
  --project-dir "$PWD"
```

参数说明：

- `--client qoder`：选择 Qoder 适配器
- `--hook-path`（可选）：覆盖写入配置的可执行文件路径；默认注册当前运行的 `whyweave-hook`
- `--capture-dir`：收集目录的绝对路径
- `--project-dir`：要安装 Hook 的项目目录（默认当前目录）
- 可选 `--config-path <path>`：自定义配置文件位置，见下方说明

配置文件位置：

| 用途 | 文件 | 说明 |
| --- | --- | --- |
| 默认（仅本机） | `.qoder/settings.local.json` | 只影响当前用户，建议不提交到版本库 |
| 团队共享 | `.qoder/settings.json` | 传给团队时使用：`--config-path .qoder/settings.json` |

预期输出类似：

```text
Installed or updated qoder hooks in /path/to/project/.qoder/settings.local.json
Trust this project in the client, then trigger each configured event and check the capture directory.
```

说明：

- 安装器只合并写入，不会覆盖配置文件中其他无关设置。
- 如果现有 JSON 非法，安装器会报错并保留原文件，不会破坏配置。
- 重复执行会显示 `Already installed`，不会产生重复条目。

---

## 步骤 4：检查写入的配置

```sh
cat "$PROJECT/.qoder/settings.local.json"
```

写入的结构形如（路径以你本机为准）：

```json
{
  "hooks": {
    "SessionStart": [
      {
        "hooks": [
          {
            "type": "command",
            "command": "/Users/you/.local/bin/whyweave-hook",
            "args": [
              "--client",
              "qoder",
              "--capture-dir",
              "/Users/you/Library/Application Support/WhyWeave/capture",
              "--whyweave-managed-by=whyweave-hook-v1"
            ],
            "timeout": 60
          }
        ]
      }
    ],
    "UserPromptSubmit": [
      {
        "hooks": [
          {
            "type": "command",
            "command": "/Users/you/.local/bin/whyweave-hook",
            "args": [
              "--client",
              "qoder",
              "--capture-dir",
              "/Users/you/Library/Application Support/WhyWeave/capture",
              "--whyweave-managed-by=whyweave-hook-v1"
            ],
            "timeout": 60
          }
        ]
      }
    ],
    "Stop": [
      {
        "hooks": [
          {
            "type": "command",
            "command": "/Users/you/.local/bin/whyweave-hook",
            "args": [
              "--client",
              "qoder",
              "--capture-dir",
              "/Users/you/Library/Application Support/WhyWeave/capture",
              "--whyweave-managed-by=whyweave-hook-v1"
            ],
            "timeout": 60
          }
        ]
      }
    ]
  }
}
```

关键点：

- 三个事件都必须存在：`SessionStart`、`UserPromptSubmit`、`Stop`
- Qoder 使用 `command` + `args` 分开配置，和 Codex 的整串 `command` 不同
- `args` 里带有 `--whyweave-managed-by=whyweave-hook-v1`，这是卸载时识别 WhyWeave 条目的标记，不要删除
- `timeout` 为 60 秒
- 路径含空格时不需要手动加引号，`args` 会按参数原样传递

---

## 步骤 5：在 Qoder 中信任项目 Hook

Qoder 要求信任项目/Hook 配置后才会执行：

1. 用 Qoder IDE 打开 `$PROJECT`（使用 Qoder CLI 时在 `$PROJECT` 目录启动）。
2. 按客户端提示信任该项目及其 Hook 配置。
3. 在 Qoder 的 Hook/状态界面确认 `SessionStart`、`UserPromptSubmit`、`Stop` 已加载。
4. 只看到配置文件不代表运行时已加载或执行成功，务必确认 Hook 运行状态。

官方文档：

- Qoder IDE Hooks：<https://docs.qoder.com/qoder/hooks>
- Qoder CLI Hooks：<https://docs.qoder.com/cli/hooks>
- Qoder CLI Hooks Reference：<https://docs.qoder.com/cli/hooks-reference>

---

## 步骤 6：验证采集是否成功

### 6.1 手动喂一个事件（建议先做）

```sh
cd "$PROJECT"

printf '%s' "{\"hook_event_name\":\"SessionStart\",\"session_id\":\"manual-qoder-test\",\"cwd\":\"$PWD\"}" \
  | "$HOME/.local/bin/whyweave-hook" --client qoder --capture-dir "$HOME/Library/Application Support/WhyWeave/capture"
```

预期：stdout **没有任何输出**，退出码为 0（Qoder 协议要求成功时保持 stdout 为空）。如果出现报错文字，检查路径与参数。

然后检查事件文件：

```sh
ls -la "$HOME/Library/Application Support/WhyWeave/capture/v1/events"
```

打开最新生成的 `<event-id>.json`，应能看到类似内容：

```json
{
  "schema_version": 2,
  "event_id": "...",
  "captured_at": "2026-12-13T...Z",
  "source": { "client": "qoder", "hook_event": "SessionStart" },
  "session": { "session_id": "manual-qoder-test", "turn_id": null },
  "workspace": {
    "cwd": "/path/to/project",
    "directories": ["/path/to/project"],
    "repositories": [
      {
        "root": "/path/to/project",
        "repository_id": null,
        "remote_identity": "...",
        "branch": "...",
        "head_sha": "..."
      }
    ]
  },
  "snapshot_refs": ["..."],
  "capture_state": "complete",
  "warnings": []
}
```

再执行一次同样的命令：stderr 会出现 `whyweave-hook: duplicate event ignored`，并且不会生成重复事件文件，说明幂等去重生效。

使用 `-w <主目录> --add-dir <附加目录>` 启动 Qoder CLI 时，Hook 会读取事件里的 `workspace_dirs`：`workspace.directories` 记录全部声明目录，`workspace.repositories` 只包含成功解析出的 Git 仓库根，`snapshot_refs` 为每个仓库各提供一个快照。声明了但不是 Git 仓库的目录不会中断采集，但事件会标记为 `partial` 并附带 warning。

### 6.2 真实会话验证

1. 在 Qoder IDE 或 Qoder CLI 中打开 `$PROJECT`，发一条消息并结束这一轮。
2. 检查 `v1/events` 新增事件：应能分别看到 `UserPromptSubmit` 和 `Stop`（`SessionStart` 在会话开始时生成）。
3. `Stop` 事件应带 `snapshot_refs`，对应 `capture/v1/snapshots/<snapshot-id>/` 下的 `manifest.json` 与 `tracked.patch`；多目录会话中每个 Git 仓库各有一个快照。
4. 查看 `manifest.json` 中的 `capture_state`：
   - `complete`：采集正常
   - `partial`：部分完成，查看 `warnings`（常见原因：Git 不可用、目录不是 Git 仓库、部分文件被排除、超过大小上限）

排除规则（写入清单的 `excluded_files`）：`.git`、常见依赖/构建目录、疑似密钥文件、二进制文件、大于 2 MiB 的文件、单次快照超过 10 MiB 的未跟踪内容。每个排除项包含仓库相对路径 `path`、分类 `reason`（`secret_pattern`、`binary`、`size_limit`、`excluded_path` 或 `unreadable`）和可获得时的字节数 `bytes`（不可得时为 `null`）。

清单中的 `git_status` 是解析后的 `{ status, path, original_path }[]`；`untracked_files` 使用 `path`（仓库相对路径）和 `stored_path`（快照内路径）。`tracked_patch` 始终指向快照内的 patch 文件，无差异或采集失败时保存空文件。

---

## 步骤 7：排查常见问题

| 现象 | 排查方向 |
| --- | --- |
| 没有任何事件文件 | 项目是否已信任；`--capture-dir` 是否可写；`--hook-path` 是否绝对路径且存在可执行权限 |
| Qoder 没有执行 Hook | 在 Hook/状态界面确认配置已加载；重新信任项目后再试；确认客户端版本支持 Hooks |
| stdout 有输出 | Qoder 要求成功时 stdout 为空；不要用 `echo` 之类的外层命令包装 Hook |
| 事件是 `partial` | 查看事件与 manifest 的 `warnings`；确认系统已安装 Git 且 `cwd` 是 Git 仓库 |
| 出现过期/重复事件 | 同一内容重复触发会按幂等键去重，属于预期行为 |
| 移动了可执行文件 | 重新执行步骤 3 的安装命令，更新配置中的 `command` |
| 写入失败 | 查看 `capture/v1/diagnostics/*.json`；字段包括 `severity`、`stage`、`error_code`、`message`、`source`（客户端与事件）、`session_id`、`event_id`、`snapshot_id` 和 `retryable`，不会写入 prompt、回复或源码 |

---

## 步骤 8：卸载

```sh
cd "$PROJECT"
"$HOME/.local/bin/whyweave-hook" uninstall --client qoder --project-dir "$PWD"
```

说明：

- 只会删除带 `--whyweave-managed-by=whyweave-hook-v1` 标记的条目，其他 Hook 配置原样保留。
- 如果安装时用过 `--config-path .qoder/settings.json`，卸载时也必须传同样的 `--config-path`。
- 卸载后可自行删除 `$HOME/.local/bin/whyweave-hook`。

---

## 附：开发调试（不打包）

如果暂时不想执行 `hook:package`，可以在编译后用包装脚本作为 Hook 入口（运行时需要 Node）：

```sh
npm run hook:build

cat > "$HOME/.local/bin/whyweave-hook-dev" <<'EOF'
#!/bin/sh
exec node "/path/to/WhyWeave/hook/dist/cli.js" "$@"
EOF
chmod +x "$HOME/.local/bin/whyweave-hook-dev"
```

开发模式下默认推断出的是 `node` 实际执行的 `dist/cli.js`，它不能直接作为 Hook 命令，因此需要用 `--hook-path` 覆盖为包装脚本：

```sh
"$HOME/.local/bin/whyweave-hook-dev" install \
  --client qoder \
  --hook-path "$HOME/.local/bin/whyweave-hook-dev" \
  --capture-dir "$HOME/Library/Application Support/WhyWeave/capture" \
  --project-dir "$PWD"
```

注意：这只是开发方式，最终发布请使用步骤 1 的自带运行时可执行文件，避免用户机器依赖 Node。
