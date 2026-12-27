// 创建时间：2026-12-25
// 创建者：pj
// 作用：检测项目空间仓库的 AGENTS.md / CLAUDE.md 作者说明指令，并生成需用户确认的项目指令初始化写入计划。

const fsPromises = require('node:fs/promises');
const path = require('node:path');

const AGENTS_FILE = 'AGENTS.md';
const CLAUDE_FILE = 'CLAUDE.md';
const SPACE_METADATA_FILE = 'space.json';
const MANAGED_BLOCK_START = '<!-- whyweave:author-note:start -->';
const MANAGED_BLOCK_END = '<!-- whyweave:author-note:end -->';
const AUTHOR_NOTE_HEADINGS = ['WhyWeave 作者说明', 'WhyWeave Author Note'];
const CLAUDE_AGENTS_IMPORT = '@AGENTS.md';
const INSTRUCTION_LANGUAGES = ['zh', 'en'];

const AUTHOR_NOTE_BLOCK = [
  MANAGED_BLOCK_START,
  '## WhyWeave 作者说明',
  '',
  '当本轮存在代码变更时，请在最终回复末尾附上一段简短、结构化的作者说明，标题固定为 `### WhyWeave 作者说明`。说明只总结当前任务材料中能直接观察到的目标、实现选择和依据，不输出隐藏推理过程，也不评价实现是否合理或正确。没有代码变更的会话不要求生成说明。',
  '',
  '- 只填写能直接观察到的仓库相对路径、符号和行号；`snapshot_id`、Git commit、仓库内部 ID 和片段哈希由 Hook/WhyWeave 关联和计算，不要猜测或填写。',
  '- 无法确认的原因写 `未记录`，对应 `basis` 使用 `not_recorded`。',
  '- 说明是 AI 自述，不代表开发者已经确认。',
  '',
  '```json',
  '{',
  '  "schema_version": 1,',
  '  "kind": "whyweave_author_note",',
  '  "goal": "本次变更要完成的目标",',
  '  "implementation_summary": "实际代码行为变化的简短描述",',
  '  "decisions": [',
  '    {',
  '      "choice": "一项具体实现选择",',
  '      "reason": "当前材料明确记录的原因，或“未记录”",',
  '      "basis": "project_material",',
  '      "code_refs": [',
  '        {',
  '          "path": "src/example.ts",',
  '          "symbol": "exampleSymbol",',
  '          "line_start": 10,',
  '          "line_end": 20',
  '        }',
  '      ]',
  '    }',
  '  ]',
  '}',
  '```',
  '',
  '- `goal`：概括任务目的，不复述全部需求。',
  '- `implementation_summary`：只说代码做了什么，不评价好坏。',
  '- `decisions`：重要实现选择列表；没有值得单独说明的选择时为空数组。',
  '- `decisions[].reason`：有材料支持的原因；没有记录时写 `未记录`，不得猜测。',
  '- `decisions[].basis`：取 `user_prompt`、`project_material`、`session_context` 或 `not_recorded`。',
  '- `decisions[].code_refs`：支持或体现该选择的代码位置；没有可定位代码时为空数组。`path` 使用仓库相对路径并以 `/` 分隔；`symbol` 无法识别时为 `null`；`line_start`、`line_end` 从 1 开始且包含末行，无法确定时为 `null`。',
  MANAGED_BLOCK_END,
  '',
].join('\n');

const AUTHOR_NOTE_BLOCK_EN = [
  MANAGED_BLOCK_START,
  '## WhyWeave Author Note',
  '',
  'When this turn includes code changes, append a brief, structured author note to the end of your final reply, with the fixed heading `### WhyWeave Author Note`. Summarize only the goal, implementation choices, and rationale directly observable in the current task material. Do not reveal hidden reasoning or evaluate whether the implementation is reasonable or correct. Turns without code changes do not require an author note.',
  '',
  '- Include only repository-relative paths, symbols, and line numbers that are directly observable; `snapshot_id`, Git commits, internal repository IDs, and snippet hashes are associated and computed by Hook/WhyWeave—do not guess or fill them in.',
  '- When the reason cannot be confirmed, write `not recorded` and set `basis` to `not_recorded`.',
  '- The note is the AI\'s self-description and does not mean the developer has confirmed it.',
  '',
  '```json',
  '{',
  '  "schema_version": 1,',
  '  "kind": "whyweave_author_note",',
  '  "goal": "The goal of this change",',
  '  "implementation_summary": "A brief description of the actual code behavior changes",',
  '  "decisions": [',
  '    {',
  '      "choice": "A specific implementation choice",',
  '      "reason": "A reason explicitly recorded in the current material, or not recorded",',
  '      "basis": "project_material",',
  '      "code_refs": [',
  '        {',
  '          "path": "src/example.ts",',
  '          "symbol": "exampleSymbol",',
  '          "line_start": 10,',
  '          "line_end": 20',
  '        }',
  '      ]',
  '    }',
  '  ]',
  '}',
  '```',
  '',
  '- `goal`: Summarize the purpose of the task without restating every requirement.',
  '- `implementation_summary`: Describe only what the code does; do not evaluate whether it is good or bad.',
  '- `decisions`: Important implementation choices; use an empty array when nothing needs to be called out.',
  '- `decisions[].reason`: A reason supported by the material; write `not recorded` when none is recorded, and do not guess.',
  '- `decisions[].basis`: One of `user_prompt`, `project_material`, `session_context`, or `not_recorded`.',
  '- `decisions[].code_refs`: Code locations that support or illustrate the choice; use an empty array when no location can be identified. `path` is repository-relative using `/`; `symbol` is `null` when it cannot be identified; `line_start` and `line_end` are 1-based inclusive, or `null` when unknown.',
  MANAGED_BLOCK_END,
  '',
].join('\n');

