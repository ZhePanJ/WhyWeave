# ADR-002: 分支级 Diff 以 merge-base 和基线自动识别为事实基准

## 状态

Accepted（已接受）

## 日期

2026-12-18

## 背景

PRD 将第三方 AI 意图推断从“单轮快照对比”调整为“当前开发分支对比基线分支”，默认基线为 `main` 或 `master`，并要求多仓库项目空间分别展示各仓库分支范围。基线分支可能在未来继续前进，直接用两个分支端点做 diff 会把基线分支上的无关提交算进当前分支。

现有 `project-diff.js` 只读取本地分支并在本地 `master`、`main` 中选择目标，使用 `git diff target HEAD`，不识别远端默认分支，也没有 merge-base 和未提交开关；现有记录级推断仍依赖它和快照证据。

## 决策

- 新分支范围逻辑放在 `intent/src/main/git/`，使用 TypeScript 重新实现，不复用 `project-diff.js` 的 Diff 计算。
- 基线识别优先级：用户按仓库手动指定（`baseRefByRepository`，其次全局 `baseRef`） → `origin/HEAD` 指向的远端默认分支 → 本地 `main` → 本地 `master`；当前分支等于基线、detached HEAD、无提交或无 merge-base 时返回明确状态，不发起推断。
- 每个仓库返回 `hasUncommittedChanges` / `hasUntrackedFiles`，当对应开关未勾选时界面提示未纳入的工作区改动。
- 已提交差异统一使用 `merge-base(base, HEAD)..HEAD`；多仓库各自计算独立 `RepositoryScope`，单仓库失败不静默影响其他仓库状态展示。
- 未提交和未跟踪改动默认排除，仅在用户显式开启时加入，并记录 `includesUncommitted` 与工作区指纹。
- 大 Diff 按文件数、字符预算和忽略规则裁剪，输出截断与排除清单。
- 旧的 `project-diff.js` 保持原样，供现有左右差异查看和旧记录级流程继续使用。

## 备选方案

### 直接复用 `project-diff.js`

- 优点：少写 Git 代码。
- 缺点：目标分支选择和 diff 方式不满足 merge-base 要求，也没有 `origin/HEAD` 与未提交指纹；修改它会同时影响既有分支差异界面。
- 未采用：新功能需要独立语义和可测试的分支范围对象。

### 直接使用 `base..HEAD` 两端 diff

- 优点：命令简单。
- 缺点：基线分支后续提交会被计入当前分支差异，导致事实基准错误。
- 未采用：PRD 明确要求基于 merge-base 对比。

### 继续使用每轮快照作为 Diff 事实

- 优点：与现有捕获机制一致。
- 缺点：无法反映整条分支相对基线的完整变更，与 PRD 目标冲突。
- 未采用：快照只作为历史记录和证据来源保留。

## 后果

- 新实现需要独立覆盖 Git 异常、跨平台命令输出、重命名解析和截断测试。
- 分支范围与分支生命周期绑定，切换分支、rebase、基线变化都需要触发缓存失效。
- 旧分支差异查看与新分支意图推断未来可能出现两套 Git 逻辑，应在后续迭代评估是否统一抽取，但不在 V1 强行合并。

## 关联文档

- `docs/third-party-ai-code-intent-inference-tech-design.md`
- `docs/third-party-ai-code-intent-inference-prd.md`
