# WhyWeave Hook 写入器

English version: [README.md](README.md)

这是一个独立的 TypeScript 命令行程序。Codex 或 Qoder 会将它作为短时进程启动，并通过标准输入传入一个 Hook 事件 JSON 对象。它不会启动 Electron、调用模型或判断任务边界。事件文件只保存在本机。

## 构建与运行

```sh
npm install --prefix hook
npm run hook:build
npm --prefix hook start -- --client codex --capture-dir /tmp/whyweave-capture < event.json
```

`--client` 只接受 `codex` 或 `qoder`。`--capture-dir` 指定收集目录的父目录；文件写入其下的 `v1/events`、`v1/snapshots` 和 `v1/diagnostics`。运行 `hook:package` 可为当前平台生成独立可执行文件，输出到 `hook/release/whyweave-hook`：

```sh
npm run hook:package
```

请在每个目标平台分别构建可执行文件。注册客户端 Hook 前，将可执行文件复制或安装到稳定路径。运行时需要系统中有 Git 来采集仓库状态，但不需要 Node 或 Electron。

## 安装客户端 Hook

请使用绝对路径指定可执行文件和本机收集目录。安装器会合并 Hook 配置，不会覆盖无关设置：

```sh
mkdir -p "$HOME/.local/bin"
cp hook/release/whyweave-hook "$HOME/.local/bin/whyweave-hook"
chmod +x "$HOME/.local/bin/whyweave-hook"

"$HOME/.local/bin/whyweave-hook" install \
  --client codex \
  --hook-path "$HOME/.local/bin/whyweave-hook" \
  --capture-dir "$HOME/Library/Application Support/WhyWeave/capture" \
  --project-dir "$PWD"

"$HOME/.local/bin/whyweave-hook" install \
  --client qoder \
  --hook-path "$HOME/.local/bin/whyweave-hook" \
  --capture-dir "$HOME/Library/Application Support/WhyWeave/capture" \
  --project-dir "$PWD"
```

Codex 配置写入 `.codex/hooks.json`；Qoder 默认写入仅供当前用户使用的 `.qoder/settings.local.json`。若要写入 Qoder 的共享项目配置，可传入 `--config-path .qoder/settings.json`。如果现有 JSON 无效，安装器会保留原文件并报告错误。安装后，请在 Codex/Qoder 中信任该项目，并检查客户端显示的 Hook 状态。卸载时只会删除 WhyWeave 管理的条目：`whyweave-hook uninstall --client codex` 或 `whyweave-hook uninstall --client qoder`。使用与安装时相同的 `--project-dir`；若安装时指定了 `--config-path`，卸载时也要指定。

## 采集内容与限制

`SessionStart` 和 `Stop` 会保存工作区相对 HEAD 的快照；`UserPromptSubmit` 会保存用户提交的 prompt。写入器只复制客户端事件中的允许字段，不保存完整转录、工具调用、环境变量或凭据。快照清单包含 SHA-256 哈希。`.git`、常见依赖和构建目录、可能包含密钥的文件、二进制文件、超过 2 MiB 的文件，以及单个快照中超过 10 MiB 的未跟踪内容都会被排除，并记录在清单中。Git 出错时仍会保存事件信封，并将快照标记为部分完成或失败。Git 检查会关闭可选索引写入、外部 diff 程序和文本转换过滤器。

每个事件单独保存为原子写入的 JSON 文件。重试通过内容生成的幂等键去重。诊断文件只记录通用错误码、阶段、客户端和时间戳。Codex 的标准输出收到 `{}`；Qoder 的标准输出为空。采集失败不会阻止客户端结束响应。

## 与 Electron 打包的边界

Hook 源码和构建工具保存在 `hook/`。Electron Builder 的 `build.files` 白名单会将 `hook/**` 排除在 `app.asar` 外；`build.extraResources` 会把单独构建的可执行文件复制到 `resources/whyweave-hook/`。Hook 仍作为独立进程运行，但 Electron 安装包会同时包含它。运行 `npm run package` 会先构建 Hook，再打包 Electron。`hook/release/` 已加入 Git 忽略规则。
