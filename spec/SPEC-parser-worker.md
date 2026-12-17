# Spec: parser-worker — V1

## Objective

在主进程之外运行独立的 Parser Worker，负责 `web-tree-sitter` 初始化、按需加载语言 grammar、解析单个文件并提取归一化语法事实（声明、作用域、引用点、结构关系）。Worker 不访问文件系统，只接收主进程传入的仓库相对路径与文本，避免大型扫描阻塞界面。

支持语言：Java、JavaScript、Python。

## Tech Stack

- Node `worker_threads`，由 Electron 主进程懒启动。
- `web-tree-sitter` 运行时与 `Language.load()` 按需加载；WASM 由主进程通过统一 asset resolver 读取字节并传给 Worker 初始化，不依赖 URL 或相对路径。
- 每种语言维护独立适配器，把语法节点归一化为统一事实结构。

## Commands

```sh
Prepare assets: npm run grammars:prepare
Test: node --test tests/parser/
Dev: npm start
Package: npm run package:dir
```

## Project Structure

```text
code-index/parser/
  worker.js           Worker 入口：初始化运行时、懒加载 grammar、解析请求
  worker-client.js    主进程侧 Worker 生命周期、请求/响应与超时管理
  adapters/java.js    Java 语法事实适配器
  adapters/javascript.js
  adapters/python.js
  adapters/index.js   扩展名到语言与适配器的映射
tests/parser/
```

归一化事实结构至少包含：声明（名称、类别、签名、所属作用域、字节范围与行列范围）、作用域树（种类、父子关系、范围）、引用点（名称、角色、所属作用域与所属函数/类型、范围）、结构关系（import、call、extends、implements、type_use）。角色取 `read`、`write`、`call`、`type_use`、`import`、`extends`、`implements`。注释、字符串与声明节点名称不作为普通引用点。

## Code Style

```js
// 2026-12-16 pj 创建：Worker 协议入口与解析调度
'use strict';

const { parentPort } = require('node:worker_threads');

/**
 * 处理单次解析请求并返回可序列化事实或错误状态。
 * 输入：请求对象（relativePath、language、text）；输出：响应对象。
 */
function handleParse(request) {
  // 查缓存 grammar/parser，解析语法树，调用语言适配器，释放语法树
}
```

CommonJS、两空格缩进；新建文件写头注释；超过 15 行的函数写清用途、输入与输出。

## Testing Strategy

`node:test` 使用真实 WASM 解析内嵌样例代码，覆盖三种语言：声明与作用域范围、局部变量遮蔽、注释/字符串不计入引用、调用与类型使用角色、继承/实现/导入关系、语法错误返回 `parse_error`、未知扩展名返回 `unsupported`、grammar 懒加载次数与缓存复用。打包环境加载由 `grammar-assets` 的冒烟校验与手动清单共同覆盖。

## Boundaries

- Always: 主进程提供文本与相对路径；按需加载语言 grammar 一次并缓存 grammar、parser、查询；解析后释放语法树与临时查询结果；Worker 输出仅可序列化数据。
- Ask first: 新增语言适配器、增加第三方解析依赖、修改 Worker 协议。
- Never: Worker 自行读取任意文件或访问仓库路径；启动时预加载全部 grammar；每个文件重新初始化 WASM；返回无法序列化的 Tree-sitter 对象。

## Success Criteria

- 首次请求时才启动 Worker 并初始化运行时；普通文件阅读不触发初始化。
- 只对仓库中实际出现的语言调用 `Language.load()`，同语言 grammar/parser/query 被复用。
- Java、JavaScript、Python 样例文件能输出完整的声明、作用域、引用点与结构关系；注释、字符串和声明节点名称不产生普通引用。
- 语法错误文件返回 `parse_error` 及原因；不在 manifest 的扩展名返回 `unsupported`，且不影响其他文件解析。
- 解析期间主进程事件循环不被大文件解析阻塞；Worker 返回内容可经结构化克隆传递。
- Worker 不持有文件系统访问路径，资源路径解析失败时给出明确错误并可由界面归入语法文件不可用状态。

## Out of Scope (Deferred)

- TypeScript/TSX、Vue、Svelte 脚本区等其他语言与混合文件。
- 反射、运行时注册、依赖注入等动态绑定推断。
- 全量类型检查或名称解析（由 `symbol-binder` 以轻量规则完成）。
- 多 Worker 并行池与内存压力下的 Worker 回收（回收策略在 `incremental-indexing`）。

## Open Questions

- 三种语言 Tree-sitter 查询的节点名称与语法细节需在实现时对照锁定 grammar 版本编写并用样例验证。
