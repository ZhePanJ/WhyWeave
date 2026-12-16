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
