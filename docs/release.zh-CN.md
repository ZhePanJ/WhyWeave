# 发布指南

本文说明 WhyWeave `v1.0.0` 安装包的构建与 GitHub Releases 发布准备。安装包不提交到 Git 仓库，统一上传到 GitHub Releases 页面。

## 当前签名策略

当前版本明确采用**不签名、不公证**策略：

- macOS 构建在 `package.json` 中配置 `identity: null` 与 `notarize: false`，首次启动可能被 Gatekeeper 拦截。
- Windows NSIS 安装包未做代码签名，Microsoft Defender SmartScreen 可能提示未知发布者。
- Linux AppImage 为实验性构建，尚未在实体 Linux 桌面验证。
- 面向用户的安全提示与处理方式见 [README.zh-CN.md](../README.zh-CN.md) 和 [README.md](../README.md) 的“下载安装 / Download and Install”章节。

如果后续启用代码签名或公证，需要同步更新 `package.json`、构建密钥以及中英文 README 的平台说明。

## macOS 安装包

在 macOS 上构建两个架构的未签名 DMG 与 ZIP 安装包：

```sh
npm run package:mac:arm64
npm run package:mac:x64
```

产物输出到 `dist/electron/`：`WhyWeave-1.0.0-arm64.dmg`、`WhyWeave-1.0.0-arm64-mac.zip`、`WhyWeave-1.0.0.dmg`（x64）与 `WhyWeave-1.0.0-mac.zip`（x64）。打包脚本会编译 TypeScript 工作区、准备 Tree-sitter 资源、为对应架构构建 Hook sidecar，并调用 electron-builder。

## Windows 安装包

在 Windows 机器上构建 Windows x64 NSIS 安装包：

```sh
npm ci
npm run package:win
```

安装包输出到 `dist/electron/`。当前未签名发布策略下不要启用代码签名；请在 Release Notes 中说明 SmartScreen 提示。

## Linux 安装包

Linux AppImage 通过 [Linux AppImage 工作流](../.github/workflows/linux-appimage.yml) 在 Linux runner 上构建。可通过 `workflow_dispatch` 手动触发，或推送 `v*` 标签后自动触发，然后下载 `WhyWeave-Linux-x64-AppImage` 工作流产物。

该工作流会运行测试、构建 AppImage、使用 `xvfb-run` 做无头启动冒烟测试，并上传 AppImage 产物。在 Linux 机器上对应的本地命令为：

```sh
npm ci
npm run package:linux
```

Linux 支持在实体 Linux 桌面验证前仍属实验性；请在 Release Notes 中注明，并通过缺陷报告模板收集平台反馈。

## 发布首个版本

1. 确认 `npm test` 通过，工作区不包含构建产物或采集数据。
2. 构建 macOS 与 Windows 安装包，并从工作流获取 Linux AppImage 产物。
3. 提交发布改动，然后创建并推送版本标签（将 `<github-remote>` 替换为 GitHub 远程名，例如 `github` 或 `origin`）：

   ```sh
   git tag v1.0.0
   git push <github-remote> v1.0.0
   ```

4. 创建 `v1.0.0` 对应的 GitHub Release，上传 macOS DMG/ZIP、Windows NSIS 安装包和 Linux AppImage。
5. 在 Release Notes 中列出支持的平台，并说明 macOS、Windows 未签名提示以及 Linux 实验性状态。
6. 发布前后运行 `git status --short`，确认 `dist/` 和 `hook/release/` 仍未被 Git 跟踪。
