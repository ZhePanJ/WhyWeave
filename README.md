# WhyWeave

WhyWeave is a local code-understanding tool for capturing and organizing the context behind code changes. The Electron app currently shows a static first-launch page; the standalone Hook writer captures Codex and Qoder session events for later import.

## Run the desktop app

```sh
npm install
npm start
```

首次启动默认窗口为 1280 × 820，并会记住上次窗口的位置、尺寸和最大化状态；显示区域较小时会自动缩小，无法恢复旧状态时回到默认尺寸。

## 代码引用与依赖索引

阅读器内置本地静态代码索引，首批支持 JavaScript、Java 与 Python。项目加入项目空间后会在后台自动建立索引，不阻塞空间创建与使用；打开尚未索引的仓库也会自动补建。阅读器在类/方法/函数声明行末尾显示已解析引用计数；点击引用数或右键声明「查找引用」会弹出引用列表并支持跳转到引用位置。引用按已解析、可能候选、未解析与不支持分组展示，只有 `resolved` 计入精确计数。

索引数据保存在 `<userData>/code-index/v1/`：目录库 `catalog.sqlite` 记录仓库缓存元数据，每个仓库单独使用 `repositories/<repo_id>/index.sqlite`，不保存完整源码，也不跨仓库解析关系。索引建立后默认监听文件变化并在防抖窗口内增量重解析变化文件、同仓库重新绑定；重新打开仓库时会校验文件哈希补齐监听遗漏。可随时取消索引任务，截断、失败或未支持语言会在面板显示原因，阅读文件不依赖索引完成。

默认资源与缓存策略：

- 索引缓存总预算 512 MB；超过预算按最近访问时间淘汰最久未使用的非活动仓库索引。
- 闲置 30 天的仓库索引可被清理；当前打开、正在索引或有未完成任务（含活跃 Worker 租约）的仓库不参与淘汰。
- 单文件参与索引的大小上限 1 MB，扫描文件数上限 20,000；超出时标记截断并保留旧索引行。
- Parser Worker 按仓库复用，空闲 5 分钟后回收；文件监听去抖 200 ms，非递归监听平台每 5 秒做一次快照校验，主进程每 10 分钟触发一次缓存清理检查。
- 淘汰前会先停止该仓库的监听与 Worker、执行 SQLite `wal_checkpoint(TRUNCATE)` 并关闭连接，再删除索引及 `-wal`/`-shm` sidecar；再次访问已淘汰仓库会自动重建索引并在面板显示进度。

开发与验证命令：

```sh
npm run grammars:prepare   # 生成/校验 assets/tree-sitter 与 grammar-manifest.json
npm test                   # node:test 自动化测试
npm start                  # 开发模式启动 Electron
npm run package:dir        # 构建未打包应用目录（含 Hook sidecar 与索引资源）
```

已知限制：静态解析不推断反射、依赖注入或运行时动态分发；接口调用保留接口方法作为目标；跨仓库 import/调用不解析；非递归监听平台依赖周期快照校验，重开空间时的哈希校验作为兜底；全仓重新绑定为首版实现，超大仓库的重绑定耗时仍可能较高；删除项目空间时不直接删除仓库缓存，由 LRU/闲置清理回收。

## Build the standalone Hook writer

The Hook writer is maintained in this repository and runs as a separate process. Packaging builds its standalone executable and places it under the Electron app's `resources/whyweave-hook/` directory, outside `app.asar`.

```sh
npm install --prefix hook
npm run hook:build
npm run hook:package
```

To build a packaged Electron app with the Hook sidecar included, run `npm run package` after root dependencies are installed. `npm run package:dir` creates an unpacked app directory for inspection. Both commands build a host-platform Hook executable first. The sidecar requires Git at runtime for repository snapshots. See the [Hook writer guide](hook/README.md) or its [Chinese version](hook/README.zh-CN.md) for Codex/Qoder configuration and capture details.

## Package for each platform

The platform scripts build a matching Hook sidecar into `dist/hook/<platform>-<arch>/` and invoke `electron-builder` with a generated config that points `extraResources` at that directory, so `hook/release` is left untouched. Artifacts are written to `dist/electron`.

Use the root wrapper scripts, which forward all arguments to `scripts/package-platform.js`:

```sh
# macOS/Linux
./package.sh --platform mac --arch arm64
./package.sh --platform win --arch x64 --dir
```

```bat
rem Windows
package.bat --platform win --arch x64
package.bat --platform mac --arch arm64
```

The npm shortcuts remain available:

```sh
npm run package:mac          # macOS, current host architecture
npm run package:mac:arm64
npm run package:mac:x64
npm run package:win          # Windows x64 (NSIS installer)
npm run package:linux        # Linux x64 (AppImage)
npm run package:win -- --dir # unpacked app directory for quick verification
```

Root and Hook dependencies should already be installed (`npm install` and `npm install --prefix hook`); missing Hook dependencies are installed automatically before building. Cross-platform packaging downloads the target Electron distribution and pkg base binaries on first use. Building macOS artifacts requires macOS, building the Windows installer on macOS/Linux may require Wine, and building Linux AppImage on non-Linux hosts may require additional cross-build tooling.
