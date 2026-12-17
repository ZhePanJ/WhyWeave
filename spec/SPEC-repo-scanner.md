# Spec: repo-scanner — V1

## Objective

实现单仓库索引扫描：枚举仓库内受支持文件，主进程校验路径并读取文本，交由 Parser Worker 提取语法事实，以事务方式写入该仓库的 `index.sqlite`，并在后台报告进度与扫描状态。扫描为派生缓存服务，不修改源码仓库、不保存完整源码。

## Tech Stack

- 主进程文件访问复用现有安全路径解析与文本读取能力。
- 忽略规则尊重 `.gitignore`，排除 `.git`、依赖目录与构建产物。
- 使用内容 SHA-256 与解析器/grammar/绑定器版本判断文件是否有效；mtime 与 size 仅作快速预筛。
- 首次扫描完整成功后按扫描代次清理未出现文件；截断或失败标记 `partial`/`truncated` 且不删除旧行。

## Commands

```sh
Prepare assets: npm run grammars:prepare
Test: node --test tests/scan/
Dev: npm start
Package: npm run package:dir
```

## Project Structure

```text
code-index/scan/
  ignore.js     忽略规则合并：默认排除项与仓库 .gitignore
  walker.js     仓库文件枚举与扫描上限统计
  scanner.js    单仓库扫描编排、事务写入、代次清理、进度与取消
tests/scan/
```

## Code Style

```js
// 2026-12-16 pj 创建：仓库文件枚举与忽略规则
'use strict';

/**
 * 判断仓库相对路径是否应被跳过。
 * 输入：相对路径、忽略规则集合；输出：布尔值。
 */
function shouldIgnore(relativePath, ignoreRules) {
  // 按目录段与 .gitignore 规则判断
}
```

CommonJS、两空格缩进；新建文件写头注释；超过 15 行的函数说明用途、输入与输出。

## Testing Strategy

`node:test` 在临时目录构造样例仓库，覆盖：`.gitignore` 与默认排除、超大/过多文件触发截断、哈希与版本变更判定、mtime/size 未变但内容变化仍重建、单文件事务替换失败回滚、完整扫描后删除已消失文件、截断扫描保留旧记录、取消后状态一致、进度事件上报。UI 进度展示用 `npm start` 手动验证。

## Boundaries

- Always: 主进程校验并读取文件后再把相对路径与文本交给 Worker；每个文件替换在独立事务内完成；只有完整成功扫描才清理未出现文件；索引拥有独立的大小、文件数与忽略上限，不受阅读器单文件上限影响。
- Ask first: 新增文件监听依赖、改变忽略规则默认集合、调整扫描默认上限（暂定单文件 1 MB、文件数 20,000）。
- Never: 让 Worker 直接读取仓库文件；把截断或失败扫描当作完整扫描清理旧数据；持久化完整源码；跨出仓库根目录访问。

## Success Criteria

- 扫描仓库时跳过 `.git`、依赖目录、构建产物及符合 `.gitignore` 的路径，并将跳过/截断状态写入 `index_state` 反馈给界面。
- 仅当内容 SHA-256 或解析器/grammar/绑定器版本变化时重建该文件语法事实；mtime/size 只用于预筛，不能单独作为跳过重建的依据。
- 文件变化后在一个事务中删除该文件旧的作用域、符号、引用事实并写入新解析结果；失败时回滚且旧数据保留。
- 完整扫描按扫描代次删除未出现旧文件；截断或失败扫描标记 `partial`/`truncated` 且不删除旧行。
- 扫描在后台分片执行并上报进度，界面阅读不被长时间阻塞；可取消。
- 不支持语言记录 `unsupported`，语法错误记录 `parse_error`，其他文件继续索引。
- 同一仓库重复扫描不因普通查询触发全量重解析。

## Out of Scope (Deferred)

- 文件变更监听与增量重绑定：由 `incremental-indexing` 实现。
- 仓库移动路径迁移。
- 跨仓库扫描与合并。

## Open Questions

- 扫描上限默认值（单文件大小、文件数量）暂定如上，需在代表性仓库实测后校准。
