# Spec: symbol-binder — V1

## Objective

在单个仓库边界内，根据缓存的语法事实把引用点绑定到声明符号：优先词法作用域，其次导入/模块路径，再依据静态类型线索；无法唯一确定时保留候选或标记未解析。为精确引用计数、引用位置、调用层级和类型依赖提供可解释的绑定结果。

## Tech Stack

- 纯 Node 逻辑，读取并写入 `index.sqlite` 的 `symbols`、`reference_sites`、`reference_bindings`、`reference_candidates`。
- 解析状态：`resolved`、`ambiguous`、`unresolved`、`unsupported`。
- 解析方法：`lexical_scope`、`import_path`、`static_type`。

## Commands

```sh
Test: node --test tests/binder/
Dev: npm start
Package: npm run package:dir
```

## Project Structure

```text
code-index/binder/
  binder.js      单仓库绑定入口与优先级调度
  lexical.js     词法作用域与遮蔽
  modules.js     import/alias/export 与项目内模块路径解析
  types.js       接收者类型、方法签名、继承与实现关系线索
  candidates.js  候选收集、排序与原因记录
tests/binder/
```

## Code Style

```js
// 2026-12-16 pj 创建：仓库内引用绑定优先级调度
'use strict';

/**
 * 按优先级为单个引用点确定绑定结果。
 * 输入：引用点、同仓库语法事实索引；输出：绑定记录或候选列表。
 */
function bindReference(site, index) {
  // lexical -> import/module -> static type -> candidates/unresolved
}
```

CommonJS、两空格缩进；新建文件写头注释；超过 15 行的函数说明用途、输入与输出。

## Testing Strategy

`node:test` 覆盖：局部变量/参数与当前类型声明遮蔽外部同名符号；import、别名、重导出与相对模块路径；跨文件方法调用与静态类型接收者；继承/实现关系；同名不同作用域不合并；歧义进入候选且不增加精确计数；声明本身不计为引用；接口调用保留接口方法；跨仓库导入不解析到另一仓库；重建文件后待解析绑定重新绑定。端到端用样例仓库经 `index-query-ipc` 手动验证。

## Boundaries

- Always: 绑定只使用当前仓库数据；保存解析状态、解析方法与置信等级；歧义保留候选与原因；重建文件后先置失效绑定待解析再重新绑定；解析使用 `symbols(name)`、`symbols(qualified_name)` 等索引查询。
- Ask first: 增加新解析方法或状态枚举、改变引用角色集合。
- Never: 按同名标识符直接计入精确引用数；推断运行时实现类或依赖注入目标；合并项目空间内多个仓库的符号图。

## Success Criteria

- 词法作用域优先：局部变量、参数、当前类型内声明优先绑定，常见遮蔽场景正确。
- 导入与模块路径：显式 import、别名、export 及仓库内相对模块路径能解析到目标文件或符号。
- 静态类型线索：接收者类型、方法签名、继承/实现足够明确时绑定调用或类型目标。
- 多个兼容目标保存为 `ambiguous` 候选及原因；无可靠目标为 `unresolved`；不支持语言为 `unsupported`。
- 精确引用数只统计 `resolved` 且绑定到目标符号的引用点；声明不存为引用点；候选不加入精确计数。
- `call` 引用点可组织调用层级：出边为被调用方、入边为调用方，同一调用方到同一目标可汇总次数。
- 接口调用静态目标为接口方法；跨仓库 import/调用显示为外部或未解析。
- 仅基于已缓存语法事实重绑定时不重新解析未变化文件。

## Out of Scope (Deferred)

- 反射、运行时注册、依赖注入容器绑定推断。
- 跨仓库导航与符号合并。
- 按导出名/模块路径缩小受影响重绑定范围：首版全仓重新绑定。
- 完整类型检查器或第三方语言服务器协议接入。

## Open Questions

- 各语言的具体导入/导出与类型线索规则范围需在实现时按 Java、JavaScript、Python 样例逐项定义并纳入能力测试。
