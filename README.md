# WhyWeave

WhyWeave is a local code-understanding tool for capturing and organizing the context behind code changes. Its first desktop shell is a minimal Electron application; the standalone Hook writer captures Codex and Qoder session events for later import.

## Run the desktop app

```sh
npm install
npm start
```

## Build the standalone Hook writer

The Hook writer is maintained in this repository but runs outside Electron and is excluded from Electron Builder's app file list.

```sh
npm install --prefix hook
npm run hook:build
npm run hook:package
```

`hook:package` creates a self-contained executable for the host platform under `hook/release/`. It requires Git at runtime for repository snapshots. See the [Hook writer guide](hook/README.md) or its [Chinese version](hook/README.zh-CN.md) for setup, Codex/Qoder configuration, and capture details.