// 规范化项目指令语言，仅支持英文，其余值统一回退为中文。
// 输入：language 语言标识；输出：'zh' 或 'en'。
function normalizeInstructionLanguage(language) {
  const normalized = typeof language === 'string' ? language.trim().toLowerCase() : '';
  return INSTRUCTION_LANGUAGES.includes(normalized) ? normalized : 'zh';
}

// 返回可复制的指定语言标准作者说明指令区块。
// 输入：language 语言标识，默认中文；输出：Markdown 指令文本。
function getProjectInstructionTemplate(language = 'zh') {
  return normalizeInstructionLanguage(language) === 'en' ? AUTHOR_NOTE_BLOCK_EN : AUTHOR_NOTE_BLOCK;
}

// 判断文本是否已包含 WhyWeave 作者说明指令，兼容受管标记和中英文标题加 JSON 结构的写法。
// 输入：content 文件文本；输出：是否已包含指令。
function hasAuthorNoteInstruction(content) {
  if (typeof content !== 'string' || content.length === 0) return false;
  if (content.includes(MANAGED_BLOCK_START)) return true;
  return AUTHOR_NOTE_HEADINGS.some((heading) => content.includes(heading))
    && (content.includes('whyweave_author_note') || content.includes('schema_version'));
}

// 判断 CLAUDE.md 是否已引用 AGENTS.md。
// 输入：content CLAUDE.md 文本；输出：是否包含 @AGENTS.md 导入。
function hasAgentsImport(content) {
  if (typeof content !== 'string' || content.length === 0) return false;
  return /(^|\s)@(?:\.\/)?AGENTS\.md(?=\s|$)/u.test(content);
}

// 读取存在的指令文件；不存在返回 null，其他读取错误继续抛出。
// 输入：filePath 文件路径；输出：文件文本或 null。
async function readTextIfExists(filePath) {
  try {
    return await fsPromises.readFile(filePath, 'utf8');
  } catch (error) {
    if (error.code === 'ENOENT') return null;
    throw error;
  }
}

// 在已有文本末尾追加内容并保留原内容与换行风格；空文件直接返回追加内容。
// 输入：existing 已有文本或 null、addition 要追加的文本；输出：合并后的完整文本。
function appendInstructionContent(existing, addition) {
  const newline = typeof existing === 'string' && existing.includes('\r\n') ? '\r\n' : '\n';
  const normalized = addition.replace(/\r\n/gu, '\n').replace(/\n/gu, newline);
  const additionText = normalized.endsWith(newline) ? normalized : `${normalized}${newline}`;
  if (typeof existing !== 'string' || existing.trim().length === 0) return additionText;
  return `${existing.replace(/\s+$/u, '')}${newline}${newline}${additionText}`;
}

// 检查仓库根目录的 AGENTS.md / CLAUDE.md，生成初始化写入计划而不修改文件。
// 输入：repositoryPath 仓库根目录、language 指令语言，默认中文；输出：包含状态、待写文件和预览文本的计划对象。
async function buildProjectInstructionPlan(repositoryPath, language = 'zh') {
  const instructionBlock = getProjectInstructionTemplate(language);
  const resolvedPath = path.resolve(repositoryPath);
  const metadata = await fsPromises.stat(resolvedPath);
  if (!metadata.isDirectory()) {
    const error = new Error('仓库路径不是目录。');
    error.code = 'ENOTDIR';
    throw error;
  }
  const agentsPath = path.join(resolvedPath, AGENTS_FILE);
  const claudePath = path.join(resolvedPath, CLAUDE_FILE);
  const [agentsContent, claudeContent] = await Promise.all([
    readTextIfExists(agentsPath),
    readTextIfExists(claudePath),
  ]);
  const agentsConfigured = hasAuthorNoteInstruction(agentsContent);
  const claudeConfigured = hasAuthorNoteInstruction(claudeContent);
  const claudeImportsAgents = hasAgentsImport(claudeContent);
  const files = [];

  if (!agentsConfigured) {
    const action = agentsContent === null ? 'create' : 'append';
    files.push({
      relativePath: AGENTS_FILE,
      path: agentsPath,
      action,
      previewContent: instructionBlock,
    });
  }
  if (claudeContent !== null && !claudeConfigured && !claudeImportsAgents) {
    files.push({
      relativePath: CLAUDE_FILE,
      path: claudePath,
      action: 'append-import',
      previewContent: `${CLAUDE_AGENTS_IMPORT}\n`,
    });
  }

  let status = 'configured';
  if (!agentsConfigured) {
    status = agentsContent === null ? 'missing-file' : 'missing-instruction';
  } else if (files.length > 0) {
    status = 'claude-import-only';
  }

  return {
    ok: true,
    path: resolvedPath,
    name: path.basename(resolvedPath),
    status,
    agentsExists: agentsContent !== null,
    claudeExists: claudeContent !== null,
    files,
  };
}

