# Release Guide

简体中文：[release.zh-CN.md](release.zh-CN.md)

This document describes how WhyWeave `v1.0.0` packages are built and prepared for GitHub Releases. Release artifacts are never committed to Git; upload them to the GitHub Releases page.

## Current Signing Policy

The current release is intentionally **unsigned and not notarized**:

- macOS builds set `identity: null` and `notarize: false` in `package.json`; Gatekeeper may block the first launch.
- Windows NSIS builds are not code-signed; Microsoft Defender SmartScreen may show an unknown-publisher warning.
- Linux AppImage builds are experimental and are not yet verified on a physical Linux desktop.
- User-facing warnings and workarounds are documented in the Download and Install section of [README.md](../README.md) and [README.zh-CN.md](../README.zh-CN.md).

If code signing or notarization is added later, update `package.json`, the build secrets, and the platform notes in both README files.

## macOS Packages

Build unsigned DMG and ZIP artifacts for both architectures on macOS:

```sh
npm run package:mac:arm64
npm run package:mac:x64
```

Outputs are written to `dist/electron/`: `WhyWeave-1.0.0-arm64.dmg`, `WhyWeave-1.0.0-arm64-mac.zip`, `WhyWeave-1.0.0.dmg` (x64), and `WhyWeave-1.0.0-mac.zip` (x64). The build script compiles the TypeScript workspaces, prepares Tree-sitter resources, builds the Hook sidecar for the target architecture, and invokes electron-builder.

## Windows Package

Build the Windows x64 NSIS installer on a Windows machine:

```sh
npm ci
npm run package:win
```

The installer is written to `dist/electron/`. Do not enable code signing for the current unsigned release policy; document the SmartScreen warning in release notes.

## Linux Package

Linux AppImage builds run on a Linux runner through the [Linux AppImage workflow](../.github/workflows/linux-appimage.yml). Trigger it with `workflow_dispatch` or push a `v*` tag, then download the `WhyWeave-Linux-x64-AppImage` workflow artifact.

The workflow runs the test suite, builds the AppImage, performs a headless startup smoke test with `xvfb-run`, and uploads the AppImage artifact. On a Linux machine, the equivalent local command is:

```sh
npm ci
npm run package:linux
```

Linux support remains experimental until verified on a physical Linux desktop; include this note in release notes and ask for platform feedback through the bug report template.

## Publishing the First Release

1. Confirm `npm test` passes and the working tree contains no build artifacts or captured data.
2. Build macOS and Windows packages and obtain the Linux AppImage artifact from the workflow.
3. Commit the release changes, then create and push the version tag (replace `<github-remote>` with the GitHub remote name, for example `github` or `origin`):

   ```sh
   git tag v1.0.0
   git push <github-remote> v1.0.0
   ```

4. Create the GitHub Release for `v1.0.0` and upload the macOS DMG/ZIP files, Windows NSIS installer, and Linux AppImage.
5. In the release notes, list the supported platforms and include the unsigned-build warnings for macOS, Windows, and experimental Linux.
6. Run `git status --short` before and after publishing to confirm `dist/` and `hook/release/` remain untracked.
