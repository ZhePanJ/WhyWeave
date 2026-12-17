# Spec: incremental-indexing — V1

## Objective

在文件变化、空间重新打开与长时运行场景下保持索引新鲜与资源可控：监听变化标记失效文件，空间重开时校验哈希弥补监听遗漏，单文件增量重解析并在同仓库重新绑定受影响引用，回收空闲 Worker，支持进度、失败/截断提示、取消与重试。

## Tech Stack

- 优先使用 Node 内置 `fs.watch`（支持递归的平台启用递归监听，否则退化为周期校验）与空间重开时的哈希扫描；暂不增加第三方监听依赖。
- 复用 `repo-scanner` 的枚举/忽略规则与 `symbol-binder` 的重绑定入口。
- 复用 `index-store` 记录的文件哈希、版本与 `index_state`；Worker 由 `parser-worker` 提供。

## Commands

```sh
Test: node --test tests/incremental/
Dev: npm start
Package: node scripts/package-platform.js --platform host --arch host --dir
```

## Project Structure

```text
code-index/maintenance/
  watcher.js        仓库文件变化监听、防抖与忽略规则协同
  incremental.js    变化文件校验、增量重解析、受影响重绑定调度
  worker-pool.js    空闲 Worker 回收与按仓库停止
tests/incremental/
```

## Code Style

```js
// 2026-12-16 pj 创建：增量索引变化调度
'use strict';

/**
 * 合并去抖后的变化路径并触发增量处理。
 * 输入：变化相对路径列表、仓库索引上下文；输出：处理结果摘要。
 */
async function applyChanges(relativePaths, context) {
  // 校验哈希 -> 单文件重建 -> 同仓库重绑定
}
```

CommonJS、两空格缩进；新建文件写头注释；超过 15 行的函数说明用途、输入与输出。

## Testing Strategy

`node:test` 使用临时仓库：新增/修改/删除文件后索引更新；未变化文件不重新解析；符号定义变化后其他文件引用目标更新；监听遗漏后空间重开哈希校验补齐；取消任务后状态一致并可重试；空闲 Worker 回收释放 grammar；索引任务进行中仓库不被 LRU 淘汰；淘汰前停止 Worker、检查点并关闭连接。监听在不同平台的可用性配合 `npm start` 手动验证。

## Boundaries

- Always: 文件变化时在单文件事务内重建其语法事实，再在同一仓库重新绑定；截断/失败保留旧行并标记状态；取消与重试可恢复；淘汰前停止 Worker、检查点并关闭连接后删除索引及 sidecar；项目空间其他仓库不参与重绑定。
- Ask first: 引入第三方文件监听库、改变默认监听/防抖策略、变更 Worker 回收阈值。
- Never: 因普通查询重新完整解析未变化文件；截断或失败扫描清理旧记录；删除源码或项目空间元数据；让后台扫描或状态轮询刷新 `last_accessed_at`。

## Success Criteria

- 文件修改后相关引用与计数更新；未变化文件不会因监听事件或普通查询被完整重解析。
- 文件新增/删除反映到索引；完整重扫成功后才清理未出现旧文件，不完整扫描不清理。
- 符号定义变化触发同仓库已缓存语法事实上的重新绑定，必要时失效绑定先置待解析。
- 空间重新打开时校验文件哈希，能发现监听遗漏的变化并补建。
- 后台索引进度对界面可见，失败/截断/grammar 不兼容有状态，任务可取消并可重试。
- 空闲 Worker 按策略回收以释放语言模块；活动或正在索引的仓库不参与 LRU 淘汰，单个活动仓库超预算时保留并在空闲清理。
- 淘汰流程包含停止 Worker、检查点和关闭连接，删除 `index.sqlite` 及 `-wal`/`-shm`，再次访问自动重建并显示进度。

## Out of Scope (Deferred)

- 按导出名、模块路径和被引用名缩小重绑定范围的优化。
- 跨仓库增量同步。
- 大规模仓库的查询计划与 Worker 池性能优化（按真实规模后续处理）。
- 索引文件跨设备迁移。

## Open Questions

- 非递归 `fs.watch` 场景的周期校验间隔与 Worker 空闲回收阈值需实测后确定。