// 读取项目空间目录下的所有唯一仓库，解析失败的空间跳过不影响其他空间。
// 输入：spacesDirectory 项目空间根目录；输出：去重后的仓库列表和空间名信息。
async function listProjectInstructionRepositories(spacesDirectory) {
  let entries;
  try {
    entries = await fsPromises.readdir(spacesDirectory, { withFileTypes: true });
  } catch (error) {
    if (error.code === 'ENOENT') return { ok: true, repositories: [] };
    return { ok: false, repositories: [], message: `无法读取项目空间目录：${error.message}` };
  }

  const repositories = [];
  const repositoriesByPath = new Map();
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    try {
      const raw = await fsPromises.readFile(
        path.join(spacesDirectory, entry.name, SPACE_METADATA_FILE),
        'utf8',
      );
      const metadata = JSON.parse(raw);
      if (!Array.isArray(metadata?.repositories)) continue;
      for (const repository of metadata.repositories) {
        if (typeof repository?.path !== 'string' || !repository.path.trim()) continue;
        const resolvedPath = path.resolve(repository.path);
        const key = process.platform === 'win32' ? resolvedPath.toLowerCase() : resolvedPath;
        const existing = repositoriesByPath.get(key);
        const spaceName = typeof metadata.name === 'string' && metadata.name.trim()
          ? metadata.name
          : null;
        if (existing) {
          if (spaceName && !existing.spaceNames.includes(spaceName)) {
            existing.spaceNames.push(spaceName);
          }
          continue;
        }
        const tracked = {
          path: resolvedPath,
          name: path.basename(resolvedPath),
          spaceNames: spaceName ? [spaceName] : [],
        };
        repositoriesByPath.set(key, tracked);
        repositories.push(tracked);
      }
    } catch {
      // 单个项目空间元数据损坏时跳过，不阻塞其他仓库检测。
    }
  }
  return { ok: true, repositories };
}

// 扫描项目空间仓库并汇总每个仓库的指令状态与预览内容。
// 输入：spacesDirectory 项目空间根目录、language 指令语言，默认中文；输出：仓库检测结果列表或错误信息。
async function scanProjectInstructions({ spacesDirectory, language = 'zh' }) {
  const listed = await listProjectInstructionRepositories(spacesDirectory);
  if (!listed.ok) return { ok: false, repositories: [], message: listed.message };

  const repositories = [];
  for (const repository of listed.repositories) {
    try {
      const plan = await buildProjectInstructionPlan(repository.path, language);
      repositories.push({ ...plan, spaceNames: repository.spaceNames });
    } catch (error) {
      repositories.push({
        ok: false,
        path: repository.path,
        name: repository.name,
        spaceNames: repository.spaceNames,
        status: 'error',
        message: error.message || '检查项目指令失败。',
        files: [],
      });
    }
  }
  return { ok: true, repositories };
}

// 重新计算计划并写入缺失的指令文件，已有内容只追加不覆盖。
// 输入：repositoryPath 仓库根目录、language 指令语言，默认中文；输出：实际写入的文件列表和结果状态。
async function initializeRepositoryInstructions(repositoryPath, language = 'zh') {
  const instructionBlock = getProjectInstructionTemplate(language);
  const plan = await buildProjectInstructionPlan(repositoryPath, language);
  if (plan.files.length === 0) {
    return { ok: true, changed: false, files: [], plan };
  }

  const written = [];
  for (const file of plan.files) {
    const existing = await readTextIfExists(file.path);
    if (file.action === 'append-import') {
      if (hasAgentsImport(existing)) continue;
      await fsPromises.writeFile(
        file.path,
        appendInstructionContent(existing, `${CLAUDE_AGENTS_IMPORT}\n`),
        'utf8',
      );
    } else {
      if (hasAuthorNoteInstruction(existing)) continue;
      await fsPromises.writeFile(
        file.path,
        appendInstructionContent(existing, instructionBlock),
        'utf8',
      );
    }
    written.push({ relativePath: file.relativePath, action: file.action });
  }
  return { ok: true, changed: written.length > 0, files: written, plan };
}

module.exports = {
  AGENTS_FILE,
  CLAUDE_FILE,
  MANAGED_BLOCK_START,
  MANAGED_BLOCK_END,
  AUTHOR_NOTE_BLOCK,
  AUTHOR_NOTE_BLOCK_EN,
  getProjectInstructionTemplate,
  hasAuthorNoteInstruction,
  hasAgentsImport,
  buildProjectInstructionPlan,
  listProjectInstructionRepositories,
  scanProjectInstructions,
  initializeRepositoryInstructions,
};
