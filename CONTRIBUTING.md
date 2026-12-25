# Contributing to WhyWeave

Thank you for your interest in WhyWeave. This project is a local, read-only code understanding workbench; contributions should preserve its local-first, read-only behavior and avoid collecting user source code, prompts, replies, credentials, or machine-specific secrets.

## Development Setup

Requirements: Node.js 22+, npm, and Git. Hook development additionally requires installing dependencies under `hook/`.

```sh
npm install
npm install --prefix hook
npm start
```

`npm start` builds the TypeScript workspaces and Tree-sitter grammar resources before launching Electron.

## Before Submitting a Pull Request

Run the automated test suite:

```sh
npm test
```

Changes involving Hooks should also build the Hook writer and complete the relevant manual verification in the [Hook Extension Guide](docs/hook-extension-guide.md):

```sh
npm run hook:build
```

Check that no generated artifacts, capture data, credentials, or local configuration are included before committing:

```sh
git status --short
```

## Coding Conventions

- Use two-space indentation across JavaScript, HTML, CSS, and TypeScript.
- Keep descriptive names; follow the existing CommonJS style in the Electron main process.
- Keep the Hook TypeScript build in strict mode.
- Do not commit `dist/`, `hook/release/`, `assets/tree-sitter/`, capture data, credentials, tokens, or machine-specific secrets.
- Preserve the read-only boundary of the code reader and the local-only defaults for captured data.

## Commit and Pull Request Guidelines

- Use short imperative commit messages, for example `Add workspace search`.
- Explain what changed and why in the pull request description.
- List the verification you ran, including `npm test` and any manual checks.
- Include screenshots or recordings for visible UI changes.
- Link related issues when applicable.
- Keep changes focused; avoid including unrelated refactors or build artifacts.

## Release Notes

Release packages are built separately per platform and published as GitHub Releases artifacts. The first release is intentionally unsigned and not notarized; see the Download and Install section in [README.md](README.md) for user-facing platform notes and [docs/release.md](docs/release.md) for the release checklist. Do not commit installers or archives to the repository.
