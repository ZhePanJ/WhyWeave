# WhyWeave Hook Writer

中文版本：[README.zh-CN.md](README.zh-CN.md)

This is a standalone TypeScript command-line program. Codex or Qoder runs it as a short-lived process and sends one event JSON object on stdin. It does not start Electron, call a model, or decide task boundaries. Event files remain on the local machine.

## Build and run

```sh
npm install --prefix hook
npm run hook:build
npm --prefix hook start -- --client codex --capture-dir /tmp/whyweave-capture < event.json
```

`--client` accepts `codex` or `qoder`. `--capture-dir` is the parent capture directory; files are written below `v1/events`, `v1/snapshots`, and `v1/diagnostics`. The `hook:package` command creates a self-contained executable for the host platform under `hook/release/whyweave-hook`:

```sh
npm run hook:package
```

Build the executable on each target platform. Install or copy it to a stable path before registering client hooks. The executable needs Git available to capture repository state; it does not need Node or Electron at runtime.

## Install client hooks

Use an absolute executable path and an absolute local capture path. The installer merges its entries into existing JSON without replacing unrelated settings:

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

Codex config is written to `.codex/hooks.json`; Qoder uses the user-local `.qoder/settings.local.json`. Pass `--config-path .qoder/settings.json` to use Qoder's shared project settings file. Existing invalid JSON is left untouched and reported. After install, trust the project in Codex/Qoder and verify the Hook status in that client. Remove only WhyWeave-managed entries with `whyweave-hook uninstall --client codex` or `--client qoder` (use the same `--project-dir` and, if used, `--config-path`).

## Captured data and limits

`SessionStart` and `Stop` save a worktree-versus-HEAD snapshot. `UserPromptSubmit` saves the prompt. Only allowlisted fields are copied from client input; full transcripts, tool calls, environment variables, and credentials are not persisted. Snapshot manifests include SHA-256 hashes. `.git`, common dependency/build directories, likely secrets, binary files, files larger than 2 MiB, and untracked content beyond 10 MiB per snapshot are excluded and listed in the manifest. Git errors produce a partial/failed snapshot and warning while preserving the event envelope. Git inspection disables optional index writes, external diff programs, and text conversion filters.

Events are independent JSON files written atomically. Retries are deduplicated by a content-derived idempotency key. Diagnostics contain only a generic error code, stage, client, and timestamp. Codex receives `{}` on stdout; Qoder receives no stdout. Capture errors do not block the client from finishing its response.

## Electron packaging boundary

Keep Hook source and build tools under `hook/`. The root Electron Builder `build.files` allowlist excludes `hook/**` from `app.asar`; `build.extraResources` copies the separately built executable to `resources/whyweave-hook/`. The process remains independent of Electron while the installed package contains both. `npm run package` builds the Hook first, then packages Electron. `hook/release/` is ignored by Git.
