# Spec: index-query-ipc — V1

## Objective

在主进程实现 `IndexService` 并暴露最小 IPC/preload 接口，供 renderer 查询索引状态、引用计数、引用位置、调用方/被调用方、依赖边与候选，以及启动/刷新/取消索引任务。renderer 不直接访问文件系统、源码索引全文或 SQLite；项目空间仅汇总各仓库状态，不合并图查询。

## Tech Stack

- Electron 主进程 `ipcMain.handle`，沿用现有 `reader:*` 等通道命名风格与 preload 集中暴露方式。
- `IndexService` 持有 Worker 客户端、扫描器、绑定器与数据库连接，写操作串行执行。
- 查询在当前仓库的 `index.sqlite` 上执行。

## Commands

```sh
Test: node --test tests/ipc/
Dev: npm start
Package: npm run package:dir
```

## Project Structure

```text
code-index/
  service.js       IndexService：仓库索引生命周期、任务串行化、状态聚合
  queries.js       引用计数、引用位置、调用层级、依赖边、候选查询
  ipc.js           ipcMain 通道注册与参数校验
preload.js         在现有 whyWeave 对象上追加索引接口
tests/ipc/
```

IPC 接口（参数均含可识别仓库的规范化根路径或空间内仓库引用，由主进程重新校验解析）：

- 查询/启动当前仓库索引状态；按项目空间汇总各仓库状态。
- 查询文件内声明的引用计数。
- 当前仓库内查询符号的引用位置、调用方、被调用方。
- 查询静态依赖边及歧义候选。
- 请求刷新或取消索引任务。

## Code Style

```js
// 2026-12-16 pj 创建：索引查询 IPC 注册
'use strict';

/**
 * 注册只读查询与任务控制通道。
 * 输入：service 实例；输出：无。
 */
function registerIndexIpc(service) {
  // ipcMain.handle('index:references', ...)
}
```

CommonJS、两空格缩进；新建文件写头注释；超过 15 行的函数说明用途、输入与输出。

## Testing Strategy

`node:test` 对 `queries.js` 与 `IndexService` 以临时仓库库做单元测试：已解析计数排除候选、调用方/被调用方方向、依赖边过滤、候选读取、仓库隔离、状态汇总不合并图、取消与刷新控制、路径校验拒绝仓库外路径。Electron 通道与 preload 暴露用 `npm start` 手动检查。

## Boundaries

- Always: 主进程校验并解析仓库路径与相对路径；查询结果按 `status = 'resolved'` 计算精确计数；返回状态/解析方法/原因供界面解释；`last_accessed_at` 仅在用户打开仓库或实际查询代码关系时更新。
- Ask first: 新增 IPC 通道或修改 preload 暴露结构、引入文件监听。
- Never: 向 renderer 暴露 SQLite 连接或可执行 SQL；向 renderer 返回完整源码索引；状态轮询、后台扫描或定时刷新触发 `last_accessed_at` 更新；跨仓库合并查询结果。

## Success Criteria

- preload 暴露通道覆盖状态、引用计数、引用位置、调用方/被调用方、依赖边与候选、刷新与取消，renderer 无需直接接触文件系统或数据库。
- 精确引用数与设计文档 5.4 查询一致：只统计 `status = 'resolved'` 且绑定到目标符号的引用点；候选单独读取。
- 调用层级按 `role = 'call'` 过滤并以 `owner_symbol_id`、`target_symbol_id` 组织入边与出边。
- 引用位置结果可由现有阅读器按仓库相对路径和行号打开文件；源码预览在打开结果时重新读取而非取自索引。
- 项目空间状态汇总只汇总各仓库状态，不产生跨仓库合并的引用或调用图。
- 路径校验拒绝仓库外或非法相对路径；普通状态查询不刷新 LRU 访问时间。

## Out of Scope (Deferred)

- 跨仓库引用/依赖查询。
- 增量推送式图更新订阅（首版按请求查询与状态事件足够）。
- 设置项 IPC（沿用现有设置承载方式，由 `index-store` 消费）。

## Open Questions

- 状态变更事件是否需要独立推送通道（如 `index:updated`）以支持进度条，可在 UI 实现时按需增加。
