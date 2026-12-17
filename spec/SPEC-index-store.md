# Spec: index-store — V1

## Objective

为代码索引提供本地 SQLite 持久层：按仓库隔离的目录库 `catalog.sqlite` 与单仓库 `index.sqlite`，包含 schema 与迁移版本、仓库身份、索引状态、事务写入能力，以及按容量和闲置期限的 LRU 淘汰。索引是派生缓存，不修改源码仓库，不保存完整源码。

用户故事：用户的多个项目空间引用多个仓库，每个仓库拥有独立索引库；长期使用后缓存受磁盘预算约束，最久未使用的非活动仓库索引被清理，再次访问时自动重建。

## Tech Stack

- Electron 45 内置 Node 24 的 `node:sqlite`（`DatabaseSync`），无原生依赖，无需 ABI 重编译。
- 数据库目录：`<app.getPath('userData')>/code-index/v1/`，包含 `catalog.sqlite` 与 `repositories/<repo_id>/index.sqlite`。
- 启用 `PRAGMA foreign_keys = ON`、`journal_mode = WAL`、`busy_timeout`。

## Commands

```sh
Test: node --test tests/store/           # 全部测试：npm test
Dev: npm start
Package check: npm run package:dir
```

## Project Structure

```text
code-index/store/
  catalog.js       目录库 repository_cache 读写与仓库元数据
  repository.js    单仓库库连接、事务与 schema 初始化
  migrations.js    迁移定义与 PRAGMA user_version 迁移执行
  eviction.js      LRU 容量与闲置淘汰
tests/store/       node:test 单元测试
```

## Code Style

```js
// 2026-12-16 pj 创建：单仓库索引库连接与事务封装
'use strict';

const { DatabaseSync } = require('node:sqlite');

/**
 * 在单个事务中执行写操作；失败时回滚并重新抛出。
 * 输入：db 连接与同步写函数；输出：写函数返回值。
 */
function inTransaction(db, fn) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = fn();
    db.exec('COMMIT');
    return result;
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}
```

命名使用描述性 camelCase，主进程代码保持 CommonJS 与两空格缩进；新建文件头注释写明创建日期、创建者与作用；超过 15 行的函数写清用途、输入与输出。

## Testing Strategy

使用 `node:test`，每个用例在 `os.tmpdir()` 下创建独立临时目录与数据库，结束后删除。覆盖 schema 幂等、唯一约束、事务回滚、仓库隔离、仓库身份稳定性、容量统计含 `-wal`/`-shm`、淘汰流程与 `evicted` 标记。无覆盖率门槛。

## Boundaries

- Always: 用事务完成多行写入；写操作经单一索引服务串行执行；容量统计包含 SQLite 主文件与 `-wal`、`-shm`；清理只删除派生索引及 sidecar。
- Ask first: 新增 SQLite 依赖或原生模块；变更已发布 schema 的非兼容字段。
- Never: 写入项目空间元数据到仓库库；删除仓库源码或项目空间元数据；把仓库数组下标作为持久 ID。

## Success Criteria

- 首次打开与重复打开均能幂等创建目录库和仓库库 schema，`user_version` 记录迁移版本。
- `repo_id` 由规范化真实根路径稳定派生；不同路径仓库即使目录名相同也互相隔离；路径唯一约束生效。
- `files`、`scopes`、`symbols`、`reference_sites`（含 `detail` 解析线索列）、`reference_bindings`、`reference_candidates`、`index_state` 及关键唯一约束符合设计文档 5.2。
- 删除项目空间不直接删除仓库缓存。
- 达到容量预算或闲置期限时，能按 `last_accessed_at` 淘汰最久未使用的非活动仓库：关闭连接后删除 `index.sqlite` 及 sidecar，目录库标记为 `evicted` 并保留身份与访问元数据。
- 活动、正在索引或有未完成任务的仓库不参与淘汰；单个活动仓库临时超出预算时保留。
- `last_accessed_at` 仅由显式访问入口更新，不因状态轮询变化。
- 暂定默认值可配置：总容量 512 MB、闲置 30 天；实现中实测后允许调整。

## Out of Scope (Deferred)

- 仓库移动后的索引迁移：路径变化视为新仓库。
- 跨仓库关系表：关系索引按仓库隔离。
- SQLite 在线 `VACUUM` 回收方案：按仓库分库直接删除文件。
- 设置界面：本模块只消费配置值。

## Open Questions

- 容量、闲置期与单仓库大小默认值的最终取值需在代表性仓库实测后确定；暂定值见验收标准。
