# ADR-001: 分支意图推断使用独立 TypeScript 工作区

## 状态

Accepted（已接受）

## 日期

2026-12-18

## 背景

WhyWeave 当前主进程、preload 和 renderer 使用 CommonJS/经典脚本 JavaScript，只有独立打包的 Hook sidecar 使用严格 TypeScript。新的分支级代码意图推断需要新增分支范围、证据索引、混合检索、校验、存储和界面控制器等多个模块。

需求明确要求新模块使用 TypeScript 实现，不再新增 JavaScript 业务模块；同时旧 `inference/*.js` 记录级推断仍需保持可用，现有工程没有前端打包器，Electron 打包和开发启动都直接运行主进程文件。

## 决策

- 新增顶层独立工作区 `intent/`，源码位于 `intent/src/`，编译产物位于 `intent/dist/`。
- 主进程侧使用 `intent/tsconfig.json`：严格模式、`module: "CommonJS"`，只编译 `src/shared` 与 `src/main`，由 `main.js` 通过 `./intent/dist/main/bootstrap.js` 加载。
- 渲染进程新界面逻辑使用 `intent/src/renderer/branch-intent-ui.ts`，由 `intent/tsconfig.renderer.json` 编译为单文件经典脚本，暴露 `window.WhyWeaveBranchIntent`，由 `renderer.js` 做少量接线调用，不新增 JS 文件。
- 旧 `inference/*.js`、`project-diff.js`、`capture-reader.js` 等不迁入本次 TypeScript 编译检查；新模块通过 `legacy-adapter.ts` 或主进程注入的显式接口复用它们。
- 在根 `package.json` 增加 `intent:build`，并纳入 `prestart`、`pretest` 和 Electron 打包流程；打包文件列表包含 `intent/dist/**`，不包含 `intent/src/**`。

## 备选方案

### 将整个项目迁移到 TypeScript 后再实现

- 优点：全仓库类型统一，长期减少 JS/TS 混用。
- 缺点：现有约两万行 JS 和 renderer 单文件迁移回归范围大，会阻塞分支推断功能交付。
- 未采用：本次只要求新模块使用 TypeScript，不需要先完成全量迁移。

### 在现有 `inference/` 中混写 TS 并开启 allowJs

- 优点：目录集中，改动路径短。
- 缺点：`allowJs` 或同时检查旧 JS 会引入大量既有类型错误；构建边界不清，容易与旧推断流程耦合。
- 未采用：新工作区可以严格检查新代码，同时保持旧流程不变。

### 引入 bundler 处理共享类型和渲染进程 TS

- 优点：可以使用 ESM、共享模块和现代前端构建。
- 缺点：增加新构建依赖和打包链路，超出当前项目工具形态。
- 未采用：两份 tsc 配置配合全局契约声明即可满足当前界面控制器需要。

## 后果

- 开发启动、测试和打包前都必须确保 `intent/dist` 为最新产物，否则可能加载旧代码或缺失模块。
- `intent/dist/` 不进入版本库，构建脚本和打包脚本需要持续维护。
- 渲染进程 TS 不能直接使用 `import`/`export`，共享 DTO 放在 `contracts.d.ts` 全局命名空间中。
- 新旧两套推断在目录、IPC 和存储上隔离，降低回归风险，但需要分别维护各自的测试和文档。

## 关联文档

- `docs/third-party-ai-code-intent-inference-tech-design.md`
- `docs/third-party-ai-code-intent-inference-prd.md`
