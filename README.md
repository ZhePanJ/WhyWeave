# WhyWeave

WhyWeave is a local code-understanding tool for capturing and organizing the context behind code changes. The Electron app currently shows a static first-launch page; the standalone Hook writer captures Codex and Qoder session events for later import.

## Run the desktop app

```sh
npm install
npm start
```

首次启动默认窗口为 1280 × 820，并会记住上次窗口的位置、尺寸和最大化状态；显示区域较小时会自动缩小，无法恢复旧状态时回到默认尺寸。

## Build the standalone Hook writer

The Hook writer is maintained in this repository and runs as a separate process. Packaging builds its standalone executable and places it under the Electron app's `resources/whyweave-hook/` directory, outside `app.asar`.

```sh
npm install --prefix hook
npm run hook:build
npm run hook:package
```

To build a packaged Electron app with the Hook sidecar included, run `npm run package` after root dependencies are installed. `npm run package:dir` creates an unpacked app directory for inspection. Both commands build a host-platform Hook executable first. The sidecar requires Git at runtime for repository snapshots. See the [Hook writer guide](hook/README.md) or its [Chinese version](hook/README.zh-CN.md) for Codex/Qoder configuration and capture details.
