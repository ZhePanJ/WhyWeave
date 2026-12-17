# Spec: grammar-assets — V1

## Objective

在开发与打包流程中准备 Tree-sitter WASM 资源：锁定 `web-tree-sitter` 运行时版本，按语言单独引入并在 lockfile 中精确锁定 grammar 包版本，从依赖中提取选定的 WASM 生成清单，校验齐全性与版本兼容性，并提供统一资源解析路径和可追踪的版本产出。运行时不需要任何网络下载。

首批语言：Java、JavaScript、Python（对应 `.java`、`.js/.jsx/.mjs/.cjs`、`.py`）。

## Tech Stack

- `web-tree-sitter` 运行时 npm 包（精确锁定版本）。
- 各语言独立 grammar 包：`tree-sitter-java`、`tree-sitter-javascript`、`tree-sitter-python`（精确锁定版本，`--save-exact`）。
- 产物位于 `assets/tree-sitter/`，随现有 Electron Builder 配置 `assets/**` 打入安装包。

## Commands

```sh
Prepare assets: npm run grammars:prepare
Update grammars: npm run grammars:update -- --package <name>@<version>   # 或按语言指定
Test: node --test tests/assets/
Dev: npm start
Package: npm run package:dir
```

## Project Structure

```text
scripts/
  prepare-grammars.js   提取运行时与 grammar WASM、计算哈希、生成 manifest、校验与冒烟加载
  update-grammars.js    更新锁定版本并调用准备流程、输出变更报告
assets/tree-sitter/
  web-tree-sitter.wasm
  grammar-manifest.json
  tree-sitter-java.wasm / tree-sitter-javascript.wasm / tree-sitter-python.wasm
code-index/assets/
  manifest.js   读取并校验 grammar-manifest.json
  resolver.js   按开发与打包环境解析资源文件的统一入口
tests/assets/
```

`grammar-manifest.json` 记录 schema 版本、运行时包名/版本/WASM/ SHA-256，以及每个语言的 `language`、`extensions`、`wasm`、`package`、`version`、`sha256`、`source`、`license`。

## Code Style

```js
// 2026-12-16 pj 创建：按开发与打包环境解析 Tree-sitter 资源路径
'use strict';

const path = require('node:path');
const fs = require('node:fs');

/**
 * 解析资源文件绝对路径并在缺失时报错。
 * 输入：资源根目录与文件名；输出：可读文件的绝对路径。
 */
function resolveAsset(rootDir, fileName) {
  const fullPath = path.join(rootDir, fileName);
  if (!fs.existsSync(fullPath)) {
    throw new Error(`缺少 Tree-sitter 资源: ${fileName}`);
  }
  return fullPath;
}
```

代码保持 CommonJS 与两空格缩进；新建文件按仓库规范写头注释，超过 15 行的函数补充用途、输入与输出注释。

## Testing Strategy

`node:test` 测试 manifest 解析、哈希校验失败分支、缺失文件报错、扩展名到语言映射；构建脚本自身在准备资源时对每个 grammar 执行一次加载与样例解析冒烟校验，不兼容即失败。

## Boundaries

- Always: 精确锁定版本；每次准备重新计算 SHA-256；manifest 包含版本、来源与许可证；构建期校验齐全与兼容；开发与打包使用同一资源目录。
- Ask first: 新增 language grammar 包或升级 `web-tree-sitter`；引入 `tree-sitter` CLI 等新构建工具链。
- Never: 运行时下载 WASM；把全部语言 grammar 打进不经过 manifest 的隐式路径；提交未锁定版本的依赖。

## Success Criteria

- `npm run grammars:prepare` 生成 `assets/tree-sitter/` 下的运行时 WASM、三个 grammar WASM 与 `grammar-manifest.json`，缺失或不兼容时非零退出并给出原因。
- manifest 能直接回答“当前使用的运行时与每个 grammar 的确切版本、哈希、来源和许可证”。
- `npm run grammars:update` 更新指定 grammar 的锁定版本、重新生成 manifest，并输出旧版本到新版本的变更。
- `resolver.js` 在 `npm start` 开发环境与 `npm run package:dir` 打包环境下返回可读同一资源的路径，打包产物包含全部所需文件。
- 启动与运行全程不访问网络下载资源；manifest 中只声明已选定的三种语言。
- `web-tree-sitter.wasm` 按设计文档从统一资源路径读取，可交给 worker 初始化。

## Out of Scope (Deferred)

- TypeScript/TSX、Vue、Svelte 及其他语言 grammar：后续按同样机制增量加入。
- 运行时热更新 grammar：更新只发生在依赖安装或构建阶段。
- 自动升级检查服务。

## Open Questions

- 各 grammar 包是否自带预编译 WASM 文件及与选定运行时版本的兼容矩阵，需在实现开始时验证；若某包不附带 WASM，需确认是改用可分发 WASM 的包，还是增加构建工具链（属于 Ask first）。
