# WhyWeave Quick Start

简体中文：[quick-start.zh-CN.md](quick-start.zh-CN.md)

This guide walks you through starting WhyWeave from source, completing your first code reading session, connecting AI coding tools through Hooks, and using the integrated terminal. WhyWeave is a local, read-only code understanding tool; it does not generate or modify code.

Prebuilt packages are available from [GitHub Releases](../README.md#download-and-install). This guide covers running from source.

## 1. Prepare the Environment

- Node.js and npm
- Git (required by Hooks to capture repository snapshots)
- Windows, macOS, or Linux desktop environment

Install dependencies in the repository root:

```sh
npm install
```

## 2. Start the App

```sh
npm start
```

`npm start` first builds the `intent`, `search`, and `appearance` workspaces and Tree-sitter grammar resources, then starts Electron. If you have not opened a project space yet, the app opens on the welcome page.

## 3. Create a Project Space

1. Click **New Project Space** on the welcome page.
2. Enter a space name and select one or more local Git repositories.
3. Save to open the project space workspace.

Project space and repository associations are stored locally. After entering a space, the file tree and code reader are immediately available; the static code index is built in the background without blocking reading.

## 4. Read Code

The left navigation currently includes **Code Reading**, **Search workspace**, **Change Understanding**, **Project Changes**, **Project Materials**, and the **Terminal** button at the bottom:

- **Code Reading**: Open files, switch tabs, split view to the right, and view Markdown previews.
- **Code Index / Symbol References**: The code index panel on the right shows declarations and reference information for the current file. Click the reference count at the end of a declaration line, or right-click and choose **Find References**, to view references grouped into resolved references, possible candidates, unresolved references, and unsupported references, and jump to reference locations.
- **Search workspace**: Search file paths and content across the current project space; results open in the reader. The default shortcut is `Mod+Shift+F` (`⌘⇧F` on macOS, `Ctrl+Shift+F` on Windows/Linux) and can be changed in settings.
- **Change Understanding**: View coding records captured by Hooks, author notes, and two types of inference: "Code Intent Inference" in record details and "Branch Intent Inference" in the **Inference** tab.
- **Project Changes**: Select a target local branch per repository and compare committed content file by file between the current branch and the target local branch; the current branch file appears on the left and the target branch file on the right.
- **Project Materials**: Add local Markdown requirements or designs as documentary evidence for branch intent inference.
- **Terminal**: Open the integrated terminal; see section 6.

The reader is read-only and does not modify your workspace.

## 5. Connect AI Coding Tools (Optional)

WhyWeave uses Hooks to capture session and change context from Qoder and Codex for "Change Understanding" records.

1. Open **Settings → Hook Settings** in WhyWeave.
2. The app detects locally installed Qoder / Codex; select the tools to connect.
3. Click **Install Selected Hooks**.
4. (Optional) In **Project Instruction Setup**, click **Initialize Instruction** to preview and confirm writing to `AGENTS.md`; if the repository already has `CLAUDE.md`, an `@AGENTS.md` import is added. You can also click **Copy Instruction Template** to add it manually. Basic Hook capture does not require this setup, but the AI will not automatically output structured author notes without it.
5. Open your repository in the corresponding AI coding tool and trust the project Hook configuration as prompted.
6. Complete a session in Qoder or Codex with at least one user input and a final reply.
7. Return to the project space in WhyWeave and open **Change Understanding** to view the captured record, AI author note, and change-time snapshot diff.

For the Hook stdout protocol, manual verification, configuration locations, and uninstall steps, see:

- [Codex Hook Installation Guide (Chinese)](install-codex-hook.md)
- [Qoder Hook Installation Guide (Chinese)](install-qoder-hook.md)

Notes:

- Hook capture data is written to the local user data directory; code and conversations are not uploaded.
- A snapshot is the state of the Git worktree relative to HEAD when the event occurred, not the latest code.
- If the AI's final reply contains `### WhyWeave 作者说明` or `### WhyWeave Author Note`, WhyWeave parses it as a structured author note that you can confirm in the record.

## 6. Launch AI Coding CLIs in the Integrated Terminal

WhyWeave currently supports AI coding CLI tools through the integrated terminal:

1. Click the **Terminal** button at the bottom of the left navigation in the project space.
2. Click **New Terminal+** in the top-right corner of the terminal panel and choose **Manage Quick Commands…** from the menu.
3. Click **New Quick Command**, for example name `Qoder` with script `qoder`, or name `Codex` with script `codex`.
4. Choose the quick command scope: **Global** or **Current Project Space**, then save.
5. Open the **New Terminal+** menu again and click the saved quick command to launch it. The script runs at the first repository root of the project space: macOS / Linux use the default shell, and Windows uses PowerShell.

Quick commands only launch external CLI tools; code changes produced by those tools are handled by the tools themselves and are unrelated to WhyWeave's read-only reader.

## 7. Configure AI Models (Optional)

Change Understanding offers two types of code intent inference, both using the OpenAI-compatible Chat Completions endpoint configured in **Settings → AI Model Settings**:

- **Code Intent Inference in record details**: Triggered manually in a captured record's details; generated from that record's user input, final reply, and change-time snapshot diff (and optionally linked changes). When a record already includes an author note, you can still manually choose to generate inference after confirmation.
- **Branch Intent Inference**: Located in the **Change Understanding → Inference** tab; generated from the merge-base diff of the current branch against a baseline (inferred automatically or specified manually), combined with selected project materials, Hook-captured user input and author notes, comments, commits, and other evidence.

1. Open **Settings → AI Model Settings**.
2. Click **Add Profile** and fill in the API address, model ID, and API Key (the key is stored locally only).
3. Use **Test Connection** to check the profile, then save.
4. The model is called only after you explicitly click generate and confirm in a record's details or the branch inference panel.

You can also override the configured values with environment variables: `WHYWEAVE_INFERENCE_API_KEY`, `WHYWEAVE_INFERENCE_BASE_URL`, `WHYWEAVE_INFERENCE_MODEL`. Without a configured model, read-only reading, code indexing, and Hook record viewing remain available.

## 8. Local Data and Troubleshooting

- Project spaces, indexes, Hook captures, snapshots, confirmation records, and project materials are stored in the local app user data directory.
- If no Hook records are captured, confirm in order: the client is installed and trusts the project Hook, `cwd` is a Git repository, Git is installed on the system, and the user data directory is writable.
- If reference counts are missing, confirm the repository contains supported JavaScript, Java, or Python files and check the code index panel to see whether indexing is still running or was truncated.
- If the terminal cannot find `qoder` or `codex`, confirm the CLI is installed and on the system `PATH`, or use an absolute path in the quick command script.
- If a model request fails, first test the connection in **AI Model Settings**; for slower models, increase the timeout as needed.

## Next Steps

- Learn about the product positioning, capability boundaries, and future direction: [README](../README.md) · [Chinese README](../README.zh-CN.md)
- Add Hook support for a new AI coding tool: [Hook Extension Guide](hook-extension-guide.md) · [Chinese version](hook-extension-guide.zh-CN.md)
- Learn about the code index design: [Tree-sitter Code Index Design (Chinese)](tree-sitter-code-index-design.md)
