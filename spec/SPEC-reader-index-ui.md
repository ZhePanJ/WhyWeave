# Spec: reader-index-ui — V1

## Objective

在代码阅读器中提供最小代码关系界面：展示当前文件中类、方法等声明的已解析引用计数；通过右键菜单快速打开引用列表；区分已解析引用数、可能候选、未解析/不支持、索引不完整状态；点击引用位置按仓库相对路径和行号打开文件。renderer 不直接连接 SQLite，也不获取源码索引完整内容。

## Tech Stack

- 现有 Electron renderer（`renderer.js`、`index.html`、`styles.css`）与 Monaco 编辑器/文件树。
- 仅通过 preload 暴露的索引 IPC 获取状态与查询结果；文件打开复用现有 reader IPC。
- 索引状态展示沿用现有界面风格，不引入前端框架或新依赖。

## Commands

```sh
Test: npm test                          # 逻辑测试（若有可测纯函数）
Dev: npm start
Package check: npm run package:dir
```

## Project Structure

```text
renderer.js        阅读器声明大纲/引用计数、右键菜单、引用列表面板、状态展示
index.html         引用列表与索引状态容器
styles.css         列表、计数徽标与状态样式
code-index/        被调用的主进程能力（不在此模块新建）
```

## Code Style

```js
// 2026-12-16 pj 创建：阅读器索引关系界面绑定
'use strict';

/**
 * 渲染当前文件声明的索引引用计数。
 * 输入：文件相对路径、声明列表；输出：无，更新界面。
 */
async function renderSymbolReferenceCounts(relativePath, declarations) {
  // 调用 preload 暴露的索引 IPC 并更新列表
}
```

renderer 保持现有代码风格与两空格缩进；新建文件写头注释；超过 15 行的函数说明用途、输入与输出。

## Testing Strategy

界面与交互使用 `npm start` 手动验证：在样例仓库确认大纲声明计数、右键菜单打开引用列表、候选原因展开、点击跳转、四种索引状态展示与进度/取消。可抽离的纯函数（如计数格式化、状态映射）用 `node:test` 覆盖；打包后界面用 `npm run package:dir` 手动验证。

## Boundaries

- Always: 已解析引用数、可能候选、未解析/不支持分别展示；索引不完整（截断、解析失败、grammar 不兼容）显式提示；点击引用位置复用现有阅读器按相对路径和行号打开；未接入语言不显示为零引用。
- Ask first: 新增 UI 依赖、改变阅读器主布局或面板结构、新增 IPC 字段。
- Never: 在 renderer 中读取文件系统或连接 SQLite；把候选计入精确引用数；为界面展示而存储或传输完整源码索引；前端定时状态刷新触发 LRU 访问时间更新。

## Success Criteria

- 阅读器当前文件的声明列表中，类、方法/函数等声明显示已解析引用计数；未解析或不支持语言显示对应状态而非 0。
- 对声明项或编辑器内声明位置右键可打开上下文菜单，选择“查找引用”后打开引用列表面板，列出引用位置与所属文件。
- 引用列表按已解析引用与可能候选分组展示；候选可展开查看原因与解析状态；未解析/不支持单独呈现。
- 点击任意引用位置调用现有阅读器打开对应仓库文件并定位到行列或行号。
- 索引进行中、部分/截断、文件解析失败、grammar 不兼容在界面上有可识别状态说明。
- 界面不直接接触数据库或仓库文件系统；普通查询与状态轮询不改变 LRU 访问时间。

## Out of Scope (Deferred)

- 完整调用图/依赖图可视化与大范围重构。
- 跨仓库引用列表。
- 主题化、键盘快捷键与多面板自定义布局。
- 索引设置界面（容量/闲置期调整）。

## Open Questions

- 声明列表的具体承载位置（编辑器侧边大纲或文件内联徽标）需结合现有阅读器结构在实现时确定；右键菜单至少覆盖声明列表项与编辑器内声明名。
