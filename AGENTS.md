# 仓库开发规范

## 项目结构与模块组织

Electron 主进程位于 `main.js`；窗口界面位于 `index.html` 与 `styles.css`。独立的 TypeScript Hook writer 位于 `hook/src/`，拥有自己的包管理清单。Electron Builder 在打包时排除 `hook/`，并将单独构建的可执行文件复制到 `resources/whyweave-hook/`。

## 构建、测试与开发命令

先执行 `npm install`，再执行 `npm start` 启动 Electron。`npm run package:dir` 会构建 Hook sidecar 并生成未打包的 Electron 应用；`npm run package` 则构建适用于宿主平台的可分发产物。Hook 构建工具需在 `hook/` 下单独安装。项目没有自动化测试套件。提交前使用 `git status --short` 检查改动的文件。

## 编码风格与命名约定

JavaScript、HTML、CSS 与 TypeScript 统一使用两个空格缩进。命名应保持描述性，Electron 主进程沿用现有的 CommonJS 风格。Hook 的 TypeScript 按严格模式编译。项目未配置格式化工具或 linter。

## 注释约束

- 新建代码文件时，必须在文件头部写注释，说明文件创建时间（YYYY-MM-DD）、创建者以及文件的大概作用。
- 方法（函数）超过一定行数（暂定 15 行）时，必须为其写注释，说明方法的用途、输入与输出。
- 修改带有注释的方法时，必须同步更新对应注释，确保注释与实现保持一致。

## 作者说明

当本轮存在代码变更时，请在最终回复末尾附上一段简短、结构化的作者说明，标题固定为 `### WhyWeave 作者说明`。说明只总结当前任务材料中能直接观察到的目标、实现选择和依据，不输出隐藏推理过程，也不评价实现是否合理或正确。没有代码变更的会话不要求生成说明。

- 只填写能直接观察到的仓库相对路径、符号和行号；`snapshot_id`、Git commit、仓库内部 ID 和片段哈希由 Hook/WhyWeave 关联和计算，不要猜测或填写。
- 无法确认的原因写 `未记录`，对应 `basis` 使用 `not_recorded`。
- 说明是 AI 自述，不代表开发者已经确认。

```json
{
  "schema_version": 1,
  "kind": "whyweave_author_note",
  "goal": "本次变更要完成的目标",
  "implementation_summary": "实际代码行为变化的简短描述",
  "decisions": [
    {
      "choice": "一项具体实现选择",
      "reason": "当前材料明确记录的原因，或“未记录”",
      "basis": "project_material",
      "code_refs": [
        {
          "path": "src/example.ts",
          "symbol": "exampleSymbol",
          "line_start": 10,
          "line_end": 20
        }
      ]
    }
  ]
}
```

- `goal`：概括任务目的，不复述全部需求。
- `implementation_summary`：只说代码做了什么，不评价好坏。
- `decisions`：重要实现选择列表；没有值得单独说明的选择时为空数组。
- `decisions[].reason`：有材料支持的原因；没有记录时写 `未记录`，不得猜测。
- `decisions[].basis`：取 `user_prompt`、`project_material`、`session_context` 或 `not_recorded`。
- `decisions[].code_refs`：支持或体现该选择的代码位置；没有可定位代码时为空数组。`path` 使用仓库相对路径并以 `/` 分隔；`symbol` 无法识别时为 `null`；`line_start`、`line_end` 从 1 开始且包含末行，无法确定时为 `null`。

## 测试规范

项目未配置测试框架或测试套件。Hook 相关改动至少应通过 `npm run hook:build` 编译；如涉及 Codex/Qoder 捕获流程，请在变更说明中补充手动验证步骤。

## 提交与 Pull Request 规范

提交信息使用简短祈使句（例如 `Add standalone Hook writer`）。Pull Request 需说明改动内容及其动机，列出已执行的验证，关联相关 issue；涉及可见 UI 改动时附上截图。

## 配置与密钥

不得提交凭据、token 或与本机相关的密钥。项目需要环境变量时，提供安全的示例配置；说明所需的配置步骤，但不要包含真实密钥值。
