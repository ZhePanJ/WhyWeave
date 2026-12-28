# WhyWeave

[English](README.md) · **简体中文**

**本地、只读的代码理解工作台。**

WhyWeave 把本地代码仓库、AI 编码会话和改动意图放在同一个项目空间里，帮助开发者理解代码“为什么这样写”，以及一次改动基于什么上下文发生。

它不是 Codex、Claude Code、Qoder 这类 AI 编程工具的替代品，也不是代码审核工具：WhyWeave 不负责生成代码、修改代码或给代码评审打分，而是负责**阅读、关联和解释**。

[下载安装](#下载安装) · [Quick Start](docs/quick-start.zh-CN.md) · [Hook 扩展实现手册](docs/hook-extension-guide.zh-CN.md) · [English Hook guide](docs/hook-extension-guide.md)

## 界面截图

![代码引用演示：点击 applyFilters 的引用数，查看已解析引用并跳转到 board.js 中的调用位置](assets/screenshots/code-references.gif)

*代码引用：点击声明行末尾的引用数查看已解析引用，并直接跳转到调用位置。*

![代码阅读与引用](assets/screenshots/code-reading.png)

*代码阅读：只读浏览文件，查看声明与已解析引用，并在多个打开的文件之间切换。*

![变更理解](assets/screenshots/change-understanding.png)

*变更理解：查看捕获的用户输入、最后回复、结构化作者说明，以及改动涉及的代码位置。*

![搜索工作区](assets/screenshots/workspace-search.png)

*搜索工作区：在项目空间中搜索文件路径和内容，并在阅读器中打开结果。*

截图使用合成的演示仓库与合成 Hook 会话。

## 下载安装

预构建安装包发布在 [GitHub Releases](../../releases) 页面。

| 平台 | 安装包 | 说明 |
| --- | --- | --- |
| macOS（Apple Silicon） | DMG / ZIP（`arm64`） | 适用于 Apple Silicon 芯片 Mac |
| macOS（Intel） | DMG / ZIP（`x64`） | 适用于 Intel 芯片 Mac |
| Windows（x64） | NSIS 安装包 | 在 Windows 机器上单独构建并发布到 Releases |
| Linux（x64） | AppImage | 实验性支持；由 Linux AppImage GitHub Actions 工作流构建，尚未在实体 Linux 桌面验证 |

**未签名构建说明**：当前版本未进行代码签名，也未做公证。

- **macOS**：首次启动可能被 Gatekeeper 拦截。请在“访达 → 应用程序”中右键点击 WhyWeave，选择“打开”并确认；如果仍被拦截，可移除隔离属性：
  ```sh
  xattr -dr com.apple.quarantine /Applications/WhyWeave.app
  ```
- **Windows**：Microsoft Defender SmartScreen 可能提示“Windows 已保护你的电脑”，点击“更多信息 → 仍要运行”。
- **Linux**：AppImage 为实验性支持，尚未在实体 Linux 桌面验证；可能需要 FUSE（Ubuntu 24.04+ 安装 `libfuse2`），或使用 `--appimage-extract-and-run` 运行。

更多下载与版本说明见 [GitHub Releases](../../releases)。如果希望从源码运行，请参阅 [Quick Start](docs/quick-start.zh-CN.md)。

## WhyWeave 是什么

- **代码阅读器**：以只读方式浏览本地仓库，支持多标签、分屏、Markdown 预览、工作区内容搜索。
- **静态代码索引**：为 JavaScript、Java、Python 建立声明与引用关系，展示引用计数并支持声明与引用之间跳转。
- **AI 改动意图捕获**：通过 Hook 记录 Qoder、Codex 会话中的用户输入、最后回复和改动时工作区快照，解析并展示可确认的作者说明。
- **变更理解**：把 AI 自述、改动时 diff、项目资料和可选的第三方模型推断放在一起，帮助理解一次改动的来龙去脉。
- **多仓库项目空间**：把同一产品的多个本地仓库组织在一个空间里浏览、搜索和切换。
- **内嵌终端**：在项目仓库根目录打开终端，用快捷命令启动 AI 编码命令行工具。
- **本地优先**：项目空间、索引、Hook 采集数据、快照和确认记录默认保存在本机；只有你主动配置并触发模型调用时，相关材料才会发送到你配置的 OpenAI 兼容接口。

## 不是什么

| 工具类型 | 主要目标 | WhyWeave 的区别 |
| --- | --- | --- |
| AI 编程工具（Codex、Claude Code、Qoder 等） | 在会话中生成、修改和执行代码 | WhyWeave 不生成也不修改代码；它帮助人理解已有代码和改动上下文 |
| 代码审核 / PR Review 工具 | 判断缺陷、风格问题和是否可合并 | WhyWeave 不做通过/拒绝结论；它整理意图、证据和代码上下文 |
| 代码搜索索引 | 找到文件或符号位置 | WhyWeave 把找到的代码与改动原因、会话上下文和项目资料关联起来 |

## 为什么是只读的

WhyWeave 的定位是**代码理解工具**，不是编程工具。只读设计不是能力缺失，而是边界：

- **避免误改**：阅读、定位、查看引用和历史快照不会意外修改工作区，开发者可以放心把它当作理解代码的入口。
- **不改写证据**：变更理解依赖改动发生时捕获的 Git 快照和会话记录。如果阅读器本身也能编辑，理解对象和证据容易混在一起。
- **把“改代码”留给专业工具**：需要修改代码时，可以在 WhyWeave 的内嵌终端里启动 Qoder、Codex 等命令行工具；WhyWeave 负责理解，AI 编码工具负责执行。

## 当前如何支持 AI coding

目前 WhyWeave 对 AI coding 的支持方式是**内嵌终端 + 终端快捷命令**：在项目空间中打开终端，配置并点击快捷命令，在仓库根目录启动 Qoder、Codex 或其他命令行工具。WhyWeave 不替代这些工具，也不拦截它们的编辑行为。

后续可能考虑集成某个 AI coding 工具的 SDK，以提供更深的会话与上下文协作；当前版本尚未实现 SDK 集成。

## 当前能力

### 项目空间与阅读器

- 创建项目空间时选择一个或多个本地 Git 仓库。
- 只读代码阅读器支持文件树、标签页、向右分屏、Markdown 预览与源码切换。
- 工作区搜索支持按文件路径和文件内容检索，并跳转到阅读器位置。
- 支持浅色、深色、跟随系统主题，以及简体中文 / English 界面语言。

### 静态代码索引

- 本地 Tree-sitter 索引，首批支持 JavaScript、Java、Python。
- 声明行展示已解析引用计数，可查看引用列表并跳转；引用按已解析、可能候选、未解析和不支持分组。
- 后台建立增量索引，不阻塞项目空间创建和文件阅读；索引缓存有容量与闲置清理策略。
- 索引数据保存在本机用户数据目录的 `code-index/v1/`，不保存完整源码，不跨仓库解析关系。

详细设计与限制见 [Tree-sitter 代码索引设计](docs/tree-sitter-code-index-design.md)。

### Hook 与变更理解

- 通过独立命令行程序 `whyweave-hook` 接入 **Qoder** 和 **Codex**。
- 采集 `SessionStart`、`UserPromptSubmit`、`Stop` 三个标准化生命周期事件。
- 在事件发生时捕获工作区相对 HEAD 的 Git 快照，记录变更文件、未跟踪文件和排除项。
- 只保存白名单字段，不保存完整转录、工具调用、环境变量或凭据；快照排除 `.git`、依赖/构建目录、疑似密钥文件、二进制文件和大文件。
- 从 AI 最后回复中解析 `### WhyWeave 作者说明` 或 `### WhyWeave Author Note`，展示作者自述、决策与代码位置，并支持开发者确认。
- 在 **设置 → Hook 配置** 中检测项目空间仓库的 `AGENTS.md` / `CLAUDE.md`，经用户预览确认后初始化缺失的作者说明指令区块或补充 `@AGENTS.md` 导入，也支持复制模板手动添加；基础 Hook 捕获不依赖该指令。
- 配置 OpenAI 兼容模型后，可生成两类可核验的代码意图推断：记录详情中的“代码意图推断”基于捕获的用户输入、最后回复和改动时快照 diff（支持合并关联变更）；“变更理解 → 推断”页签中的分支意图推断基于当前分支相对基线 / merge-base 的 diff、项目资料和 Hook 记录等证据。推断与作者自述始终分开标注来源。

Hook 安装与配置见 [Codex Hook 指南](docs/install-codex-hook.md)、[Qoder Hook 指南](docs/install-qoder-hook.md)，扩展新工具见 [Hook 扩展实现手册](docs/hook-extension-guide.zh-CN.md)。

### 项目资料与项目变更

- 项目资料支持在本机项目空间中保存 Markdown 需求或方案，作为分支意图推断的文档证据。
- 项目变更页按仓库选择目标本地分支，逐文件对比当前分支与目标本地分支的已提交内容，左侧为当前分支文件，右侧为目标分支文件。

## 快速开始

从 [GitHub Releases](../../releases) 下载安装包，或从源码启动：

```sh
npm install
npm start
```

启动后创建项目空间、选择仓库，即可开始只读阅读。完整操作步骤（包含 Hook 安装、内嵌终端启动 AI coding 命令行、模型配置与常见问题）见 [Quick Start](docs/quick-start.zh-CN.md)。

## 开发与验证

环境要求：Node.js、npm、Git；构建 Hook 可执行文件另需在 `hook/` 下安装依赖。

```sh
npm install                # 安装根依赖
npm start                  # 构建工作区并启动 Electron
npm test                   # node:test 自动化测试
npm run grammars:prepare   # 生成/校验 tree-sitter 语法资源
npm run package:dir        # 构建未打包应用目录（含 Hook sidecar）
npm run package            # 构建当前平台可分发产物
npm run package:mac:arm64  # 构建 macOS Apple Silicon 安装包
npm run package:mac:x64    # 构建 macOS Intel 安装包
npm run package:win        # 在 Windows 上构建 Windows x64 NSIS 安装包
npm run package:linux      # 在 Linux 上构建 Linux x64 AppImage
```

macOS 安装包配置为不签名、不公证（`identity: null`、`notarize: false`）。当前发布流程中的 Windows 和 Linux 安装包也未签名；各平台安全提示见 [下载安装](#下载安装)，完整发布流程见 [发布指南](docs/release.zh-CN.md)。

Hook writer 独立维护在 `hook/`：

```sh
npm install --prefix hook
npm run hook:build
npm run hook:package
```

Hook 运行时需要系统中有 Git 来采集仓库状态；打包后会作为独立可执行文件放在 `resources/whyweave-hook/`。详见 [hook/README.zh-CN.md](hook/README.zh-CN.md)。

## 当前尚未完成、后续可能做的能力

以下能力**当前版本尚未实现**，属于可能演进方向，不代表已承诺的交付时间：

- **代码地图**：以更结构化的视图展示模块、依赖和理解路径。
- **变更影响分析**：基于代码关系分析一次改动可能影响哪些调用方和功能。
- **AI 改动意图时间线与审阅**：在现有捕获记录基础上提供跨会话的时间线和审阅流程。
- **任务导向的代码阅读路径**：围绕具体任务或问题组织阅读顺序，而不是只给搜索结果。
- **给 AI 工具的上下文包**：把代码、改动意图和项目资料整理成可交给外部 AI 工具的上下文。
- **文档 / 设计约束与代码漂移检查**：对照需求、设计文档和实现，提示已经偏离约束的代码。
- **AI coding SDK 集成**：当前通过内嵌终端运行 AI coding 命令行，未来可能考虑集成某个工具 SDK。

## 已知限制

- 静态代码索引首批只覆盖 JavaScript、Java、Python；不推断反射、依赖注入或运行时动态分发；跨仓库 import / 调用不解析。
- Hook 当前只支持 Qoder 和 Codex。其他工具是否容易扩展取决于其是否提供命令 Hook、JSON stdin、可配置生命周期事件和稳定的会话标识，详见扩展手册中的接入评估。
- 变更 diff 来自改动发生时捕获的快照，不代表当前最新工作区。
- 代码意图推断需要用户自行配置 OpenAI 兼容模型，且推断是 AI 生成的解释，不能替代开发者确认。
- 项目没有要求登录或云端账户；不配置模型时，WhyWeave 仍可作为本地阅读器、索引器和 Hook 记录查看器使用。

## 隐私说明

- 项目空间配置、代码索引、Hook 采集记录、快照、作者说明确认记录和项目资料保存在本机。
- Hook 只持久化事件白名单字段；诊断记录不包含 prompt、回复或源码。
- 若配置了外部模型并主动触发生成或推断，对应请求会发送到该模型接口；请按所在组织的安全要求选择模型服务。
- 不得在仓库中提交凭据、token 或本机相关的密钥。

## 贡献

开发环境、测试、编码约定与 PR 规范见 [CONTRIBUTING.md](CONTRIBUTING.md)，安全问题请按 [SECURITY.md](SECURITY.md) 私下报告。

- 提交前运行 `npm test`；涉及 Hook 的改动至少运行 `npm run hook:build`，并按扩展手册完成手动验证。
- 提交信息使用简短祈使句。
- 新增 AI 编程工具 Hook 支持前，请先阅读 [Hook 扩展实现手册](docs/hook-extension-guide.zh-CN.md)，保持适配器层与存储/快照层边界。
- 提交前运行 `git status --short`，确认未包含构建产物、采集数据、凭据或本机配置。
