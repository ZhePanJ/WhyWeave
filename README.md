# WhyWeave

**English** · [简体中文](README.zh-CN.md)

**A local, read-only code understanding workbench.**

WhyWeave brings local code repositories, AI coding sessions, and change intent together in one project space, helping developers understand why code is written the way it is and what context a change was made in.

It is not a replacement for AI coding tools such as Codex, Claude Code, or Qoder, nor is it a code review tool: WhyWeave does not generate code, modify code, or grade code reviews—it is responsible for **reading, connecting, and explaining**.

[Download and Install](#download-and-install) · [Quick Start](docs/quick-start.md) · [Hook Extension Guide](docs/hook-extension-guide.md) · [Chinese README](README.zh-CN.md)

## Screenshots

![Code references demo: click the reference count on applyFilters, view resolved references, and jump to the call in board.js](assets/screenshots/code-references.gif)

*Code references: click a declaration's reference count to inspect resolved references, then jump directly to a call site.*

![Code Reading and References](assets/screenshots/code-reading.png)

*Code Reading: browse files read-only, inspect declarations and resolved references, and switch between open files.*

![Change Understanding](assets/screenshots/change-understanding.png)

*Change Understanding: review the captured user input, final reply, structured author note, and code locations involved in a change.*

![Workspace Search](assets/screenshots/workspace-search.png)

*Workspace Search: search paths and contents across the project space and open results in the reader.*

Screenshots use a synthetic demo repository and a synthetic Hook session.

## Download and Install

Prebuilt packages are published on the [GitHub Releases](../../releases) page.

| Platform | Package | Notes |
| --- | --- | --- |
| macOS (Apple Silicon) | DMG / ZIP (`arm64`) | Recommended for Apple Silicon Macs |
| macOS (Intel) | DMG / ZIP (`x64`) | For Intel Macs |
| Windows (x64) | NSIS installer | Built separately on Windows and published to Releases |
| Linux (x64) | AppImage | Experimental; built by the Linux AppImage GitHub Actions workflow and not yet verified on a physical Linux desktop |

**Unsigned builds:** The current release is not code-signed or notarized.

- **macOS**: Gatekeeper may block the first launch. Open **Finder → Applications**, right-click **WhyWeave**, choose **Open**, and confirm. If macOS still blocks it, remove the quarantine attribute:
  ```sh
  xattr -dr com.apple.quarantine /Applications/WhyWeave.app
  ```
- **Windows**: Microsoft Defender SmartScreen may show "Windows protected your PC"; choose **More info → Run anyway**.
- **Linux**: The AppImage is experimental and has not yet been verified on a physical Linux desktop. It may require FUSE (`libfuse2` on Ubuntu 24.04+) or can be run with `--appimage-extract-and-run`.

See [GitHub Releases](../../releases) for current downloads and release notes. To run from source instead, see [Quick Start](docs/quick-start.md).

## What WhyWeave Is

- **Code Reader**: Browses local repositories read-only with multi-tab, split view, Markdown preview, and workspace content search.
- **Static Code Index**: Builds declaration and reference relationships for JavaScript, Java, and Python, shows reference counts, and supports jumping between declarations and references.
- **AI Change Intent Capture**: Uses Hooks to record user input, the final reply, and worktree snapshots at change time from Qoder and Codex sessions, then parses and displays author notes that can be confirmed.
- **Change Understanding**: Combines AI self-reports, change-time diffs, project materials, and optional third-party model inference to help understand how a change came about.
- **Multi-repository Project Spaces**: Organizes multiple local repositories of the same product in one space to browse, search, and switch between them.
- **Integrated Terminal**: Opens a terminal at the project repository root and uses quick commands to launch AI coding CLI tools.
- **Local-first**: Project spaces, indexes, Hook capture data, snapshots, and confirmation records are stored locally by default; related materials are sent to your configured OpenAI-compatible endpoint only when you configure and trigger model calls.

## What It Is Not

| Tool Type | Main Goal | How WhyWeave Differs |
| --- | --- | --- |
| AI coding tools (Codex, Claude Code, Qoder, etc.) | Generate, modify, and execute code within a session | WhyWeave does not generate or modify code; it helps people understand existing code and change context |
| Code review / PR review tools | Decide on defects, style issues, and merge readiness | WhyWeave does not make pass/reject decisions; it organizes intent, evidence, and code context |
| Code search indexes | Find file or symbol locations | WhyWeave connects found code with change reasons, session context, and project materials |

## Why Read-only

WhyWeave is positioned as a **code understanding tool**, not a coding tool. The read-only design is a boundary, not a missing capability:

- **Avoid accidental changes**: Reading, navigating, viewing references, and inspecting historical snapshots never accidentally modify the workspace, so developers can treat it as a safe entry point for understanding code.
- **Preserve evidence**: Change Understanding depends on Git snapshots and session records captured when the change happened. If the reader could edit, the object of understanding and the evidence would easily blur together.
- **Leave code changes to specialized tools**: When code needs to change, launch CLI tools such as Qoder or Codex in WhyWeave's integrated terminal; WhyWeave handles understanding, while AI coding tools handle execution.

## How AI Coding Is Currently Supported

Currently, WhyWeave supports AI coding through an **integrated terminal + terminal quick commands**: open the terminal in a project space, configure and click a quick command, and launch Qoder, Codex, or another CLI tool at the repository root. WhyWeave does not replace these tools or intercept their editing behavior.

In the future, SDK integration with an AI coding tool may be considered for deeper session and context collaboration; the current version does not yet implement SDK integration.

## Current Capabilities

### Project Spaces and Reader

- Select one or more local Git repositories when creating a project space.
- The read-only code reader supports a file tree, tabs, split view to the right, Markdown preview, and switching between Markdown preview and source.
- Workspace search supports searching file paths and file contents and jumping to positions in the reader.
- Supports light, dark, and system themes, as well as Simplified Chinese / English UI languages.

### Static Code Index

- Local Tree-sitter index, initially supporting JavaScript, Java, and Python.
- Declaration lines show resolved reference counts; view reference lists and jump; references are grouped into resolved, possible candidates, unresolved, and unsupported.
- Builds an incremental index in the background without blocking project space creation or file reading; the index cache has capacity and idle cleanup policies.
- Index data is stored in `code-index/v1/` under the local user data directory; it does not store full source code and does not resolve cross-repository relationships.

For details and limitations, see [Tree-sitter Code Index Design (Chinese)](docs/tree-sitter-code-index-design.md).

### Hooks and Change Understanding

- Connects to **Qoder** and **Codex** via the standalone CLI program `whyweave-hook`.
- Captures three standardized lifecycle events: `SessionStart`, `UserPromptSubmit`, and `Stop`.
- Captures a Git snapshot of the worktree relative to HEAD when events occur, recording modified files, untracked files, and exclusions.
- Persists only allowlisted fields—no full transcripts, tool calls, environment variables, or credentials; snapshots exclude `.git`, dependency/build directories, likely secret files, binary files, and large files.
- Parses `### WhyWeave 作者说明` or `### WhyWeave Author Note` from the AI's final reply, displaying the author's statement, decisions, and code locations, with developer confirmation support.
- In **Settings → Hook Settings**, detects `AGENTS.md` / `CLAUDE.md` in project-space repositories, previews and confirms initialization of missing author-note instruction blocks or `@AGENTS.md` imports, and also supports copying the template manually; basic Hook capture does not depend on this instruction.
- After configuring an OpenAI-compatible model, two types of verifiable code intent inference can be generated: "Code Intent Inference" in record details is based on captured user input, the final reply, and the change-time snapshot diff (supporting merged related changes); Branch Intent Inference in the "Change Understanding → Inference" tab is based on evidence such as the diff of the current branch against a baseline / merge-base, project materials, and Hook records. Inference and author statements are always labeled with separate sources.

Hook installation and configuration: [Codex Hook Guide (Chinese)](docs/install-codex-hook.md), [Qoder Hook Guide (Chinese)](docs/install-qoder-hook.md); for adding new tools, see [Hook Extension Guide](docs/hook-extension-guide.md).

### Project Materials and Project Changes

- Project materials support saving local Markdown requirements or designs in a project space as documentary evidence for branch intent inference.
- The Project Changes page selects a target local branch per repository and compares committed content file by file between the current branch and the target local branch, with the current branch file on the left and the target branch file on the right.

## Quick Start

Download a package from [GitHub Releases](../../releases), or run from source in two steps:

```sh
npm install
npm start
```

After startup, create a project space and select repositories to start read-only reading. For complete steps (including Hook installation, launching AI coding CLIs in the integrated terminal, model configuration, and troubleshooting), see [Quick Start](docs/quick-start.md).

## Development and Verification

Requirements: Node.js, npm, Git; building the Hook executable additionally requires installing dependencies under `hook/`.

```sh
npm install                # Install root dependencies
npm start                  # Build workspaces and start Electron
npm test                   # node:test automated tests
npm run grammars:prepare   # Generate/validate tree-sitter grammar resources
npm run package:dir        # Build unpacked app directory (with Hook sidecar)
npm run package            # Build distributable artifact for the current platform
npm run package:mac:arm64  # Build macOS Apple Silicon package
npm run package:mac:x64    # Build macOS Intel package
npm run package:win        # Build Windows x64 NSIS installer (on Windows)
npm run package:linux      # Build Linux x64 AppImage (on Linux)
```

macOS packages are configured as unsigned and not notarized (`identity: null` and `notarize: false`). Windows and Linux packages are also unsigned in the current release process; see [Download and Install](#download-and-install) for the expected OS warnings and [Release Guide](docs/release.md) for the release checklist.

The Hook writer is maintained separately under `hook/`:

```sh
npm install --prefix hook
npm run hook:build
npm run hook:package
```

At runtime, the Hook requires Git on the system to capture repository state; after packaging, it is placed as a standalone executable under `resources/whyweave-hook/`. See [hook/README.zh-CN.md](hook/README.zh-CN.md) or [hook/README.md](hook/README.md).

## Not Yet Implemented / Possible Future Capabilities

The following capabilities are **not implemented in the current version**; they represent possible directions and do not imply committed delivery dates:

- **Code Map**: Display modules, dependencies, and understanding paths in a more structured view.
- **Change Impact Analysis**: Analyze which callers and features a change may affect based on code relationships.
- **AI Change Intent Timeline and Review**: Provide cross-session timelines and review workflows on top of existing captured records.
- **Task-oriented Code Reading Paths**: Organize reading order around a specific task or question instead of only showing search results.
- **Context Packages for AI Tools**: Assemble code, change intent, and project materials into context that can be handed to external AI tools.
- **Documentation / Design Constraint and Code Drift Checks**: Compare requirements, design docs, and implementation to flag code that has drifted from constraints.
- **AI Coding SDK Integration**: Currently runs AI coding CLIs through the integrated terminal; SDK integration with a tool may be considered in the future.

## Known Limitations

- Static code indexing initially covers only JavaScript, Java, and Python; it does not infer reflection, dependency injection, or runtime dynamic dispatch; cross-repository imports/calls are not resolved.
- Hooks currently support only Qoder and Codex. How easily other tools can be extended depends on whether they provide command Hooks, JSON stdin, configurable lifecycle events, and stable session identifiers; see the integration assessment in the extension guide.
- Change diffs come from snapshots captured at change time and do not represent the latest workspace.
- Code intent inference requires the user to configure an OpenAI-compatible model, and inference is AI-generated explanation that cannot replace developer confirmation.
- The project requires no login or cloud account; without a model configured, WhyWeave can still be used as a local reader, indexer, and Hook record viewer.

## Privacy

- Project space configuration, code indexes, Hook capture records, snapshots, author note confirmation records, and project materials are stored locally.
- Hooks persist only allowlisted event fields; diagnostic records do not contain prompts, replies, or source code.
- If an external model is configured and generation or inference is triggered explicitly, the corresponding requests are sent to that model endpoint; choose model services according to your organization's security requirements.
- Do not commit credentials, tokens, or machine-specific secrets to repositories.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for development setup, testing, coding conventions, and pull request guidelines. Report security issues privately according to [SECURITY.md](SECURITY.md).

- Run `npm test` before committing; changes involving Hooks should at least run `npm run hook:build` and complete manual verification according to the extension guide.
- Use short imperative commit messages.
- Before adding support for a new AI coding tool Hook, read the [Hook Extension Guide](docs/hook-extension-guide.md) and keep the adapter layer separate from the storage/snapshot layer.
- Run `git status --short` before committing to confirm no build artifacts, capture data, credentials, or local configuration are included.
