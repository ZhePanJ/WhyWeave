# Repository Guidelines

## Project Structure & Module Organization

The Electron main process is in `main.js`; the window UI is in `index.html` and `styles.css`. The standalone TypeScript Hook writer lives in `hook/src/` with its own package manifest. Keep Hook code outside the Electron app entry points; Electron Builder's file allowlist excludes `hook/`.

## Build, Test, and Development Commands

Run `npm install` then `npm start` to launch Electron. In `hook/`, run `npm install` to install Hook build tools; use `npm run hook:build` from the root to compile the Hook or `npm run hook:package` to produce a standalone host-platform executable in `hook/release/`. There is no automated test suite. Use `git status --short` to review changed files before committing.

## Coding Style & Naming Conventions

Use two spaces for indentation in JavaScript, HTML, CSS, and TypeScript. Keep names descriptive and follow the existing CommonJS style in the Electron main process. Hook TypeScript compiles with strict checking. No formatter or linter is configured.

## Testing Guidelines

No test framework or suite is configured. Hook changes should at minimum compile with `npm run hook:build`; include manual Codex/Qoder capture steps in the change description when relevant.

## Commit & Pull Request Guidelines

Use short, imperative commit subjects (for example, `Add standalone Hook writer`). Pull requests should explain the change and its motivation, list validation performed, link relevant issues, and include screenshots for visible UI changes.

## Configuration & Secrets

Do not commit credentials, tokens, or machine-specific secrets. Provide safe example configuration when the project needs environment variables, and document required setup without including real secret values.
