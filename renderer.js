const nameInput = document.getElementById('space-name');
const repositoryList = document.getElementById('repository-list');
const repositoryEmpty = document.getElementById('repository-empty');
const repositoryCount = document.getElementById('repository-count');
const addRepositoryButton = document.getElementById('add-repository-button');
const createSpaceButton = document.getElementById('create-space-button');
const cancelCreateSpace = document.getElementById('cancel-create-space');
const spaceError = document.getElementById('space-error');
const operationStatus = document.getElementById('operation-status');
const welcomeView = document.getElementById('welcome-view');
const spaceList = document.getElementById('space-list');
const spacesEmpty = document.getElementById('spaces-empty');
const recentAllButton = document.getElementById('recent-all');
const spaceTotal = document.getElementById('space-total');
const allSpacesList = document.getElementById('all-spaces-list');
const allSpacesEmpty = document.getElementById('all-spaces-empty');
const allSpacesCount = document.getElementById('all-spaces-count');
const allSpacesStatus = document.getElementById('all-spaces-status');
const spaceSearchInput = document.getElementById('space-search');
const closeAllSpacesButton = document.getElementById('close-all-spaces');
const closeAllSpacesFooterButton = document.getElementById('close-all-spaces-footer');
const spaceView = document.getElementById('space-view');
const readerExplorerName = document.getElementById('reader-explorer-name');
const workspaceChangeSpaceName = document.getElementById('workspace-change-space-name');
const readerView = document.getElementById('reader-view');
const workspaceChangeView = document.getElementById('workspace-change-view');
const changeRecordList = document.getElementById('change-record-list');
const changeEmptyState = document.getElementById('change-empty-state');
const changeStatTotal = document.getElementById('change-stat-total');
const changeStatAuthor = document.getElementById('change-stat-author');
const changeStatMissing = document.getElementById('change-stat-missing');
const changeCountAll = document.getElementById('change-count-all');
const changeCountAuthor = document.getElementById('change-count-author');
const changeCountMissing = document.getElementById('change-count-missing');
const changeRepoSelect = document.getElementById('change-repo-select');
const changeSearchInput = document.getElementById('change-search');
const changeCaptionRange = document.getElementById('change-caption-range');
const changeFilterTabs = [...document.querySelectorAll('[data-change-filter]')];
const workspaceChangeDetail = document.getElementById('workspace-change-detail');
const changeDetailBack = document.getElementById('change-detail-back');
const changeDetailSpaceName = document.getElementById('change-detail-space-name');
const changeDetailDate = document.getElementById('change-detail-date');
const changeDetailTitle = document.getElementById('change-detail-title');
const changeDetailSummary = document.getElementById('change-detail-summary');
const changeDetailMeta = document.getElementById('change-detail-meta');
const changeDetailConversationCard = document.getElementById('change-detail-conversation-card');
const changeDetailUserPrompt = document.getElementById('change-detail-user-prompt');
const changeDetailUserPromptToggle = document.getElementById('change-detail-user-prompt-toggle');
const changeDetailAssistantReply = document.getElementById('change-detail-assistant-reply');
const changeDetailAssistantReplyToggle = document.getElementById('change-detail-assistant-reply-toggle');
const changeDetailAuthorTitle = document.getElementById('change-detail-author-title-text');
const changeDetailAuthorBadge = document.getElementById('change-detail-author-badge');
const changeDetailConfirmButton = document.getElementById('change-detail-confirm');
const changeDetailConfirmLabel = document.getElementById('change-detail-confirm-label');
const changeDetailConfirmStatus = document.getElementById('change-detail-confirm-status');
const changeDetailAuthorMark = document.getElementById('change-detail-author-mark');
const changeDetailAuthorSource = document.getElementById('change-detail-author-source');
const changeDetailAuthorSummary = document.getElementById('change-detail-author-summary');
const changeDetailAuthorDecisions = document.getElementById('change-detail-author-decisions');
const changeDetailAuthorMissing = document.getElementById('change-detail-author-missing');
const changeDetailAuthorCode = document.getElementById('change-detail-author-code');
const changeDetailAuthorCodePath = document.getElementById('change-detail-author-code-path');
const changeDetailAuthorCodeMeta = document.getElementById('change-detail-author-code-meta');
const workspaceDetailGrid = document.querySelector('.workspace-detail-grid');
const changeDetailConnectors = document.getElementById('change-detail-connectors');
const changeDetailInferenceBadge = document.getElementById('change-detail-inference-badge');
const changeDetailInferenceBody = document.getElementById('change-detail-inference-body');
const inferenceConfirm = document.getElementById('inference-confirm');
const inferenceConfirmDetails = document.getElementById('inference-confirm-details');
const inferenceConfirmWarnings = document.getElementById('inference-confirm-warnings');
const inferenceConfirmBackdrop = document.getElementById('inference-confirm-backdrop');
const inferenceConfirmCancel = document.getElementById('inference-confirm-cancel');
const inferenceConfirmSubmit = document.getElementById('inference-confirm-submit');
const changeDetailRelatedCard = document.getElementById('change-detail-related-card');
const changeDetailRelatedCount = document.getElementById('change-detail-related-count');
const changeDetailRelated = document.getElementById('change-detail-related');
const changeDetailFiles = document.getElementById('change-detail-files');
const changeDetailRepos = document.getElementById('change-detail-repos');
const changeDetailMaterials = document.getElementById('change-detail-materials');
const workspaceDiffDrawer = document.getElementById('workspace-diff-drawer');
const workspaceDiffBackdrop = document.getElementById('workspace-diff-backdrop');
const workspaceDiffPanel = document.getElementById('workspace-diff-panel');
const workspaceDiffRepo = document.getElementById('workspace-diff-repo');
const workspaceDiffTitle = document.getElementById('workspace-diff-title');
const workspaceDiffMeta = document.getElementById('workspace-diff-meta');
const workspaceDiffPrev = document.getElementById('workspace-diff-prev');
const workspaceDiffPosition = document.getElementById('workspace-diff-position');
const workspaceDiffNext = document.getElementById('workspace-diff-next');
const workspaceDiffClose = document.getElementById('workspace-diff-close');
const workspaceDiffStatus = document.getElementById('workspace-diff-status');
const workspaceDiffBody = document.getElementById('workspace-diff-body');
const workspaceDiffFoot = document.getElementById('workspace-diff-foot');
const workspaceProjectDiffView = document.getElementById('workspace-project-diff');
const projectDiffSpaceName = document.getElementById('project-diff-space-name');
const projectDiffRepoSelect = document.getElementById('project-diff-repo-select');
const projectDiffBranchSelect = document.getElementById('project-diff-branch-select');
const projectDiffRefresh = document.getElementById('project-diff-refresh');
const projectDiffCurrentLabel = document.getElementById('project-diff-current-label');
const projectDiffTargetLabel = document.getElementById('project-diff-target-label');
const projectDiffSummary = document.getElementById('project-diff-summary');
const projectDiffFiles = document.getElementById('project-diff-files');
const projectDiffFileTitle = document.getElementById('project-diff-file-path');
const projectDiffFileMeta = document.getElementById('project-diff-file-meta');
const projectDiffSideCurrent = document.getElementById('project-diff-side-current');
const projectDiffSideTarget = document.getElementById('project-diff-side-target');
const projectDiffStatus = document.getElementById('project-diff-status');
const projectDiffEditorHost = document.getElementById('project-diff-editor-host');
const projectDiffEmpty = document.getElementById('project-diff-empty');
const readerTree = document.getElementById('reader-tree');
const readerTreeStatus = document.getElementById('reader-tree-status');
const readerRevealButton = document.getElementById('reader-reveal');
const readerTabs = document.getElementById('reader-tabs');
const readerTabMenu = document.getElementById('reader-tab-menu');
const readerEmpty = document.getElementById('reader-empty');
const readerEditorHost = document.getElementById('reader-editor-host');
const readerStatusPath = document.getElementById('reader-status-path');
const readerStatusMeta = document.getElementById('reader-status-meta');
const workspaceViewButtons = [...document.querySelectorAll('[data-workspace-view]')];
const changeRailButton = document.querySelector('.workspace-rail-button[data-workspace-view="change"]');
const changeRailBadge = document.getElementById('change-rail-badge');
const changeStatusSelect = document.getElementById('change-status-select');
const backToWelcome = document.getElementById('back-to-welcome');
const hookToast = document.getElementById('hook-toast');
const hookToastOpen = document.getElementById('hook-toast-open');
const hookToastClose = document.getElementById('hook-toast-close');
const hookToastMessage = document.getElementById('hook-toast-message');
const hookToolList = document.getElementById('hook-tool-list');
const hookSetupEmpty = document.getElementById('hook-setup-empty');
const hookSetupStatus = document.getElementById('hook-setup-status');
const hookSetupInstall = document.getElementById('hook-setup-install');
const hookSetupReinstall = document.getElementById('hook-setup-reinstall');
const hookSetupLater = document.getElementById('hook-setup-later');
const closeHookSetupButton = document.getElementById('close-hook-setup');
const openHookSettingsRailButton = document.getElementById('open-hook-settings-rail');
const openSettingsRailButton = document.getElementById('open-settings-rail');
const llmSettingsForm = document.getElementById('llm-settings-form');
const llmBaseUrlInput = document.getElementById('llm-base-url');
const llmModelInput = document.getElementById('llm-model');
const llmApiKeyInput = document.getElementById('llm-api-key');
const llmApiKeyHint = document.getElementById('llm-api-key-hint');
const llmClearKeyInput = document.getElementById('llm-clear-key');
const llmTemperatureInput = document.getElementById('llm-temperature');
const llmMaxTokensInput = document.getElementById('llm-max-tokens');
const llmTimeoutInput = document.getElementById('llm-timeout');
const llmResponseFormatInput = document.getElementById('llm-response-format');
const llmDisableThinkingInput = document.getElementById('llm-disable-thinking');
const llmSettingsStatus = document.getElementById('llm-settings-status');
const llmSettingsReset = document.getElementById('llm-settings-reset');
const llmSettingsTest = document.getElementById('llm-settings-test');
const llmSettingsCancel = document.getElementById('llm-settings-cancel');
const llmSettingsSave = document.getElementById('llm-settings-save');
const closeLlmSettingsButton = document.getElementById('close-llm-settings');

// Monaco 的 AMD loader 在 file:// 下会把 worker 解析到文件系统根目录，需显式指向本地脚本。
window.MonacoEnvironment = {
  getWorkerUrl: () => new URL(
    'node_modules/monaco-editor/min/vs/base/worker/workerMain.js',
    window.location.href,
  ).toString(),
};

const repositories = [];
const RECENT_SPACE_LIMIT = 3;
let knownSpaces = [];
let isCreatingSpace = false;
let activeSpace = null;
let monacoEditor = null;
let monacoLoadPromise = null;
let readerRequestToken = 0;
let openReaderTabs = [];
let activeReaderTabKey = null;
let readerTabMenuKey = null;
let detectedHookTools = [];
let llmSettingsConfig = null;
let llmSettingsDefaults = null;
let llmSettingsSaving = false;
let llmSettingsTesting = false;
let llmSettingsTestToken = 0;
let selectedHookToolIds = new Set();
let isInstallingHooks = false;
let hookInstallMode = 'install';
let hookToastDismissedForSession = false;
let hookShouldPrompt = false;
let changeRecords = [];
const pendingChangeViewIds = new Set();
const locallyViewedRecordIds = new Set();
let changeCounts = { total: 0, author: 0, missing: 0 };
let changeFilter = 'all';
let changeStatusFilter = 'all';
let changeRepoFilter = 'all';
let changeQuery = '';
let changeRequestToken = 0;
let isChangeLoading = false;
let changeErrorMessage = '';
let lastChangeCard = null;
let activeChangeRecord = null;
let confirmingAuthorNoteId = null;
let activeDetailFiles = [];
let baseDetailFiles = [];
let activeDiffIndex = -1;
let diffRequestToken = 0;
let diffTriggerElement = null;
let inferenceRequestToken = 0;
let activeInference = null;
let inferenceConfirmForce = false;
let detailConnectorFrame = 0;
let conversationRefreshFrame = 0;
let inferenceConfirmTrigger = null;
let monacoDiffEditor = null;
let projectDiffOriginalModel = null;
let projectDiffModifiedModel = null;
let projectDiffRepositoryIndex = 0;
let projectDiffTargetBranch = null;
let projectDiffOverview = null;
let projectDiffSelectedPath = null;
let projectDiffLoading = false;
let projectDiffRequestToken = 0;
let projectDiffFileRequestToken = 0;
const projectDiffTargetByRepo = new Map();
const CHANGE_EMPTY_DEFAULT = '还没有捕获到编码记录。使用 AI 编码工具完成一轮会话后，作者说明与推断会显示在这里。';
const PROJECT_DIFF_STATUS_LABELS = {
  A: '新增',
  M: '修改',
  D: '删除',
  R: '重命名',
  C: '复制',
  T: '类型变更',
};
const PROJECT_DIFF_STATUS_CLASSES = {
  A: 'is-added',
  M: 'is-modified',
  D: 'is-deleted',
  R: 'is-renamed',
  C: 'is-renamed',
};

function showSpaceError(message) {
  spaceError.textContent = message;
  spaceError.hidden = !message;
}

function getRepositoryName(repositoryPath) {
  return repositoryPath.split(/[\\/]/).filter(Boolean).at(-1) || repositoryPath;
}

function getRepositoryKey(repositoryPath) {
  const normalizedPath = repositoryPath.replace(/[\\/]+$/, '');
  return window.whyWeave.platform === 'win32' ? normalizedPath.toLowerCase() : normalizedPath;
}

// 相对时间用于最近打开卡片：当天显示“今天 HH:mm”，前一天显示“昨天”，更早显示日期。
function formatRelativeTime(isoString) {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const dateStart = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const daysAgo = Math.round((todayStart - dateStart) / 86_400_000);
  if (daysAgo <= 0) {
    const time = date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', hour12: false });
    return `今天 ${time}`;
  }
  if (daysAgo === 1) return '昨天';
  if (date.getFullYear() === now.getFullYear()) {
    return `${date.getMonth() + 1}月${date.getDate()}日`;
  }
  return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日`;
}

function getSpaceAvatar(name) {
  const first = Array.from(name.trim())[0];
  return first ? first.toUpperCase() : '·';
}

// 汇总成“3 个仓库 · store-web、order-service…”格式；preview 为 true 时只列两个仓库名。
function describeSpaceRepositories(repositories, preview) {
  const names = repositories.map((repository) => getRepositoryName(repository.path));
  const shown = preview ? names.slice(0, 2) : names;
  const suffix = preview && names.length > 2 ? ' 等' : '';
  return `${repositories.length} 个仓库 · ${shown.join('、')}${suffix}`;
}

// 生成空间行：首字头像、名称、仓库摘要与相对时间；传入 onRemove 时在卡片旁附加“移除”按钮。
function createSpaceRow(space, options) {
  const card = document.createElement('button');
  card.type = 'button';
  card.className = 'space-card';

  const avatar = document.createElement('span');
  avatar.className = 'space-avatar';
  avatar.setAttribute('aria-hidden', 'true');
  avatar.textContent = getSpaceAvatar(space.name);

  const copy = document.createElement('span');
  copy.className = 'space-copy';

  const name = document.createElement('strong');
  name.textContent = space.name;

  const meta = document.createElement('span');
  meta.className = 'space-card-meta';
  meta.textContent = describeSpaceRepositories(space.repositories, options.previewMeta);

  copy.append(name, meta);

  const side = document.createElement('span');
  side.className = 'space-side';

  const time = document.createElement('span');
  time.className = 'space-card-time';
  time.textContent = formatRelativeTime(space.createdAt);
  side.append(time);

  if (options.showArrow) {
    const arrow = document.createElement('span');
    arrow.className = 'start-arrow';
    arrow.setAttribute('aria-hidden', 'true');
    arrow.textContent = '→';
    side.append(arrow);
  }

  card.append(avatar, copy, side);
  card.addEventListener('click', () => openSpace(space.directoryName));

  if (!options.onRemove) return card;

  const row = document.createElement('div');
  row.className = 'space-card-row';

  const removeButton = document.createElement('button');
  removeButton.type = 'button';
  removeButton.className = 'space-remove-button';
  removeButton.textContent = '移除';
  removeButton.setAttribute('aria-label', `移除项目空间 ${space.name}`);
  removeButton.addEventListener('click', () => options.onRemove(space, removeButton));

  row.append(card, removeButton);
  return row;
}

// 按空间名称或仓库路径过滤全部空间，用于“全部项目空间”弹窗的搜索框。
function filterSpaces(spaces, query) {
  const needle = query.trim().toLowerCase();
  if (!needle) return spaces;
  return spaces.filter((space) => (
    space.name.toLowerCase().includes(needle)
    || space.repositories.some((repository) => repository.path.toLowerCase().includes(needle))
  ));
}

function showAllSpacesStatus(message, isError = false) {
  allSpacesStatus.textContent = message;
  allSpacesStatus.classList.toggle('is-error', isError);
  allSpacesStatus.hidden = !message;
}

// 移除指定空间并在弹窗内反馈结果；只删除本机空间信息，代码仓库本身不受影响。
async function removeSpaceFromAllSpaces(space, button) {
  button.disabled = true;
  showAllSpacesStatus('');
  try {
    const result = await window.whyWeave.removeSpace({
      directoryName: space.directoryName,
      name: space.name,
    });
    if (!result?.ok) {
      if (!result?.canceled) showAllSpacesStatus(result?.message || '移除项目空间时发生错误。', true);
      return;
    }
    await refreshSpaces();
    showAllSpacesStatus(`已移除项目空间“${space.name}”。`);
  } catch {
    showAllSpacesStatus('移除项目空间时发生错误，请重试。', true);
  } finally {
    button.disabled = false;
  }
}

// 渲染“全部项目空间”列表，同步空状态与底部计数；每行提供移除入口。
function renderAllSpaces() {
  const matches = filterSpaces(knownSpaces, spaceSearchInput.value);
  allSpacesList.replaceChildren(...matches.map((space) => (
    createSpaceRow(space, {
      previewMeta: false,
      showArrow: false,
      onRemove: removeSpaceFromAllSpaces,
    })
  )));
  allSpacesEmpty.hidden = matches.length > 0;
  allSpacesCount.textContent = `${matches.length} 个空间 · 可滚动浏览`;
}

// 渲染最近打开的前几个空间；全部空间在弹窗中展示，列表为空时显示引导占位。
function renderSpaces(spaces) {
  knownSpaces = spaces;
  const recent = spaces.slice(0, RECENT_SPACE_LIMIT);
  spaceList.replaceChildren(...recent.map((space) => (
    createSpaceRow(space, { previewMeta: true, showArrow: true })
  )));
  spacesEmpty.hidden = spaces.length > 0;
  recentAllButton.hidden = spaces.length === 0;
  spaceTotal.textContent = String(spaces.length);
  renderAllSpaces();
}

// 构造仓库信息块，供新建对话框与空间详情共用。
function buildRepositoryDetails(repository) {
  const details = document.createElement('div');
  details.className = 'repository-details';

  const name = document.createElement('strong');
  name.textContent = getRepositoryName(repository.path);

  const repositoryPath = document.createElement('span');
  repositoryPath.className = 'repository-path';
  repositoryPath.textContent = repository.path;

  const branch = document.createElement('span');
  branch.className = 'repository-branch';
  branch.textContent = repository.branch
    ? `Git 分支：${repository.branch}`
    : `Git 分支：分离 HEAD${repository.head ? `（${repository.head}）` : ''}`;

  details.append(name, repositoryPath, branch);
  return details;
}

async function refreshSpaces() {
  try {
    const result = await window.whyWeave.listSpaces();
    if (!result.ok) {
      renderSpaces([]);
      operationStatus.textContent = result.message;
      operationStatus.hidden = false;
      return;
    }
    renderSpaces(result.spaces);
  } catch {
    renderSpaces([]);
    operationStatus.textContent = '读取项目空间列表时发生错误。';
    operationStatus.hidden = false;
  }
}

async function openSpace(directoryName) {
  try {
    const result = await window.whyWeave.openSpace(directoryName);
    if (!result.ok) {
      operationStatus.textContent = result.message;
      operationStatus.hidden = false;
      return;
    }
    renderSpaceView(result.space);
  } catch {
    operationStatus.textContent = '打开项目空间时发生错误，请重试。';
    operationStatus.hidden = false;
  }
}

const READER_LANGUAGES = {
  js: 'javascript', mjs: 'javascript', cjs: 'javascript', jsx: 'javascript',
  ts: 'typescript', tsx: 'typescript', json: 'json',
  css: 'css', scss: 'scss', less: 'less',
  html: 'html', htm: 'html', vue: 'html', svelte: 'html',
  md: 'markdown', markdown: 'markdown',
  py: 'python', rb: 'ruby', go: 'go', rs: 'rust',
  java: 'java', kt: 'kotlin', swift: 'swift',
  c: 'c', h: 'c', cpp: 'cpp', cc: 'cpp', hpp: 'cpp',
  cs: 'csharp', php: 'php',
  sh: 'shell', bash: 'shell', zsh: 'shell',
  yml: 'yaml', yaml: 'yaml', xml: 'xml', sql: 'sql',
  toml: 'ini', ini: 'ini',
};

function getReaderLanguage(filePath) {
  const fileName = filePath.split('/').at(-1).toLowerCase();
  if (fileName === 'dockerfile') return 'dockerfile';
  if (fileName === 'makefile') return 'makefile';
  const extension = fileName.includes('.') ? fileName.split('.').at(-1) : '';
  return READER_LANGUAGES[extension] || 'plaintext';
}

const JAVA_PACKAGE_LANGUAGES = new Set(['java', 'kotlin', 'scala', 'groovy']);

function isJavaPackageSegment(name) {
  return /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(name);
}

// 识别 src/<sourceSet>/java|kotlin|scala|groovy 源码根，返回其后的包路径；不在源码根内返回 null。
function getJavaPackageInfo(relativePath) {
  const segments = relativePath.split('/');
  for (let index = 0; index < segments.length; index += 1) {
    if (!JAVA_PACKAGE_LANGUAGES.has(segments[index])) continue;
    if (segments[index - 1] !== 'src' && segments[index - 2] !== 'src') continue;
    const packageSegments = segments.slice(index + 1);
    if (!packageSegments.every(isJavaPackageSegment)) return null;
    return {
      sourceRoot: segments.slice(0, index + 1).join('/'),
      packageSegments,
    };
  }
  return null;
}

function formatFileSize(bytes) {
  if (!Number.isFinite(bytes)) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function getClientLabel(client) {
  if (client === 'qoder') return 'Qoder';
  if (client === 'codex') return 'Codex';
  return client || 'AI';
}

// 记录时间：今天与昨天带具体时刻，更早显示日期；无法解析时返回空字符串。
function formatRecordTime(isoString) {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const dateStart = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const daysAgo = Math.round((todayStart - dateStart) / 86_400_000);
  const clock = date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', hour12: false });
  if (daysAgo <= 0) return `今天 ${clock}`;
  if (daysAgo === 1) return `昨天 ${clock}`;
  if (date.getFullYear() === now.getFullYear()) return `${date.getMonth() + 1}月${date.getDate()}日 ${clock}`;
  return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日`;
}

function describeGitStatus(status) {
  const code = String(status || '').trim();
  if (!code) return '变更';
  if (code === '??') return '新增';
  if (code.startsWith('R')) return '重命名';
  if (code.includes('D')) return '删除';
  if (code.includes('A')) return '新增';
  if (code.includes('M')) return '修改';
  return '变更';
}

function createChangeRepoChip(repository) {
  const chip = document.createElement('span');
  chip.className = 'workspace-repo-chip';
  chip.title = repository.path;
  const dot = document.createElement('span');
  dot.className = 'workspace-repo-dot';
  const variant = repository.spaceIndex % 3;
  if (variant === 1) dot.classList.add('is-amber');
  else if (variant === 2) dot.classList.add('is-violet');
  dot.setAttribute('aria-hidden', 'true');
  chip.append(dot, document.createTextNode(repository.name));
  return chip;
}

// 生成一条编码记录列表项：只展示客户端、时间、仓库、作者说明状态与标题，点击进入详情页。
function createChangeRecordCard(record) {
  const card = document.createElement('article');
  card.className = 'workspace-record-card';
  card.dataset.recordId = record.id;

  const top = document.createElement('div');
  top.className = 'workspace-record-top';

  const meta = document.createElement('div');
  meta.className = 'workspace-record-meta';
  const clientChip = document.createElement('span');
  clientChip.className = `workspace-client-chip${record.client === 'qoder' ? ' is-qoder' : ''}`;
  clientChip.textContent = getClientLabel(record.client);
  meta.append(clientChip);

  const capturedAt = formatRecordTime(record.capturedAt);
  if (capturedAt) {
    const time = document.createElement('span');
    time.textContent = capturedAt;
    meta.append(time);
  }

  for (const repository of record.repositories || []) {
    meta.append(createChangeRepoChip(repository));
  }
  const groupCount = Array.isArray(record.groupRecordIds) ? record.groupRecordIds.length : 1;
  if (groupCount > 1) {
    const relatedChip = document.createElement('span');
    relatedChip.className = 'workspace-record-related-chip';
    relatedChip.textContent = `关联 ${groupCount} 条`;
    relatedChip.title = '同一轮交互关联的多个项目变更';
    meta.append(relatedChip);
  }

  const isAuthor = record.status === 'author';
  const confirmed = isAuthor && record.confirmed === true;
  const status = document.createElement('span');
  status.className = `workspace-record-status ${isAuthor ? 'is-author' : 'is-missing'}${confirmed ? ' is-confirmed' : ''}`;
  status.textContent = isAuthor
    ? `✎ ${getClientLabel(record.client)}自述 · ${confirmed ? '已确认' : '未确认'}`
    : '作者说明未捕获';

  const enter = document.createElement('span');
  enter.className = 'workspace-record-enter';
  enter.setAttribute('aria-hidden', 'true');
  enter.textContent = '›';
  const statusGroup = document.createElement('div');
  statusGroup.className = 'workspace-record-status-group';
  statusGroup.append(status, enter);
  top.append(meta, statusGroup);

  const title = document.createElement('h2');
  title.className = 'workspace-record-title';
  title.textContent = record.title || '未命名编码记录';
  card.append(top, title);

  card.classList.add('is-clickable');
  card.setAttribute('role', 'button');
  card.setAttribute('tabindex', '0');
  card.addEventListener('click', () => openChangeDetail(record, card));
  card.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    openChangeDetail(record, card);
  });
  return card;
}

// 计算当前空间待查看记录数并更新入口角标：0 隐藏，1–99 显示数字，超过 99 显示 99+。
function updateChangeRailBadge() {
  const unread = changeRecords.filter((record) => record.viewed !== true).length;
  changeRailBadge.hidden = unread === 0;
  changeRailBadge.textContent = unread > 99 ? '99+' : String(unread);
  changeRailButton?.setAttribute(
    'aria-label',
    unread > 0 ? `变更理解，${unread} 条待查看` : '变更理解',
  );
}

// 判断记录是否符合状态筛选：查看状态或作者说明确认状态。
function matchesChangeStatusFilter(record) {
  if (changeStatusFilter === 'unread') return record.viewed !== true;
  if (changeStatusFilter === 'viewed') return record.viewed === true;
  if (changeStatusFilter === 'unconfirmed') return record.status === 'author' && record.confirmed !== true;
  if (changeStatusFilter === 'confirmed') return record.status === 'author' && record.confirmed === true;
  return true;
}

function getVisibleChangeRecords() {
  const query = changeQuery.trim().toLowerCase();
  return changeRecords.filter((record) => {
    if (changeFilter !== 'all' && record.status !== changeFilter) return false;
    if (!matchesChangeStatusFilter(record)) return false;
    if (changeRepoFilter !== 'all'
      && !(record.repositories || []).some((repo) => String(repo.spaceIndex) === changeRepoFilter)) {
      return false;
    }
    if (!query) return true;
    const haystack = [
      record.title,
      record.summary,
      ...(record.branches || []),
      ...(record.repositories || []).map((repo) => repo.name),
      ...(record.codeRefs || []).map((ref) => ref.path),
      ...(record.codeRefs || []).map((ref) => ref.symbol).filter(Boolean),
      ...(record.files || []).map((file) => file.path),
    ].join(' ').toLowerCase();
    return haystack.includes(query);
  });
}

function renderChangeRepoOptions() {
  const repositories = activeSpace?.repositories || [];
  const options = [new Option('所有仓库', 'all')];
  repositories.forEach((repository, index) => {
    options.push(new Option(getRepositoryName(repository.path), String(index)));
  });
  changeRepoSelect.replaceChildren(...options);
  if (!repositories.some((_, index) => String(index) === changeRepoFilter)) changeRepoFilter = 'all';
  changeRepoSelect.value = changeRepoFilter;
}

// 同步统计、筛选标签与列表内容；加载中、出错、无记录和无匹配时显示对应空状态，并保留卡片焦点。
function renderChangeRecords() {
  updateChangeRailBadge();
  changeStatTotal.textContent = `${changeCounts.total} 条编码记录`;
  changeStatAuthor.textContent = `${changeCounts.author} 条有作者说明`;
  changeStatMissing.textContent = `${changeCounts.missing} 条未捕获`;
  changeCountAll.textContent = String(changeCounts.total);
  changeCountAuthor.textContent = String(changeCounts.author);
  changeCountMissing.textContent = String(changeCounts.missing);

  const focusedRecordId = document.activeElement?.closest?.('.workspace-record-card')?.dataset.recordId;
  const visible = getVisibleChangeRecords();
  changeRecordList.replaceChildren(...visible.map((record) => createChangeRecordCard(record)));
  changeRecordList.hidden = visible.length === 0;
  if (focusedRecordId) {
    const focusedCard = [...changeRecordList.children]
      .find((card) => card.dataset.recordId === focusedRecordId);
    focusedCard?.focus({ preventScroll: true });
  }

  const newest = changeRecords[0]?.capturedAt;
  changeCaptionRange.textContent = newest ? `最近更新：${formatRecordTime(newest)}` : '';

  if (changeErrorMessage) changeEmptyState.textContent = changeErrorMessage;
  else if (isChangeLoading && changeRecords.length === 0) changeEmptyState.textContent = '正在读取编码记录…';
  else if (changeRecords.length === 0) changeEmptyState.textContent = CHANGE_EMPTY_DEFAULT;
  else changeEmptyState.textContent = '没有符合条件的记录。可以更换筛选条件或搜索词。';
  changeEmptyState.hidden = visible.length > 0;
}

// 切换项目空间时清空筛选和列表状态，并重新填充仓库下拉选项。
function resetChangeView() {
  closeDiffDrawer({ restoreFocus: false });
  closeInferenceConfirm();
  inferenceRequestToken += 1;
  activeInference = null;
  changeRequestToken += 1;
  changeRecords = [];
  changeCounts = { total: 0, author: 0, missing: 0 };
  changeFilter = 'all';
  changeStatusFilter = 'all';
  changeRepoFilter = 'all';
  changeQuery = '';
  changeErrorMessage = '';
  isChangeLoading = false;
  lastChangeCard = null;
  activeChangeRecord = null;
  confirmingAuthorNoteId = null;
  locallyViewedRecordIds.clear();
  changeSearchInput.value = '';
  changeStatusSelect.value = 'all';
  changeFilterTabs.forEach((tab) => {
    const active = tab.dataset.changeFilter === 'all';
    tab.classList.toggle('active', active);
    tab.setAttribute('aria-selected', String(active));
  });
  renderChangeRepoOptions();
  renderChangeRecords();
}

// 从主进程读取当前空间的编码记录；已有列表时静默刷新，切换空间后丢弃过期结果。
async function loadChangeRecords() {
  const space = activeSpace;
  if (!space) return;
  const token = ++changeRequestToken;
  isChangeLoading = true;
  changeErrorMessage = '';
  if (changeRecords.length === 0) renderChangeRecords();

  try {
    const result = await window.whyWeave.listChangeRecords(space.directoryName);
    if (token !== changeRequestToken || activeSpace !== space) return;
    if (!result?.ok) {
      changeRecords = [];
      changeCounts = { total: 0, author: 0, missing: 0 };
      changeErrorMessage = result?.message || '读取编码记录时发生错误。';
    } else {
      const viewedAtById = new Map(
        changeRecords
          .filter((record) => record.viewed === true)
          .map((record) => [record.id, record.viewedAt || null]),
      );
      changeRecords = (Array.isArray(result.records) ? result.records : [])
        .map((record) => {
          const viewedLocally = pendingChangeViewIds.has(record.id)
            || locallyViewedRecordIds.has(record.id);
          if (record.viewed !== true && !viewedLocally) return record;
          return {
            ...record,
            viewed: true,
            viewedAt: record.viewedAt || viewedAtById.get(record.id) || null,
          };
        });
      changeCounts = result.counts || {
        total: changeRecords.length,
        author: 0,
        missing: changeRecords.length,
      };
      changeErrorMessage = '';
    }
  } catch {
    if (token === changeRequestToken && activeSpace === space) {
      changeRecords = [];
      changeCounts = { total: 0, author: 0, missing: 0 };
      changeErrorMessage = '读取编码记录时发生错误，请重试。';
    }
  } finally {
    if (token === changeRequestToken && activeSpace === space) {
      isChangeLoading = false;
      renderChangeRecords();
    }
  }
}

// 详情页使用完整年月日，避免列表里的相对时间在跨天后失去参照。
function formatRecordDate(isoString) {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日`;
}

// 把作者说明中的行号范围格式化为“第 28–46 行”；缺少行号时返回空串。
function formatCodeRefRange(ref) {
  if (!ref || !ref.lineStart) return '';
  return ref.lineEnd && ref.lineEnd !== ref.lineStart
    ? `第 ${ref.lineStart}–${ref.lineEnd} 行`
    : `第 ${ref.lineStart} 行`;
}

// 用文件扩展名生成右侧代码角标，隐藏文件与无扩展名文件使用固定标签。
function getFileBadge(filePath) {
  const name = String(filePath).split('/').at(-1) || '';
  if (name.startsWith('.')) return 'CFG';
  if (!name.includes('.')) return 'FILE';
  return name.split('.').at(-1).toUpperCase().slice(0, 4);
}

// 详情页优先展示作者说明里且已被本记录捕获的代码锚点，没有锚点时回退到快照捕获的变更文件。
function getDetailFileItems(record) {
  if (Array.isArray(record.codeRefs) && record.codeRefs.length > 0) {
    const fileRepositories = new Map(
      (record.files || []).map((file) => [file.path, file.repository || null]),
    );
    return record.codeRefs.map((ref) => ({
      name: ref.path.split('/').at(-1) || ref.path,
      path: ref.path,
      requestPath: ref.path,
      meta: formatCodeRefRange(ref),
      title: ref.path,
      repository: ref.repository || fileRepositories.get(ref.path) || null,
      lineStart: ref.lineStart,
      lineEnd: ref.lineEnd,
    }));
  }
  return (record.files || []).slice(0, 6).map((file) => ({
    name: file.path.split('/').at(-1) || file.path,
    path: file.repository ? `${getRepositoryName(file.repository)} / ${file.path}` : file.path,
    requestPath: file.path,
    meta: describeGitStatus(file.status),
    title: file.repository ? `${file.repository} / ${file.path}` : file.path,
    repository: file.repository || null,
    lineStart: null,
    lineEnd: null,
  }));
}

// 读取并统一文件路径格式，用于代码锚点与右侧文件行的连接匹配。
function normalizeDetailPath(value) {
  return String(value || '')
    .trim()
    .replace(/\\/g, '/')
    .replace(/^\.\//, '')
    .replace(/\/+/g, '/');
}

// 判断两个仓库标识是否指向同一仓库，兼容作者说明中的根路径与推断证据中的仓库名。
function repositoryMatchesDetail(sourceRepository, targetRepository) {
  const source = normalizeDetailPath(sourceRepository);
  const target = normalizeDetailPath(targetRepository);
  if (!source || !target) return false;
  if (source === target) return true;
  const sourceBase = source.split('/').at(-1);
  const targetBase = target.split('/').at(-1);
  return sourceBase === target || source === targetBase;
}

// 把推断证据中的仓库名解析为当前记录关联仓库的根路径，未命中时返回 null。
function resolveRepositoryRootForRef(repositoryName) {
  const target = normalizeDetailPath(repositoryName);
  if (!target) return null;
  const repositories = activeChangeRecord?.repositories || [];
  const matched = repositories.find((repository) => (
    repositoryMatchesDetail(target, repository.path)
    || normalizeDetailPath(repository.name) === target
  ));
  return matched?.path || null;
}

// 在指定文件列表中查找证据引用对应的文件索引；输入路径、仓库标识与可选文件列表，完整路径优先，未命中返回 -1。
function findDetailFileIndexForRef(filePath, repository, files = activeDetailFiles) {
  const targetPath = normalizeDetailPath(filePath);
  if (!targetPath) return -1;
  const sourceRepo = normalizeDetailPath(repository);
  const entries = files.map((file, index) => ({ file, index }));
  const preferRepository = (matches) => {
    if (!sourceRepo) return matches;
    const sameRepo = matches.filter(({ file }) => repositoryMatchesDetail(sourceRepo, file.repository));
    return sameRepo.length > 0 ? sameRepo : matches;
  };
  const filePathOf = (file) => normalizeDetailPath(file.requestPath || file.path);
  const exactMatches = entries.filter(({ file }) => filePathOf(file) === targetPath);
  if (exactMatches.length > 0) return preferRepository(exactMatches)[0].index;
  const baseName = targetPath.split('/').at(-1).toLowerCase();
  const nameMatches = entries.filter(({ file }) => (
    filePathOf(file).split('/').at(-1).toLowerCase() === baseName
  ));
  return nameMatches.length > 0 ? preferRepository(nameMatches)[0].index : -1;
}

// 根据推断证据构造右侧文件项；输入证据引用，输出与作者代码锚点结构一致的文件项。
function createDetailFileItemFromRef(ref) {
  const filePath = normalizeDetailPath(ref.path);
  const label = ref.repository ? `${ref.repository} / ${filePath}` : filePath;
  return {
    name: filePath.split('/').at(-1) || filePath,
    path: filePath,
    requestPath: filePath,
    meta: formatCodeRefRange(ref),
    title: label,
    repository: resolveRepositoryRootForRef(ref.repository),
    lineStart: ref.lineStart,
    lineEnd: ref.lineEnd,
  };
}

// 根据推断证据构造临时文件项，供不在“本次涉及的代码”列表中的引用也能打开快照 diff。
function createDetailFileFromRef(ref) {
  const filePath = normalizeDetailPath(ref.path);
  const label = ref.repository ? `${ref.repository} / ${filePath}` : filePath;
  return {
    ...createDetailFileItemFromRef(ref),
    path: label,
  };
}

// 根据完整路径优先、文件名回退的规则，找出代码锚点对应在右侧“本次涉及的代码”中的文件行。
function getConnectorTargetRows(source, rows) {
  const sourcePath = normalizeDetailPath(source.dataset.codeRefPath);
  if (!sourcePath || rows.length === 0) return [];
  const sourceRepo = normalizeDetailPath(source.dataset.repository);
  const preferRepository = (matches) => {
    if (!sourceRepo) return matches;
    const sameRepo = matches.filter((row) => repositoryMatchesDetail(sourceRepo, row.dataset.repository));
    return sameRepo.length > 0 ? sameRepo : matches;
  };
  const exactMatches = rows.filter((row) => normalizeDetailPath(row.dataset.filePath) === sourcePath);
  if (exactMatches.length > 0) return preferRepository(exactMatches).slice(0, 1);
  const baseName = sourcePath.split('/').at(-1).toLowerCase();
  const nameMatches = rows.filter((row) => {
    const rowName = normalizeDetailPath(row.dataset.fileName).toLowerCase();
    const rowBase = normalizeDetailPath(row.dataset.filePath).split('/').at(-1).toLowerCase();
    return rowName === baseName || rowBase === baseName;
  });
  return preferRepository(nameMatches).slice(0, 1);
}

// 创建连接线使用的 SVG 元素，并写入统一的 class 与几何属性。
function createConnectorSvgElement(tagName, attributes) {
  const element = document.createElementNS('http://www.w3.org/2000/svg', tagName);
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
  return element;
}

// 在作者代码变更、推断证据引用与本次涉及的文件之间绘制贝塞尔连接线，并按网格坐标重算端点位置。
function drawDetailConnectors() {
  changeDetailConnectors.replaceChildren();
  if (!activeChangeRecord || workspaceChangeDetail.hidden
    || window.matchMedia('(max-width: 720px)').matches) {
    return;
  }
  const gridRect = workspaceDetailGrid.getBoundingClientRect();
  if (gridRect.width <= 0 || gridRect.height <= 0) return;
  changeDetailConnectors.setAttribute('width', String(gridRect.width));
  changeDetailConnectors.setAttribute('height', String(gridRect.height));
  changeDetailConnectors.setAttribute('viewBox', `0 0 ${gridRect.width} ${gridRect.height}`);
  const sources = Array.from(
    workspaceChangeDetail.querySelectorAll(
      '.workspace-detail-code-link[data-code-ref-path], .workspace-inference-ref[data-code-ref-path]',
    ),
  ).filter((source) => !source.hidden);
  const rows = Array.from(changeDetailFiles.querySelectorAll('.workspace-detail-file-row'));
  for (const source of sources) {
    const sourceRect = source.getBoundingClientRect();
    const startX = sourceRect.right - gridRect.left - 8;
    const startY = sourceRect.top - gridRect.top + sourceRect.height / 2;
    for (const target of getConnectorTargetRows(source, rows)) {
      const targetRect = target.getBoundingClientRect();
      const endX = targetRect.left - gridRect.left + 2;
      const endY = targetRect.top - gridRect.top + targetRect.height / 2;
      const curve = Math.max(18, Math.abs(endX - startX) * 0.55);
      const direction = endX >= startX ? 1 : -1;
      const pathData = `M ${startX} ${startY} C ${startX + curve * direction} ${startY}, ${endX - curve * direction} ${endY}, ${endX} ${endY}`;
      changeDetailConnectors.append(
        createConnectorSvgElement('path', {
          class: 'workspace-detail-connector-line',
          d: pathData,
          'data-connector-path': source.dataset.codeRefPath,
        }),
        createConnectorSvgElement('circle', {
          class: 'workspace-detail-connector-dot',
          cx: String(startX),
          cy: String(startY),
          r: '3',
        }),
        createConnectorSvgElement('circle', {
          class: 'workspace-detail-connector-dot is-target',
          cx: String(endX),
          cy: String(endY),
          r: '3.5',
        }),
      );
    }
  }
}

// 把连接线重绘合并到下一帧，避免连续渲染或尺寸变化时重复计算布局。
function scheduleDetailConnectorDraw() {
  if (detailConnectorFrame) cancelAnimationFrame(detailConnectorFrame);
  detailConnectorFrame = requestAnimationFrame(() => {
    detailConnectorFrame = 0;
    drawDetailConnectors();
  });
}

function createDetailDecisionRow(decision, index) {
  const row = document.createElement('div');
  row.className = 'workspace-detail-decision';
  const num = document.createElement('span');
  num.className = 'workspace-detail-decision-num';
  num.textContent = String(index + 1);
  const text = document.createElement('span');
  text.textContent = decision.choice;
  if (decision.reason && decision.reason !== '未记录') row.title = `理由：${decision.reason}`;
  row.append(num, text);
  return row;
}

// 渲染详情页头部的作者说明状态、客户端、分支与仓库标签。
function renderChangeDetailMeta(record) {
  const isAuthor = record.status === 'author';
  const confirmed = isAuthor && record.confirmed === true;
  const status = document.createElement('span');
  status.className = `workspace-detail-status${confirmed ? ' is-confirmed' : ''}${isAuthor ? '' : ' is-missing'}`;
  status.textContent = isAuthor
    ? (confirmed ? '作者说明已确认' : '作者说明待确认')
    : '作者说明未捕获';

  const client = document.createElement('span');
  client.className = 'workspace-detail-client';
  const mark = document.createElement('span');
  mark.className = 'workspace-detail-client-mark';
  mark.setAttribute('aria-hidden', 'true');
  mark.textContent = getClientLabel(record.client).slice(0, 1);
  client.append(mark, document.createTextNode(`${getClientLabel(record.client)} 会话`));

  const items = [status, client];
  if (Array.isArray(record.branches) && record.branches.length > 0) {
    const branch = document.createElement('span');
    branch.className = 'workspace-detail-branch';
    branch.title = record.branches.join('\n');
    const icon = document.createElement('span');
    icon.className = 'workspace-detail-branch-icon';
    icon.setAttribute('aria-hidden', 'true');
    icon.textContent = '⑂';
    branch.append(icon, document.createTextNode(record.branches.join(' · ')));
    items.push(branch);
  }
  for (const repository of record.repositories || []) items.push(createChangeRepoChip(repository));
  changeDetailMeta.replaceChildren(...items);
}

// 更新作者自述卡片右上角的确认徽标；未捕获作者自述时显示缺失状态。
function renderAuthorBadge(record) {
  const isAuthor = record.status === 'author';
  const confirmed = isAuthor && record.confirmed === true;
  changeDetailAuthorBadge.textContent = isAuthor
    ? (confirmed ? '开发者已确认' : '待开发者确认')
    : '作者说明未捕获';
  changeDetailAuthorBadge.classList.toggle('is-missing', !isAuthor);
  changeDetailAuthorBadge.classList.toggle('is-confirmed', confirmed);
}

// 渲染客户端自述区：标题、来源说明、摘要、实现选择、缺失提示和首个代码锚点。
function renderChangeDetailAuthor(record) {
  const isAuthor = record.status === 'author';
  const clientLabel = getClientLabel(record.client);
  changeDetailAuthorTitle.textContent = `${clientLabel}自述`;
  renderAuthorBadge(record);
  changeDetailAuthorMark.textContent = clientLabel.slice(0, 1);
  if (isAuthor) {
    changeDetailAuthorSource.textContent = `${clientLabel} 生成 · 本轮结束时记录 · 格式有效`;
  } else if (record.kind === 'prompt') {
    changeDetailAuthorSource.textContent = `${clientLabel} 会话 · 只捕获到用户输入 · 作者说明未捕获`;
  } else {
    changeDetailAuthorSource.textContent = `${clientLabel} 会话 · 本轮结束时记录 · 作者说明未解析`;
  }

  const summary = typeof record.summary === 'string' ? record.summary.trim() : '';
  changeDetailAuthorSummary.textContent = summary;
  changeDetailAuthorSummary.hidden = summary.length === 0;

  const decisions = Array.isArray(record.decisions) ? record.decisions : [];
  changeDetailAuthorDecisions.replaceChildren(...decisions.map(createDetailDecisionRow));
  changeDetailAuthorDecisions.hidden = decisions.length === 0;

  const missingText = record.kind === 'prompt'
    ? '还没有捕获到这一轮会话的结束事件与作者说明，目前只记录了用户输入。'
    : '本轮最终回复中没有找到结构化的 AI 作者说明，这里只展示捕获到的会话与变更摘要。';
  const missingCopy = changeDetailAuthorMissing.lastElementChild;
  if (missingCopy) missingCopy.textContent = missingText;
  changeDetailAuthorMissing.hidden = isAuthor;

  const ref = Array.isArray(record.codeRefs) ? record.codeRefs[0] : null;
  changeDetailAuthorCode.hidden = !ref;
  changeDetailAuthorCodePath.textContent = ref ? ref.path : '';
  changeDetailAuthorCodeMeta.textContent = ref ? formatCodeRefRange(ref) : '';
  changeDetailAuthorCode.setAttribute('aria-label', ref ? `查看变更代码：${ref.path}` : '');
  if (ref) {
    changeDetailAuthorCode.dataset.codeRefPath = ref.path;
    changeDetailAuthorCode.dataset.repository = ref.repository || '';
    changeDetailAuthorCode.dataset.lineStart = ref.lineStart ? String(ref.lineStart) : '';
    changeDetailAuthorCode.dataset.lineEnd = ref.lineEnd ? String(ref.lineEnd) : '';
  } else {
    delete changeDetailAuthorCode.dataset.codeRefPath;
    delete changeDetailAuthorCode.dataset.repository;
    delete changeDetailAuthorCode.dataset.lineStart;
    delete changeDetailAuthorCode.dataset.lineEnd;
  }
  scheduleDetailConnectorDraw();
}

// 返回当前记录所属关联变更组内的记录；没有关联信息时只返回当前记录。
function getGroupRecords(record) {
  if (!record) return [];
  const ids = Array.isArray(record.groupRecordIds) && record.groupRecordIds.length > 0
    ? record.groupRecordIds
    : [record.id];
  const byId = new Map(changeRecords.map((item) => [item.id, item]));
  byId.set(record.id, record);
  const group = ids.map((id) => byId.get(id)).filter(Boolean);
  return group.length > 0 ? group : [record];
}

// 渲染详情页“关联变更”卡片：展示同一交互中的多项目记录，并允许点击切换到关联记录详情。
function renderChangeDetailRelated(record) {
  const group = getGroupRecords(record);
  if (group.length <= 1) {
    changeDetailRelatedCard.hidden = true;
    changeDetailRelatedCount.textContent = '';
    changeDetailRelated.replaceChildren();
    return;
  }
  changeDetailRelatedCard.hidden = false;
  changeDetailRelatedCount.textContent = `共 ${group.length} 条`;
  const rows = group.map((item) => {
    const isCurrent = item.id === record.id;
    const row = document.createElement(isCurrent ? 'div' : 'button');
    row.className = `workspace-related-record-row${isCurrent ? ' is-current' : ''}`;
    if (isCurrent) {
      row.title = '当前正在查看的变更';
    } else {
      row.type = 'button';
      row.title = `查看关联变更：${item.title || '未命名编码记录'}`;
      row.addEventListener('click', () => openChangeDetail(item, null));
    }
    const repositoryText = (item.repositories || [])
      .map((repository) => repository?.name || (repository?.path ? getRepositoryName(repository.path) : ''))
      .filter(Boolean)
      .join('、');
    const copy = document.createElement('div');
    copy.className = 'workspace-related-record-copy';
    copy.append(
      createInferenceElement('div', 'workspace-related-record-repo', repositoryText || '未关联仓库'),
      createInferenceElement('div', 'workspace-related-record-title', item.title || '未命名编码记录'),
    );
    const meta = createInferenceElement(
      'span',
      'workspace-related-record-meta',
      isCurrent ? '当前' : '查看 ›',
    );
    row.append(copy, meta);
    return row;
  });
  changeDetailRelated.replaceChildren(...rows);
}

// 合并基础代码列表与推断证据引用，按路径与仓库去重；输入基础文件项与推断结果，输出去重后的文件项列表。
function mergeDetailFilesWithInference(baseFiles, result) {
  const merged = [...baseFiles];
  const decisions = Array.isArray(result?.decisions) ? result.decisions : [];
  for (const decision of decisions) {
    const evidence = Array.isArray(decision?.evidence) ? decision.evidence : [];
    for (const ref of evidence) {
      if (!ref || typeof ref.path !== 'string') continue;
      if (findDetailFileIndexForRef(ref.path, ref.repository, merged) >= 0) continue;
      const item = createDetailFileItemFromRef(ref);
      if (item.requestPath) merged.push(item);
    }
  }
  return merged;
}

// 重建右侧“本次涉及的代码”文件行并绑定 diff 打开行为；输入文件项数组，无返回值。
function renderDetailFileRows(fileItems) {
  activeDetailFiles = fileItems;
  if (fileItems.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'workspace-detail-empty';
    empty.textContent = '这条记录没有捕获到代码文件。';
    changeDetailFiles.replaceChildren(empty);
    return;
  }
  changeDetailFiles.replaceChildren(...fileItems.map((item, index) => {
    const row = document.createElement('button');
    row.type = 'button';
    row.className = 'workspace-detail-file-row';
    row.title = `查看变更代码：${item.title}`;
    row.setAttribute('aria-label', `查看变更代码：${item.title}`);
    row.dataset.filePath = item.requestPath || item.path;
    row.dataset.fileName = item.name;
    row.dataset.repository = item.repository || '';
    row.addEventListener('click', () => openDiffDrawer(index, row));
    const badge = document.createElement('span');
    badge.className = 'workspace-detail-file-badge';
    badge.setAttribute('aria-hidden', 'true');
    badge.textContent = getFileBadge(item.path);
    const copy = document.createElement('div');
    copy.className = 'workspace-detail-file-copy';
    const name = document.createElement('div');
    name.className = 'workspace-detail-file-name';
    name.textContent = item.name;
    const filePath = document.createElement('div');
    filePath.className = 'workspace-detail-file-path';
    filePath.textContent = item.path;
    copy.append(name, filePath);
    const meta = document.createElement('span');
    meta.className = 'workspace-detail-file-meta';
    meta.textContent = item.meta;
    const openIcon = document.createElement('span');
    openIcon.className = 'workspace-detail-file-open';
    openIcon.setAttribute('aria-hidden', 'true');
    openIcon.textContent = '›';
    row.append(badge, copy, meta, openIcon);
    return row;
  }));
}

// 按当前推断状态同步右侧文件列表：展示结果时补入证据引用文件，否则恢复基础列表，并重绘连接线。
function syncDetailFilesWithInference(state) {
  const result = state?.result && (state.state === 'ready' || state.state === 'stale')
    ? state.result
    : null;
  const nextFiles = result ? mergeDetailFilesWithInference(baseDetailFiles, result) : baseDetailFiles;
  const fileKey = (file) => `${normalizeDetailPath(file.repository)}\u0000${normalizeDetailPath(file.requestPath || file.path)}`;
  const unchanged = nextFiles.length === activeDetailFiles.length
    && nextFiles.every((file, index) => fileKey(file) === fileKey(activeDetailFiles[index]));
  if (unchanged) return;
  renderDetailFileRows(nextFiles);
  scheduleDetailConnectorDraw();
}

// 渲染右侧三组信息：本次涉及的代码、空间中的仓库与理解材料。
function renderChangeDetailSide(record) {
  baseDetailFiles = getDetailFileItems(record);
  renderDetailFileRows(baseDetailFiles);

  const repositories = activeSpace?.repositories || [];
  if (repositories.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'workspace-detail-empty';
    empty.textContent = '当前空间没有仓库。';
    changeDetailRepos.replaceChildren(empty);
  } else {
    changeDetailRepos.replaceChildren(...repositories.map((repository) => {
      const name = getRepositoryName(repository.path);
      const row = document.createElement('div');
      row.className = 'workspace-detail-repo-row';
      row.title = repository.path;
      const icon = document.createElement('span');
      icon.className = 'workspace-detail-repo-icon';
      icon.setAttribute('aria-hidden', 'true');
      icon.textContent = getSpaceAvatar(name);
      const label = document.createElement('span');
      label.textContent = name;
      const type = document.createElement('span');
      type.className = 'workspace-detail-repo-type';
      type.textContent = '代码仓库';
      row.append(icon, label, type);
      return row;
    }));
  }

  const materials = [
    ['文', '技术方案'],
    ['会', `${getClientLabel(record.client)} 会话记录`],
    ['图', '代码地图'],
  ];
  changeDetailMaterials.replaceChildren(...materials.map(([iconText, labelText]) => {
    const row = document.createElement('div');
    row.className = 'workspace-detail-material-row';
    const icon = document.createElement('span');
    icon.className = 'workspace-detail-material-icon';
    icon.setAttribute('aria-hidden', 'true');
    icon.textContent = iconText;
    const label = document.createElement('span');
    label.textContent = labelText;
    const chevron = document.createElement('span');
    chevron.className = 'workspace-detail-material-chevron';
    chevron.setAttribute('aria-hidden', 'true');
    chevron.textContent = '›';
    row.append(icon, label, chevron);
    return row;
  }));
}

// 根据记录状态更新“确认说明”按钮：无作者自述、已确认或保存中时禁用。
function renderChangeDetailConfirm(record) {
  const isAuthor = record.status === 'author';
  const confirmed = isAuthor && record.confirmed === true;
  const saving = confirmingAuthorNoteId === record.id;
  changeDetailConfirmButton.disabled = !isAuthor || confirmed || saving;
  changeDetailConfirmButton.classList.toggle('primary', isAuthor && !confirmed);
  changeDetailConfirmButton.classList.toggle('is-confirmed', confirmed);
  if (!isAuthor) {
    changeDetailConfirmButton.title = '这条记录没有作者自述，无需确认';
  } else if (confirmed) {
    changeDetailConfirmButton.title = '已在本机确认这条作者说明';
  } else {
    changeDetailConfirmButton.title = saving ? '正在保存确认状态…' : '确认已阅读并认可这条作者说明';
  }
  changeDetailConfirmLabel.textContent = confirmed ? '已确认说明' : '确认说明';
}

function showDetailConfirmStatus(message, isError = false) {
  changeDetailConfirmStatus.textContent = message;
  changeDetailConfirmStatus.classList.toggle('is-error', isError);
  changeDetailConfirmStatus.hidden = !message;
}

// 根据单行折叠时的实际高度判断对话文本是否超过一行，并同步展开按钮的可见状态。
function refreshConversationToggles() {
  const pairs = [
    [changeDetailUserPrompt, changeDetailUserPromptToggle],
    [changeDetailAssistantReply, changeDetailAssistantReplyToggle],
  ];
  for (const [textElement, toggleButton] of pairs) {
    if (textElement.classList.contains('is-empty')) {
      toggleButton.hidden = true;
      continue;
    }
    if (textElement.classList.contains('is-collapsed')) {
      const collapsible = textElement.scrollHeight > textElement.clientHeight + 1;
      textElement.dataset.collapsible = String(collapsible);
      toggleButton.hidden = !collapsible;
    } else {
      toggleButton.hidden = textElement.dataset.collapsible !== 'true';
    }
  }
}

// 把对话折叠状态测量合并到下一帧，避免布局未完成时读取到错误的尺寸。
function scheduleConversationToggleRefresh() {
  if (conversationRefreshFrame) cancelAnimationFrame(conversationRefreshFrame);
  conversationRefreshFrame = requestAnimationFrame(() => {
    conversationRefreshFrame = 0;
    refreshConversationToggles();
  });
}

// 切换单段对话文本的展开/收起状态，默认收起时只显示第一行并保留省略号。
function toggleConversationText(textElement, toggleButton) {
  const collapsed = textElement.classList.toggle('is-collapsed');
  toggleButton.setAttribute('aria-expanded', String(!collapsed));
  toggleButton.textContent = collapsed ? '展开' : '收起';
  scheduleConversationToggleRefresh();
}

// 渲染单段对话文本，缺失时显示占位提示，并重置为单行折叠状态。
function renderConversationText(textElement, toggleButton, value, emptyCopy) {
  const text = typeof value === 'string' ? value.trim() : '';
  textElement.textContent = text || emptyCopy;
  textElement.classList.toggle('is-empty', !text);
  textElement.classList.add('is-collapsed');
  textElement.dataset.collapsible = 'false';
  toggleButton.hidden = true;
  toggleButton.setAttribute('aria-expanded', 'false');
  toggleButton.textContent = '展开';
}

// 渲染详情页“本轮对话”卡片中的用户输入与最后一条回复；内容缺失时显示占位提示。
function renderChangeDetailConversation(record) {
  const userPrompt = typeof record.userPrompt === 'string' ? record.userPrompt.trim() : '';
  const lastReply = typeof record.lastReply === 'string' ? record.lastReply.trim() : '';
  changeDetailConversationCard.hidden = !userPrompt && !lastReply;
  renderConversationText(changeDetailUserPrompt, changeDetailUserPromptToggle, userPrompt, '未捕获用户输入。');
  renderConversationText(changeDetailAssistantReply, changeDetailAssistantReplyToggle, lastReply, '未捕获最后一条回复。');
  scheduleConversationToggleRefresh();
}

// 用选中的编码记录填充详情页，未捕获的字段以空状态或提示文案呈现。
function renderChangeDetail(record) {
  changeDetailSpaceName.textContent = activeSpace?.name || '项目空间';
  changeDetailDate.textContent = formatRecordDate(record.capturedAt);
  changeDetailTitle.textContent = record.title || '未命名编码记录';

  const summary = typeof record.summary === 'string' ? record.summary.trim() : '';
  changeDetailSummary.textContent = summary;
  changeDetailSummary.hidden = summary.length === 0;

  showDetailConfirmStatus('');
  renderChangeDetailMeta(record);
  renderChangeDetailConversation(record);
  renderChangeDetailAuthor(record);
  renderChangeDetailConfirm(record);
  renderChangeDetailRelated(record);
  renderChangeDetailSide(record);
  void loadInferenceForRecord(record);
}

// 点击“确认说明”后调用主进程持久化确认状态，并同步刷新当前详情页的状态标签、徽标与按钮。
async function confirmActiveAuthorNote() {
  if (!activeChangeRecord || !activeSpace || confirmingAuthorNoteId === activeChangeRecord.id) return;
  const record = activeChangeRecord;
  if (record.status !== 'author' || record.confirmed === true) return;
  confirmingAuthorNoteId = record.id;
  showDetailConfirmStatus('');
  renderChangeDetailConfirm(record);
  let result;
  try {
    result = await window.whyWeave.confirmAuthorNote({
      directoryName: activeSpace.directoryName,
      recordId: record.id,
    });
  } catch {
    result = { ok: false, message: '确认说明失败，请重试。' };
  }
  if (confirmingAuthorNoteId === record.id) confirmingAuthorNoteId = null;
  if (activeChangeRecord !== record) return;
  if (!result?.ok) {
    renderChangeDetailConfirm(record);
    showDetailConfirmStatus(result?.message || '确认说明失败，请重试。', true);
    return;
  }
  record.confirmed = true;
  record.confirmedAt = result.confirmedAt || result.record?.confirmedAt || new Date().toISOString();
  renderChangeDetailMeta(record);
  renderAuthorBadge(record);
  renderChangeDetailConfirm(record);
  showDetailConfirmStatus('已确认这条作者说明。');
}

function createInferenceElement(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function getConfidenceLabel(confidence) {
  if (confidence === 'high') return '高置信';
  if (confidence === 'low') return '低置信';
  return '中置信';
}

// 渲染推断结论：目标、摘要、实现选择（含置信度与代码引用）、不确定之处和来源元信息。
function appendInferenceResult(container, result, meta) {
  const block = createInferenceElement('div', 'workspace-inference-result');
  block.append(createInferenceElement('div', 'workspace-inference-goal', result.goal || ''));
  if (result.summary) {
    block.append(createInferenceElement('p', 'workspace-inference-summary', result.summary));
  }
  const decisions = Array.isArray(result.decisions) ? result.decisions : [];
  if (decisions.length > 0) {
    const list = createInferenceElement('div', 'workspace-inference-decisions');
    decisions.forEach((decision, index) => {
      const row = createInferenceElement('div', 'workspace-inference-decision');
      const num = createInferenceElement('span', 'workspace-detail-decision-num', String(index + 1));
      const copy = createInferenceElement('div', 'workspace-inference-decision-copy');
      const head = createInferenceElement('div', 'workspace-inference-decision-head');
      head.append(
        createInferenceElement('span', 'workspace-inference-choice', decision.choice),
        createInferenceElement(
          'span',
          `workspace-inference-confidence is-${decision.confidence}`,
          getConfidenceLabel(decision.confidence),
        ),
      );
      copy.append(head);
      if (decision.reason && decision.reason !== '未记录') {
        copy.append(createInferenceElement('div', 'workspace-inference-reason', `理由：${decision.reason}`));
      }
      if (Array.isArray(decision.evidence) && decision.evidence.length > 0) {
        const refs = createInferenceElement('div', 'workspace-inference-refs');
        for (const ref of decision.evidence) {
          const range = formatCodeRefRange(ref);
          const refLabel = `${ref.repository ? `${ref.repository} / ` : ''}${ref.path}`;
          const chipText = range ? `${refLabel} · ${range}` : refLabel;
          const chip = createInferenceElement('button', 'workspace-inference-ref', chipText);
          chip.type = 'button';
          chip.title = refLabel;
          chip.setAttribute('aria-label', `查看变更代码：${chipText}`);
          chip.dataset.codeRefPath = ref.path;
          chip.dataset.repository = ref.repository || '';
          if (ref.lineStart) chip.dataset.lineStart = String(ref.lineStart);
          if (ref.lineEnd) chip.dataset.lineEnd = String(ref.lineEnd);
          refs.append(chip);
        }
        copy.append(refs);
      }
      row.append(num, copy);
      list.append(row);
    });
    block.append(list);
  }
  if (Array.isArray(result.uncertainties) && result.uncertainties.length > 0) {
    const box = createInferenceElement('div', 'workspace-inference-uncertainties');
    box.append(createInferenceElement('div', 'workspace-inference-section-label', '不确定之处'));
    for (const item of result.uncertainties) {
      box.append(createInferenceElement('div', 'workspace-inference-uncertainty', item));
    }
    block.append(box);
  }
  const metaParts = ['WhyWeave 推断'];
  if (meta?.model?.model) metaParts.push(meta.model.model);
  const time = formatRecordTime(meta?.createdAt);
  if (time) metaParts.push(time);
  if (result.confidence) metaParts.push(`整体${getConfidenceLabel(result.confidence)}`);
  block.append(createInferenceElement('div', 'workspace-inference-meta', metaParts.join(' · ')));
  if (meta?.lastError?.message) {
    block.append(createInferenceElement(
      'div',
      'workspace-inference-notice is-error',
      `上次重新生成失败：${meta.lastError.message}`,
    ));
  }
  container.append(block);
}

// 渲染“解释依据”摘要：对话是否包含、代码证据覆盖范围、快照完整性与排除项。
function appendInferenceEvidence(container, preview) {
  if (!preview) return;
  const list = createInferenceElement('div', 'workspace-detail-evidence');
  list.append(createInferenceElement('div', 'workspace-detail-evidence-label', '解释依据'));
  const addItem = (text, title = '') => {
    const item = createInferenceElement('div', 'workspace-detail-evidence-item');
    const icon = createInferenceElement('span', 'workspace-detail-evidence-icon', '↗');
    icon.setAttribute('aria-hidden', 'true');
    const label = createInferenceElement('span', '', text);
    if (title) label.title = title;
    item.append(icon, label);
    list.append(item);
  };
  if (preview.recordCount > 1) {
    const names = Array.isArray(preview.repositoryNames) ? preview.repositoryNames.join('、') : '';
    addItem(`关联变更 · 已合并 ${preview.recordCount} 条记录${names ? `（${names}）` : ''}的对话与代码证据`);
  }
  addItem(preview.promptChars > 0
    ? `用户输入 · 已包含（${preview.promptChars} 字符）`
    : '用户输入 · 未捕获');
  addItem(preview.replyChars > 0
    ? `最终回复 · 已包含（${preview.replyChars} 字符）`
    : '最终回复 · 未捕获');
  addItem(preview.changedFiles > 0
    ? `代码变更 · 已包含 ${preview.includedFiles}/${preview.changedFiles} 个文件（${preview.includedChars} 字符）`
    : '代码变更 · 没有捕获到文件');
  if (preview.captureState === 'partial') {
    addItem('代码快照未完整捕获，部分变更证据可能缺失');
  }
  const excluded = Array.isArray(preview.excludedFiles) ? preview.excludedFiles : [];
  if (excluded.length > 0) {
    const names = excluded.slice(0, 3).map((item) => item.path).join('、');
    const title = excluded.map((item) => `${item.path}（${item.reason}）`).join('\n');
    addItem(`已按 Hook 规则排除 ${excluded.length} 个文件：${names}${excluded.length > 3 ? ' 等' : ''}`, title);
  }
  const omissions = Array.isArray(preview.omissions) ? preview.omissions : [];
  if (omissions.length > 0) {
    addItem(
      `证据已按预算裁剪：${omissions[0]}${omissions.length > 1 ? ` 等 ${omissions.length} 项` : ''}`,
      omissions.join('\n'),
    );
  }
  container.append(list);
}

function createInferenceButton(label, action, { force = false, primary = false, disabled = false } = {}) {
  const button = createInferenceElement(
    'button',
    `workspace-inference-button${primary ? ' primary' : ''}`,
    label,
  );
  button.type = 'button';
  button.dataset.inferenceAction = action;
  if (force) button.dataset.inferenceForce = 'true';
  button.disabled = disabled;
  return button;
}

// 根据主进程返回的状态渲染推断卡片：未生成、进行中、失败、已过期或已完成，并附带依据摘要。
function renderInferenceState(record, state) {
  const body = changeDetailInferenceBody;
  body.replaceChildren();
  if (!state || state.state === 'not_applicable') {
    changeDetailInferenceBadge.textContent = '无需推断';
    body.append(createInferenceElement(
      'div',
      'workspace-detail-infobox',
      '这条记录已包含编码 AI 的作者自述，不提供第三方 AI 推断。',
    ));
    syncDetailFilesWithInference(state);
    scheduleDetailConnectorDraw();
    return;
  }
  const badges = {
    none: '未生成 · 需手动触发',
    running: '推断中…',
    ready: 'WhyWeave 推断',
    stale: '推断已过期',
    failed: '生成失败',
  };
  changeDetailInferenceBadge.textContent = badges[state.state] || '未生成';
  const preview = state.preview || {};
  const groupCount = Number.isInteger(preview.recordCount) ? preview.recordCount : 1;
  const repositoryNames = Array.isArray(preview.repositoryNames) ? preview.repositoryNames : [];
  if (state.result && (state.state === 'ready' || state.state === 'stale')) {
    appendInferenceResult(body, state.result, state.meta);
  }
  if (groupCount > 1) {
    const repoText = repositoryNames.length > 0 ? `（${repositoryNames.join('、')}）` : '';
    body.prepend(createInferenceElement(
      'div',
      'workspace-detail-infobox workspace-inference-shared',
      `这条推断覆盖 ${groupCount} 条关联变更${repoText}，在任意一条关联记录中触发一次即可共享结果。`,
    ));
  }
  if (state.state === 'none') {
    const hasAuthorNote = record?.status === 'author';
    const message = hasAuthorNote
      ? (groupCount > 1
        ? '这些关联变更包含作者自述。你可以手动选择是否将关联记录的用户输入、最终回复和代码变更发送给第三方 AI，生成一次共享的 WhyWeave 推断。'
        : '这条记录已包含作者自述。你可以手动选择是否将本轮用户输入、最后一条回复和代码变更发送给第三方 AI，生成独立的 WhyWeave 推断。')
      : (groupCount > 1
        ? '这些关联变更没有捕获到作者自述。你可以手动选择是否将关联记录的用户输入、最终回复和代码变更发送给第三方 AI，生成一次共享的 WhyWeave 推断。'
        : '这条记录没有捕获到作者自述。你可以手动选择是否将本轮用户输入、最后一条回复和代码变更发送给第三方 AI，生成独立的 WhyWeave 推断。');
    body.append(createInferenceElement('div', 'workspace-detail-infobox', message));
  } else if (state.state === 'failed') {
    body.append(createInferenceElement(
      'div',
      'workspace-inference-notice is-error',
      state.message || '生成推断失败。',
    ));
  } else if (state.state === 'running') {
    body.append(createInferenceElement(
      'div',
      'workspace-detail-infobox',
      '正在调用第三方 AI 生成推断，请稍候…',
    ));
  } else if (state.state === 'stale') {
    body.append(createInferenceElement(
      'div',
      'workspace-inference-notice',
      '证据或模型配置已变化，当前结果可能已过期。',
    ));
  }
  const config = state.config || {};
  if (state.state !== 'running' && !config.configured) {
    body.append(createInferenceElement(
      'div',
      'workspace-inference-notice',
      '尚未配置第三方 AI：请在设置中填写模型 ID 和 API Key。',
    ));
  }
  const actions = createInferenceElement('div', 'workspace-inference-actions');
  if (state.state === 'running') {
    actions.append(createInferenceButton('取消', 'cancel'));
  } else if (state.state === 'none') {
    actions.append(createInferenceButton('生成第三方 AI 推断', 'generate', {
      primary: true,
      disabled: !config.configured,
    }));
  } else if (state.state === 'failed') {
    actions.append(createInferenceButton('重试', 'generate', {
      force: true,
      primary: true,
      disabled: !config.configured,
    }));
  } else if (state.state === 'stale') {
    actions.append(createInferenceButton('重新生成', 'generate', {
      force: true,
      primary: true,
      disabled: !config.configured,
    }));
  } else if (state.state === 'ready') {
    actions.append(createInferenceButton('重新生成', 'generate', {
      force: true,
      disabled: !config.configured,
    }));
  }
  if (!config.configured && state.state !== 'running') {
    actions.append(createInferenceButton('打开设置', 'configure'));
  }
  if (actions.childElementCount > 0) body.append(actions);
  appendInferenceEvidence(body, state.preview);
  syncDetailFilesWithInference(state);
  scheduleDetailConnectorDraw();
}

// 从主进程读取当前记录的推断状态；切换记录或离开详情后丢弃过期结果。
async function loadInferenceForRecord(record) {
  if (!record || !activeSpace) return;
  const token = ++inferenceRequestToken;
  activeInference = null;
  changeDetailInferenceBadge.textContent = '读取中…';
  changeDetailInferenceBody.replaceChildren(
    createInferenceElement('div', 'workspace-detail-infobox', '正在读取推断状态…'),
  );
  scheduleDetailConnectorDraw();
  try {
    const result = await window.whyWeave.getInference({
      directoryName: activeSpace.directoryName,
      recordId: record.id,
    });
    if (token !== inferenceRequestToken || activeChangeRecord !== record || workspaceChangeDetail.hidden) return;
    activeInference = result?.ok ? result : { state: 'failed', message: result?.message || '读取推断状态失败。' };
  } catch {
    if (token !== inferenceRequestToken || activeChangeRecord !== record || workspaceChangeDetail.hidden) return;
    activeInference = { state: 'failed', message: '读取推断状态失败。' };
  }
  renderInferenceState(record, activeInference);
}

// 填充确认弹层中的发送预览：模型、对话与代码字数、快照完整性、排除和截断提示。
function openInferenceConfirm(force) {
  if (!activeInference || !activeChangeRecord) return;
  const config = activeInference.config || {};
  const preview = activeInference.preview || {};
  inferenceConfirmForce = force;
  inferenceConfirmTrigger = document.activeElement;
  inferenceConfirmDetails.replaceChildren();
  const addRow = (label, value) => {
    const row = createInferenceElement('div', 'inference-modal-row');
    row.append(
      createInferenceElement('span', 'inference-modal-label', label),
      createInferenceElement('span', 'inference-modal-value', value),
    );
    inferenceConfirmDetails.append(row);
  };
  addRow('模型', `${config.model || '未配置'}（${config.provider || 'openai-compatible'}）`);
  const groupCount = Number.isInteger(preview.recordCount) ? preview.recordCount : 1;
  const repositoryNames = Array.isArray(preview.repositoryNames) ? preview.repositoryNames : [];
  if (groupCount > 1) {
    const repoText = repositoryNames.length > 0 ? ` · ${repositoryNames.join('、')}` : '';
    addRow('关联变更', `${groupCount} 条记录${repoText}`);
  }
  addRow('用户输入', preview.promptChars > 0 ? `已包含 · ${preview.promptChars} 字符` : '未包含');
  addRow('最终回复', preview.replyChars > 0 ? `已包含 · ${preview.replyChars} 字符` : '未包含');
  addRow('代码证据', preview.changedFiles > 0
    ? `${preview.includedFiles} / ${preview.changedFiles} 个文件 · ${preview.includedChars} 字符`
    : '没有捕获到代码变更');
  const stateLabels = { complete: '完整', partial: '部分捕获', failed: '捕获失败' };
  addRow('快照状态', stateLabels[preview.captureState] || '未知');
  const warnings = [];
  if (groupCount > 1) {
    warnings.push(`本次推断会合并发送 ${groupCount} 条关联记录中的对话和代码证据。`);
  }
  if (preview.captureState === 'partial') warnings.push('代码快照未完整捕获，部分变更证据可能缺失。');
  if (preview.truncated) warnings.push('部分 diff 或未跟踪文件已按预算截断。');
  if (Array.isArray(preview.excludedFiles) && preview.excludedFiles.length > 0) {
    warnings.push(`有 ${preview.excludedFiles.length} 个文件按 Hook 规则排除，不会发送。`);
  }
  if (Array.isArray(preview.omissions) && preview.omissions.length > 0) {
    warnings.push(`证据裁剪说明：${preview.omissions.slice(0, 2).join(' ')}`);
  }
  inferenceConfirmWarnings.textContent = warnings.join('\n');
  inferenceConfirmWarnings.hidden = warnings.length === 0;
  inferenceConfirm.hidden = false;
  inferenceConfirmCancel.focus();
}

function closeInferenceConfirm() {
  if (inferenceConfirm.hidden) return;
  inferenceConfirm.hidden = true;
  inferenceConfirmForce = false;
  if (inferenceConfirmTrigger?.isConnected) inferenceConfirmTrigger.focus({ preventScroll: true });
  inferenceConfirmTrigger = null;
}

// 用户确认后发送单次推断请求；结果先切换为运行态，最终状态由主进程事件与返回值共同收敛。
async function submitInferenceConfirm() {
  if (!activeChangeRecord || !activeSpace) return;
  const record = activeChangeRecord;
  const force = inferenceConfirmForce;
  closeInferenceConfirm();
  let result;
  try {
    result = await window.whyWeave.generateInference({
      directoryName: activeSpace.directoryName,
      recordId: record.id,
      force,
    });
  } catch {
    result = { ok: false, message: '生成推断请求失败，请重试。' };
  }
  if (activeChangeRecord !== record || workspaceChangeDetail.hidden) return;
  if (!result?.ok) {
    activeInference = {
      ...(activeInference || {}),
      state: 'failed',
      message: result?.message || '生成推断失败。',
    };
  } else {
    activeInference = { ...(activeInference || {}), ...result };
  }
  renderInferenceState(record, activeInference);
}

function handleInferenceAction(event) {
  const ref = event.target.closest('.workspace-inference-ref[data-code-ref-path]');
  if (ref) {
    openCodeRefDiff(ref);
    return;
  }
  const button = event.target.closest('[data-inference-action]');
  if (!button || button.disabled || !activeChangeRecord) return;
  if (button.dataset.inferenceAction === 'cancel') {
    void window.whyWeave.cancelInference({ recordId: activeChangeRecord.id });
    return;
  }
  if (button.dataset.inferenceAction === 'generate') {
    openInferenceConfirm(button.dataset.inferenceForce === 'true');
  }
  if (button.dataset.inferenceAction === 'configure') {
    window.location.hash = '#llm-settings';
  }
}

// 把快照返回的 diff 行渲染成带新旧行号与增删标记的代码块。
function renderCodeLines(lines, container = workspaceDiffBody) {
  const fragment = document.createDocumentFragment();
  for (const line of lines) {
    const row = document.createElement('div');
    row.className = `workspace-detail-code-line is-${line.type || 'context'}`;
    if (line.type === 'hunk' || line.type === 'meta') {
      row.textContent = line.text || '';
      fragment.append(row);
      continue;
    }

    const oldNum = document.createElement('span');
    oldNum.className = 'workspace-detail-code-num';
    oldNum.textContent = Number.isInteger(line.oldLine) ? String(line.oldLine) : '';
    const newNum = document.createElement('span');
    newNum.className = 'workspace-detail-code-num';
    newNum.textContent = Number.isInteger(line.newLine) ? String(line.newLine) : '';
    const sign = document.createElement('span');
    sign.className = 'workspace-detail-code-sign';
    sign.textContent = line.type === 'add' ? '+' : (line.type === 'del' ? '-' : ' ');
    const code = document.createElement('code');
    code.textContent = line.text || ' ';
    row.append(oldNum, newNum, sign, code);
    fragment.append(row);
  }
  container.replaceChildren(fragment);
}

// 更新抽屉的状态提示；空字符串会隐藏状态区，isError 用于标记读取失败。
function setDiffStatus(message, isError = false) {
  workspaceDiffStatus.hidden = !message;
  workspaceDiffStatus.textContent = message;
  workspaceDiffStatus.classList.toggle('is-error', isError && Boolean(message));
}

// 切换右侧文件行的高亮，index 为 -1 时清除全部高亮。
function highlightDiffFileRow(index) {
  const rows = changeDetailFiles.querySelectorAll('.workspace-detail-file-row');
  rows.forEach((row, rowIndex) => {
    row.classList.toggle('is-active', rowIndex === index);
  });
}

// 用当前文件信息刷新抽屉标题、仓库、路径、行号范围与上一个/下一个按钮状态。
function renderDiffHeader(file, index) {
  const repositories = activeChangeRecord?.repositories || [];
  const repositoryPath = file.repository
    || (repositories.length === 1 ? repositories[0].path : '');
  workspaceDiffRepo.textContent = repositoryPath
    ? getRepositoryName(repositoryPath)
    : '源码位置';
  workspaceDiffTitle.textContent = file.name;

  const path = document.createElement('span');
  path.className = 'workspace-diff-path';
  path.textContent = file.path;
  path.title = file.title;
  workspaceDiffMeta.replaceChildren(path);

  const rangeText = formatCodeRefRange(file);
  if (rangeText) {
    const range = document.createElement('span');
    range.className = 'workspace-diff-range';
    range.textContent = rangeText;
    workspaceDiffMeta.append(range);
  }

  workspaceDiffPrev.disabled = index <= 0 || index >= activeDetailFiles.length;
  workspaceDiffNext.disabled = index < 0 || index >= activeDetailFiles.length - 1;
  workspaceDiffPosition.textContent = index >= 0 ? `${index + 1} / ${activeDetailFiles.length}` : '';
}

// 在抽屉头部追加本次 diff 的新增与删除行数统计。
function appendDiffStats(lines) {
  let added = 0;
  let removed = 0;
  for (const line of lines) {
    if (line.type === 'add') added += 1;
    else if (line.type === 'del') removed += 1;
  }
  if (added === 0 && removed === 0) return;
  if (added > 0) {
    const stat = document.createElement('span');
    stat.className = 'workspace-diff-stat is-add';
    stat.textContent = `+${added}`;
    workspaceDiffMeta.append(stat);
  }
  if (removed > 0) {
    const stat = document.createElement('span');
    stat.className = 'workspace-diff-stat is-del';
    stat.textContent = `−${removed}`;
    workspaceDiffMeta.append(stat);
  }
}

// 按 activeDetailFiles 中的索引读取对应文件变更，并在抽屉 body 中渲染统一 diff；支持传入证据引用覆盖文件范围。
async function loadDiffAtIndex(index, fileOverride = null) {
  const record = activeChangeRecord;
  const file = fileOverride || activeDetailFiles[index];
  if (!record || !file) return;
  activeDiffIndex = index;
  const token = ++diffRequestToken;
  renderDiffHeader(file, index);
  highlightDiffFileRow(index);
  setDiffStatus('正在读取变更代码…');
  workspaceDiffBody.replaceChildren();
  workspaceDiffFoot.textContent = '';

  let result;
  try {
    result = await window.whyWeave.readChangeCode({
      snapshotRefs: record.snapshotRefs || [],
      repositoryRoots: file.repository ? [file.repository] : (record.repositories || []).map((repository) => repository.path),
      path: file.requestPath,
      lineStart: file.lineStart,
      lineEnd: file.lineEnd,
    });
  } catch {
    result = null;
  }

  if (token !== diffRequestToken) return;
  if (!result?.ok) {
    setDiffStatus(result?.message || '读取变更代码失败。', true);
    return;
  }
  if (!result.found) {
    setDiffStatus(result.message || '没有找到变更代码。', true);
    return;
  }
  const lines = Array.isArray(result.lines) ? result.lines : [];
  if (lines.length === 0) {
    setDiffStatus(result.message || '指定行范围内没有捕获到变更。');
    return;
  }

  setDiffStatus('');
  renderCodeLines(lines, workspaceDiffBody);
  appendDiffStats(lines);

  const footParts = [
    result.kind === 'file' ? '来自本轮快照 · 未跟踪文件' : '来自本轮快照 · tracked.patch',
  ];
  if (result.truncated) footParts.push('已截断，仅显示锚点附近代码');
  if (record.captureState === 'partial') footParts.push('快照未完整捕获');
  workspaceDiffFoot.textContent = footParts.join(' · ');
}

// 从右侧文件行打开 diff 抽屉，记录触发按钮以便关闭后恢复焦点；可覆盖文件项以展示指定证据范围。
function openDiffDrawer(index, trigger, fileOverride = null) {
  const file = fileOverride || activeDetailFiles[index];
  if (!file) return;
  diffTriggerElement = trigger || null;
  workspaceDiffDrawer.hidden = false;
  workspaceDiffPanel.focus({ preventScroll: true });
  void loadDiffAtIndex(index, fileOverride);
}

// 点击推断证据或作者代码引用时打开对应快照 diff；输入触发按钮，复用右侧已有文件项以保持高亮与导航，无返回值。
function openCodeRefDiff(trigger) {
  if (!activeChangeRecord || !trigger) return;
  const refPath = normalizeDetailPath(trigger.dataset.codeRefPath);
  if (!refPath) return;
  const parsedStart = Number(trigger.dataset.lineStart);
  const parsedEnd = Number(trigger.dataset.lineEnd);
  const refRepository = trigger.dataset.repository || '';
  const ref = {
    path: refPath,
    repository: refRepository,
    lineStart: Number.isInteger(parsedStart) && parsedStart > 0 ? parsedStart : null,
    lineEnd: Number.isInteger(parsedEnd) && parsedEnd > 0 ? parsedEnd : null,
  };
  const index = findDetailFileIndexForRef(ref.path, ref.repository);
  const baseFile = index >= 0 ? activeDetailFiles[index] : null;
  const file = baseFile
    ? {
      ...baseFile,
      repository: baseFile.repository || resolveRepositoryRootForRef(ref.repository),
      lineStart: ref.lineStart || baseFile.lineStart,
      lineEnd: ref.lineStart ? (ref.lineEnd || ref.lineStart) : baseFile.lineEnd,
    }
    : createDetailFileFromRef(ref);
  openDiffDrawer(index, trigger, file);
}

// 关闭 diff 抽屉并清理请求；restoreFocus 为 false 时不等焦点回到原文件行。
function closeDiffDrawer({ restoreFocus = true } = {}) {
  if (workspaceDiffDrawer.hidden) return;
  diffRequestToken += 1;
  const closedIndex = activeDiffIndex;
  const rows = changeDetailFiles.querySelectorAll('.workspace-detail-file-row');
  workspaceDiffDrawer.hidden = true;
  workspaceDiffBody.replaceChildren();
  workspaceDiffRepo.textContent = '';
  workspaceDiffTitle.textContent = '变更代码';
  workspaceDiffMeta.replaceChildren();
  workspaceDiffPosition.textContent = '';
  workspaceDiffFoot.textContent = '';
  setDiffStatus('');
  activeDiffIndex = -1;
  highlightDiffFileRow(-1);
  const trigger = diffTriggerElement || rows[closedIndex];
  diffTriggerElement = null;
  if (restoreFocus && trigger?.isConnected) trigger.focus({ preventScroll: true });
}

// 在抽屉内循环 Tab 焦点，避免键盘焦点移动到被遮罩覆盖的详情页。
function trapDiffDrawerFocus(event) {
  if (workspaceDiffDrawer.hidden || event.key !== 'Tab') return;
  const focusables = Array.from(workspaceDiffPanel.querySelectorAll('button:not(:disabled)'));
  if (focusables.length === 0) {
    event.preventDefault();
    workspaceDiffPanel.focus({ preventScroll: true });
    return;
  }
  const first = focusables[0];
  const last = focusables[focusables.length - 1];
  const isPanelFocus = document.activeElement === workspaceDiffPanel;
  if (event.shiftKey && (isPanelFocus || document.activeElement === first)) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
}

// 打开详情时自动标记记录为已查看：先即时更新角标，再异步持久化；失败时回滚为待查看。
async function markChangeRecordViewed(record) {
  if (!record || record.viewed === true || !activeSpace) return;
  const spaceDirectoryName = activeSpace.directoryName;
  const listRecord = changeRecords.find((item) => item.id === record.id) || null;
  pendingChangeViewIds.add(record.id);
  locallyViewedRecordIds.add(record.id);
  const viewedAt = new Date().toISOString();
  record.viewed = true;
  record.viewedAt = viewedAt;
  if (listRecord && listRecord !== record) {
    listRecord.viewed = true;
    listRecord.viewedAt = viewedAt;
  }
  updateChangeRailBadge();
  try {
    const result = await window.whyWeave.markChangeViewed({
      directoryName: spaceDirectoryName,
      recordId: record.id,
    });
    if (!result?.ok) throw new Error(result?.message || '标记已查看失败。');
    const persistedAt = result.viewedAt || viewedAt;
    record.viewedAt = persistedAt;
    if (listRecord && listRecord !== record) listRecord.viewedAt = persistedAt;
    pendingChangeViewIds.delete(record.id);
  } catch {
    pendingChangeViewIds.delete(record.id);
    locallyViewedRecordIds.delete(record.id);
    record.viewed = false;
    record.viewedAt = null;
    if (listRecord && listRecord !== record) {
      listRecord.viewed = false;
      listRecord.viewedAt = null;
    }
    if (activeSpace?.directoryName === spaceDirectoryName) {
      updateChangeRailBadge();
      if (!workspaceChangeView.hidden) void loadChangeRecords();
    }
  }
}

// 从列表打开详情：记录来源卡片与当前记录、渲染内容，再由 setWorkspaceView 统一切换视图并标记已查看。
function openChangeDetail(record, card) {
  closeDiffDrawer({ restoreFocus: false });
  lastChangeCard = card || lastChangeCard;
  activeChangeRecord = record;
  renderChangeDetail(record);
  setWorkspaceView('change-detail');
  void markChangeRecordViewed(record);
}

// 返回列表时把焦点还给刚才打开的卡片，卡片已被重新渲染时保持默认焦点。
function closeChangeDetail() {
  closeDiffDrawer({ restoreFocus: false });
  closeInferenceConfirm();
  inferenceRequestToken += 1;
  activeInference = null;
  setWorkspaceView('change');
  if (lastChangeCard?.isConnected) lastChangeCard.focus({ preventScroll: true });
}

// 在文件阅读器、变更理解列表/详情和项目变更之间切换；详情页沿用“变更理解”的导航高亮。
function setWorkspaceView(view) {
  const showReader = view === 'reader';
  const showChangeList = view === 'change';
  const showChangeDetail = view === 'change-detail';
  const showProjectDiff = view === 'project-diff';
  if (!showChangeDetail) closeDiffDrawer({ restoreFocus: false });
  readerView.hidden = !showReader;
  workspaceChangeView.hidden = !showChangeList;
  workspaceChangeDetail.hidden = !showChangeDetail;
  workspaceProjectDiffView.hidden = !showProjectDiff;
  const railView = showChangeDetail ? 'change' : view;
  workspaceViewButtons.forEach((button) => {
    const isActive = button.dataset.workspaceView === railView;
    button.classList.toggle('active', isActive);
    if (isActive) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  });
  if (showReader && monacoEditor) monacoEditor.layout();
  if (showChangeList) void loadChangeRecords();
  if (showChangeDetail) {
    workspaceChangeDetail.scrollTop = 0;
    workspaceChangeDetail.focus({ preventScroll: true });
    scheduleDetailConnectorDraw();
    scheduleConversationToggleRefresh();
  } else {
    changeDetailConnectors.replaceChildren();
  }
  if (showProjectDiff) {
    if (monacoDiffEditor) monacoDiffEditor.layout();
    if (activeSpace) {
      const savedTarget = projectDiffTargetByRepo.get(projectDiffRepositoryIndex) ?? null;
      void loadProjectDiffOverview({ targetBranch: savedTarget, preserveSelection: true });
    }
  }
}

function showReaderTreeStatus(message) {
  readerTreeStatus.textContent = message;
  readerTreeStatus.hidden = !message;
}

// 按需加载 Monaco（本地 AMD 构建），只创建一次编辑器实例。
function loadMonaco() {
  if (window.monaco) return Promise.resolve(window.monaco);
  if (monacoLoadPromise) return monacoLoadPromise;
  monacoLoadPromise = new Promise((resolve, reject) => {
    if (typeof window.require !== 'function' || typeof window.require.config !== 'function') {
      reject(new Error('Monaco loader unavailable'));
      return;
    }
    window.require.config({ paths: { vs: 'node_modules/monaco-editor/min/vs' } });
    window.require(['vs/editor/editor.main'], () => resolve(window.monaco), reject);
  });
  monacoLoadPromise.catch(() => {
    monacoLoadPromise = null;
  });
  return monacoLoadPromise;
}

async function ensureReaderEditor() {
  if (monacoEditor) return monacoEditor;
  const monaco = await loadMonaco();
  monacoEditor = monaco.editor.create(readerEditorHost, {
    value: '',
    language: 'plaintext',
    theme: 'vs',
    readOnly: true,
    domReadOnly: true,
    automaticLayout: true,
    minimap: { enabled: false },
    scrollBeyondLastLine: false,
    fontSize: 13,
    lineHeight: 21,
    renderLineHighlight: 'none',
    folding: true,
    contextmenu: false,
    padding: { top: 12, bottom: 12 },
  });
  return monacoEditor;
}

function getProjectDiffStatusLabel(status) {
  return PROJECT_DIFF_STATUS_LABELS[status] || status || '变更';
}

// 释放当前左右对比模型并清空 Diff 编辑器绑定，避免切换分支或空间后残留旧内容。
function disposeProjectDiffModels() {
  if (monacoDiffEditor) monacoDiffEditor.setModel(null);
  if (projectDiffOriginalModel) {
    projectDiffOriginalModel.dispose();
    projectDiffOriginalModel = null;
  }
  if (projectDiffModifiedModel) {
    projectDiffModifiedModel.dispose();
    projectDiffModifiedModel = null;
  }
}

function setProjectDiffSideLabel(element, text) {
  element.textContent = text;
  element.title = text;
}

function showProjectDiffStatus(message, isError = false) {
  projectDiffStatus.textContent = message;
  projectDiffStatus.hidden = !message;
  projectDiffStatus.classList.toggle('is-error', Boolean(message && isError));
}

function setProjectDiffEmptyState(message) {
  projectDiffEmpty.textContent = message;
  projectDiffEmpty.hidden = false;
  projectDiffEditorHost.hidden = true;
}

// 切换项目空间时重置项目变更页状态、目标分支缓存与已创建的对比模型。
function resetProjectDiffView() {
  projectDiffRequestToken += 1;
  projectDiffFileRequestToken += 1;
  projectDiffRepositoryIndex = 0;
  projectDiffTargetBranch = null;
  projectDiffOverview = null;
  projectDiffSelectedPath = null;
  projectDiffLoading = false;
  projectDiffTargetByRepo.clear();
  disposeProjectDiffModels();
  projectDiffRepoSelect.replaceChildren();
  projectDiffRepoSelect.disabled = true;
  projectDiffBranchSelect.replaceChildren();
  projectDiffBranchSelect.disabled = true;
  projectDiffRefresh.disabled = true;
  updateProjectDiffContextLabels(null);
  projectDiffSummary.textContent = '请选择仓库与目标分支。';
  projectDiffFiles.replaceChildren();
  projectDiffFileTitle.textContent = '选择文件查看 Diff';
  projectDiffFileTitle.title = '';
  projectDiffFileMeta.textContent = '';
  setProjectDiffSideLabel(projectDiffSideCurrent, '当前分支');
  setProjectDiffSideLabel(projectDiffSideTarget, '目标分支');
  showProjectDiffStatus('', false);
  setProjectDiffEmptyState('选择左侧文件查看左右对比。');
}

// 填充当前项目空间登记的仓库选项，多仓库空间可在同一页面切换查看。
function renderProjectDiffRepoOptions(space) {
  const repositories = Array.isArray(space.repositories) ? space.repositories : [];
  const options = repositories.map((repository, index) => {
    const option = document.createElement('option');
    option.value = String(index);
    option.textContent = getRepositoryName(repository.path);
    option.title = repository.path;
    return option;
  });
  projectDiffRepoSelect.replaceChildren(...options);
  projectDiffRepoSelect.disabled = options.length === 0;
  if (options.length > 0) projectDiffRepoSelect.value = String(projectDiffRepositoryIndex);
}

// 更新顶部当前分支与目标分支标签，分离 HEAD 时回退展示短提交或 HEAD。
function updateProjectDiffContextLabels(overview) {
  if (!overview) {
    projectDiffCurrentLabel.textContent = '当前分支：—';
    projectDiffCurrentLabel.title = projectDiffCurrentLabel.textContent;
    projectDiffTargetLabel.textContent = '目标分支：—';
    projectDiffTargetLabel.title = projectDiffTargetLabel.textContent;
    return;
  }
  const current = overview.currentBranch
    || (overview.headSha ? `分离 HEAD ${overview.headSha}` : 'HEAD');
  projectDiffCurrentLabel.textContent = `当前分支：${current}`;
  projectDiffCurrentLabel.title = projectDiffCurrentLabel.textContent;
  projectDiffTargetLabel.textContent = `目标分支：${overview.targetBranch || '未选择'}`;
  projectDiffTargetLabel.title = projectDiffTargetLabel.textContent;
}

// 填充目标分支选项：仅包含本地分支并排除当前分支；未选择默认分支时保留占位项。
function renderProjectDiffBranchOptions(overview) {
  const branches = Array.isArray(overview?.branches) ? overview.branches : [];
  const currentBranch = overview?.currentBranch || null;
  const candidates = branches.filter((branch) => branch !== currentBranch);
  const placeholder = document.createElement('option');
  placeholder.value = '';
  placeholder.textContent = candidates.length === 0 ? '没有其他本地分支' : '选择目标分支';
  const options = candidates.map((branch) => {
    const option = document.createElement('option');
    option.value = branch;
    option.textContent = branch;
    return option;
  });
  projectDiffBranchSelect.replaceChildren(placeholder, ...options);
  projectDiffBranchSelect.value = overview?.targetBranch || '';
  projectDiffBranchSelect.disabled = candidates.length === 0;
}

function getProjectDiffSideMeta(side) {
  if (!side) return '';
  if (!side.exists) return '文件不存在';
  if (side.tooLarge) return side.bytes ? `文件过大（${formatFileSize(side.bytes)}）` : '文件过大';
  if (side.binary) return '二进制或非文本文件';
  return '';
}

// 渲染左侧差异文件列表：展示状态徽标与路径，点击文件加载左右两侧内容。
function renderProjectDiffFiles() {
  const overview = projectDiffOverview;
  const files = Array.isArray(overview?.files) ? overview.files : [];
  if (projectDiffLoading) projectDiffSummary.textContent = '正在读取分支差异…';
  else if (!overview) projectDiffSummary.textContent = '请选择仓库与目标分支。';
  else if (!overview.targetBranch) projectDiffSummary.textContent = '请选择目标分支以查看差异。';
  else projectDiffSummary.textContent = `${files.length} 个文件变更`;

  projectDiffFiles.replaceChildren();
  const appendMessage = (message) => {
    const paragraph = document.createElement('p');
    paragraph.className = 'project-diff-list-message';
    paragraph.textContent = message;
    projectDiffFiles.append(paragraph);
  };
  if (projectDiffLoading) {
    appendMessage('正在读取分支差异…');
    return;
  }
  if (!overview) {
    appendMessage('暂无可展示的变更文件。');
    return;
  }
  if (!overview.targetBranch) {
    appendMessage('请从上方选择目标分支。');
    return;
  }
  if (files.length === 0) {
    appendMessage('当前分支与目标分支没有文件差异。');
    return;
  }

  const fragment = document.createDocumentFragment();
  files.forEach((entry) => {
    const status = typeof entry.status === 'string' ? entry.status : '';
    const statusLabel = getProjectDiffStatusLabel(status);
    const renamed = entry.targetPath && entry.targetPath !== entry.path;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'project-diff-file';
    button.classList.toggle('active', entry.path === projectDiffSelectedPath);
    button.title = renamed ? `${entry.targetPath} → ${entry.path}` : entry.path;
    button.setAttribute('aria-label', `${statusLabel}：${entry.path}`);
    if (entry.path === projectDiffSelectedPath) button.setAttribute('aria-current', 'true');

    const badge = document.createElement('span');
    badge.className = `project-diff-file-status ${PROJECT_DIFF_STATUS_CLASSES[status] || ''}`.trim();
    badge.textContent = status || '?';
    badge.title = statusLabel;

    const pathLabel = document.createElement('span');
    pathLabel.className = 'project-diff-file-path';
    pathLabel.textContent = entry.path;
    button.append(badge, pathLabel);
    button.addEventListener('click', () => {
      void loadProjectDiffFile(entry.path);
    });
    fragment.append(button);
  });
  projectDiffFiles.append(fragment);
}

// 按需创建 Monaco 左右差异编辑器；左侧 original 为当前分支，右侧 modified 为目标分支。
async function ensureProjectDiffEditor() {
  if (monacoDiffEditor) return monacoDiffEditor;
  const monaco = await loadMonaco();
  monacoDiffEditor = monaco.editor.createDiffEditor(projectDiffEditorHost, {
    theme: 'vs',
    readOnly: true,
    domReadOnly: true,
    automaticLayout: true,
    renderSideBySide: true,
    useInlineViewWhenSpaceIsLimited: false,
    renderSideBySideInlineBreakpoint: 0,
    originalEditable: false,
    enableSplitViewResizing: true,
    renderOverviewRuler: false,
    minimap: { enabled: false },
    scrollBeyondLastLine: false,
    fontSize: 13,
    lineHeight: 21,
    padding: { top: 12, bottom: 12 },
  });
  return monacoDiffEditor;
}

// 将文件两侧内容写入 Diff 编辑器并更新侧边标签；二进制或超大文件展示占位说明。
async function renderProjectDiffContent(result, token) {
  const current = result.current || { exists: false };
  const target = result.target || { exists: false };
  const currentMeta = getProjectDiffSideMeta(current);
  const targetMeta = getProjectDiffSideMeta(target);
  setProjectDiffSideLabel(
    projectDiffSideCurrent,
    `当前分支 · ${result.currentBranch || 'HEAD'} · ${result.path}${currentMeta ? ` · ${currentMeta}` : ''}`,
  );
  setProjectDiffSideLabel(
    projectDiffSideTarget,
    `目标分支 · ${result.targetBranch} · ${result.targetPath || result.path}${targetMeta ? ` · ${targetMeta}` : ''}`,
  );

  const unsupported = [];
  if (current.exists && current.tooLarge) {
    unsupported.push(`当前分支文件过大${current.bytes ? `（${formatFileSize(current.bytes)}）` : ''}`);
  } else if (current.exists && current.binary) {
    unsupported.push('当前分支文件为二进制或非文本文件');
  }
  if (target.exists && target.tooLarge) {
    unsupported.push(`目标分支文件过大${target.bytes ? `（${formatFileSize(target.bytes)}）` : ''}`);
  } else if (target.exists && target.binary) {
    unsupported.push('目标分支文件为二进制或非文本文件');
  }
  if (unsupported.length > 0) {
    const message = `${unsupported.join('；')}，暂不支持在差异编辑器中对比。`;
    setProjectDiffEmptyState(message);
    showProjectDiffStatus(message, true);
    return;
  }

  let editor;
  try {
    editor = await ensureProjectDiffEditor();
  } catch {
    if (token === projectDiffFileRequestToken) {
      setProjectDiffEmptyState('无法加载差异编辑器。');
      showProjectDiffStatus('无法加载差异编辑器。', true);
    }
    return;
  }
  if (token !== projectDiffFileRequestToken) return;

  const monaco = window.monaco;
  const language = getReaderLanguage(result.path);
  disposeProjectDiffModels();
  projectDiffOriginalModel = monaco.editor.createModel(
    current.exists ? (current.content || '') : '',
    language,
  );
  projectDiffModifiedModel = monaco.editor.createModel(
    target.exists ? (target.content || '') : '',
    language,
  );
  editor.setModel({
    original: projectDiffOriginalModel,
    modified: projectDiffModifiedModel,
  });
  showProjectDiffStatus('', false);
  projectDiffEmpty.hidden = true;
  projectDiffEditorHost.hidden = false;
  editor.layout();
}

// 读取单个差异文件的两侧内容并渲染左右对比，过期请求不会覆盖最新选择。
async function loadProjectDiffFile(filePath) {
  const space = activeSpace;
  const overview = projectDiffOverview;
  if (!space || !overview || !overview.targetBranch || !filePath) return;

  const token = ++projectDiffFileRequestToken;
  projectDiffSelectedPath = filePath;
  const entry = overview.files.find((item) => item.path === filePath);
  const renamed = entry && entry.targetPath && entry.targetPath !== entry.path;
  projectDiffFileTitle.textContent = filePath;
  projectDiffFileTitle.title = filePath;
  projectDiffFileMeta.textContent = entry
    ? `${getProjectDiffStatusLabel(entry.status)}${renamed ? ` · 源自 ${entry.targetPath}` : ''}`
    : '';
  setProjectDiffSideLabel(
    projectDiffSideCurrent,
    `当前分支 · ${overview.currentBranch || 'HEAD'} · ${filePath}`,
  );
  setProjectDiffSideLabel(
    projectDiffSideTarget,
    `目标分支 · ${overview.targetBranch} · ${entry?.targetPath || filePath}`,
  );
  renderProjectDiffFiles();
  disposeProjectDiffModels();
  setProjectDiffEmptyState('正在读取文件差异…');
  showProjectDiffStatus('正在读取文件差异…', false);

  let result;
  try {
    result = await window.whyWeave.readProjectDiffFile({
      spaceDirectoryName: space.directoryName,
      repositoryIndex: projectDiffRepositoryIndex,
      targetBranch: overview.targetBranch,
      filePath,
    });
  } catch {
    result = null;
  }
  if (token !== projectDiffFileRequestToken || activeSpace !== space) return;
  if (!result?.ok) {
    const message = result?.message || '读取文件差异失败。';
    setProjectDiffEmptyState(message);
    showProjectDiffStatus(message, true);
    return;
  }
  await renderProjectDiffContent(result, token);
}

// 加载当前仓库的分支差异概览并默认选中第一个文件；支持指定目标分支与刷新后保留文件选择。
async function loadProjectDiffOverview({ targetBranch = null, preserveSelection = false } = {}) {
  const space = activeSpace;
  if (!space) return;
  const repositories = Array.isArray(space.repositories) ? space.repositories : [];
  if (repositories.length === 0) {
    projectDiffRequestToken += 1;
    projectDiffFileRequestToken += 1;
    projectDiffLoading = false;
    projectDiffOverview = null;
    projectDiffSelectedPath = null;
    disposeProjectDiffModels();
    projectDiffRepoSelect.replaceChildren();
    projectDiffRepoSelect.disabled = true;
    projectDiffBranchSelect.replaceChildren();
    projectDiffBranchSelect.disabled = true;
    projectDiffRefresh.disabled = true;
    updateProjectDiffContextLabels(null);
    projectDiffSummary.textContent = '这个项目空间还没有登记代码仓库。';
    projectDiffFiles.replaceChildren();
    projectDiffFileTitle.textContent = '选择文件查看 Diff';
    projectDiffFileTitle.title = '';
    projectDiffFileMeta.textContent = '';
    setProjectDiffSideLabel(projectDiffSideCurrent, '当前分支');
    setProjectDiffSideLabel(projectDiffSideTarget, '目标分支');
    showProjectDiffStatus('', false);
    setProjectDiffEmptyState('添加代码仓库后可以查看项目分支差异。');
    return;
  }

  const repositoryIndex = Math.min(Math.max(0, projectDiffRepositoryIndex), repositories.length - 1);
  projectDiffRepositoryIndex = repositoryIndex;
  projectDiffRepoSelect.value = String(repositoryIndex);
  const token = ++projectDiffRequestToken;
  projectDiffFileRequestToken += 1;
  projectDiffLoading = true;
  const requestedTarget = typeof targetBranch === 'string' && targetBranch ? targetBranch : null;
  const previousSelection = preserveSelection ? projectDiffSelectedPath : null;
  projectDiffSelectedPath = null;
  projectDiffTargetBranch = requestedTarget;
  projectDiffOverview = null;
  projectDiffRefresh.disabled = true;
  projectDiffBranchSelect.disabled = true;
  showProjectDiffStatus('', false);
  disposeProjectDiffModels();
  setProjectDiffEmptyState('正在读取分支差异…');
  projectDiffFileTitle.textContent = '选择文件查看 Diff';
  projectDiffFileTitle.title = '';
  projectDiffFileMeta.textContent = '';
  setProjectDiffSideLabel(projectDiffSideCurrent, '当前分支');
  setProjectDiffSideLabel(projectDiffSideTarget, '目标分支');
  renderProjectDiffFiles();

  let result;
  try {
    result = await window.whyWeave.getProjectDiff({
      spaceDirectoryName: space.directoryName,
      repositoryIndex,
      targetBranch: requestedTarget,
    });
  } catch {
    result = null;
  }
  if (token !== projectDiffRequestToken || activeSpace !== space) return;
  projectDiffLoading = false;

  if (!result?.ok) {
    if (requestedTarget && result?.code === 'TARGET_BRANCH_NOT_FOUND') {
      projectDiffTargetByRepo.delete(repositoryIndex);
      void loadProjectDiffOverview({ targetBranch: null, preserveSelection: false });
      return;
    }
    const message = result?.message || '读取分支差异失败。';
    projectDiffOverview = null;
    updateProjectDiffContextLabels(null);
    projectDiffSummary.textContent = '读取分支差异失败';
    projectDiffFiles.replaceChildren();
    const listMessage = document.createElement('p');
    listMessage.className = 'project-diff-list-message';
    listMessage.textContent = message;
    projectDiffFiles.append(listMessage);
    showProjectDiffStatus(message, true);
    setProjectDiffEmptyState(message);
    projectDiffRefresh.disabled = false;
    return;
  }

  projectDiffOverview = result;
  projectDiffTargetBranch = result.targetBranch || null;
  if (projectDiffTargetBranch) projectDiffTargetByRepo.set(repositoryIndex, projectDiffTargetBranch);
  else projectDiffTargetByRepo.delete(repositoryIndex);
  renderProjectDiffBranchOptions(result);
  updateProjectDiffContextLabels(result);
  renderProjectDiffFiles();
  projectDiffRefresh.disabled = false;

  if (!result.targetBranch) {
    showProjectDiffStatus('', false);
    setProjectDiffEmptyState('请选择目标分支以查看文件差异。');
    return;
  }
  const files = Array.isArray(result.files) ? result.files : [];
  if (files.length === 0) {
    showProjectDiffStatus('', false);
    setProjectDiffEmptyState('当前分支与目标分支没有文件差异。');
    return;
  }
  const nextPath = previousSelection && files.some((file) => file.path === previousSelection)
    ? previousSelection
    : files[0].path;
  void loadProjectDiffFile(nextPath);
}

function getReaderTabKey(repositoryIndex, relativePath) {
  return `${repositoryIndex}:${relativePath}`;
}

// 重建标签栏：每个标签带文件名与关闭按钮，激活态与当前编辑器模型对应。
function renderReaderTabs() {
  const tabs = openReaderTabs.map((tab) => {
    const tabElement = document.createElement('div');
    tabElement.className = 'reader-tab';
    tabElement.classList.toggle('active', tab.key === activeReaderTabKey);

    const label = document.createElement('button');
    label.type = 'button';
    label.className = 'reader-tab-label';
    label.textContent = tab.entry.name;
    label.title = tab.entry.path;
    label.setAttribute('role', 'tab');
    label.setAttribute('aria-selected', String(tab.key === activeReaderTabKey));
    label.addEventListener('click', () => activateReaderTab(tab.key));

    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'reader-tab-close';
    close.textContent = '×';
    close.setAttribute('aria-label', `关闭 ${tab.entry.name}`);
    close.addEventListener('click', (event) => {
      event.stopPropagation();
      closeReaderTab(tab.key);
    });

    tabElement.append(label, close);
    tabElement.addEventListener('contextmenu', (event) => openReaderTabMenu(event, tab.key));
    return tabElement;
  });
  readerTabs.replaceChildren(...tabs);
  readerTabs.querySelector('.reader-tab.active')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}

function updateReaderActiveRow() {
  document.querySelectorAll('.reader-tree-row.active').forEach((item) => item.classList.remove('active'));
  if (!activeReaderTabKey) return;
  const row = [...document.querySelectorAll('.reader-tree-file')]
    .find((item) => item.dataset.readerKey === activeReaderTabKey);
  if (row) row.classList.add('active');
}

function showReaderEmptyState() {
  activeReaderTabKey = null;
  if (monacoEditor) monacoEditor.setModel(null);
  readerEmpty.textContent = '从左侧选择一个文件开始阅读。';
  readerEmpty.hidden = false;
  readerStatusPath.textContent = '';
  readerStatusMeta.textContent = '';
  renderReaderTabs();
  updateReaderActiveRow();
  updateReaderRevealButton();
}

function activateReaderTab(key) {
  const tab = openReaderTabs.find((item) => item.key === key);
  if (!tab) return;
  activeReaderTabKey = key;
  if (monacoEditor) {
    monacoEditor.setModel(tab.model);
    monacoEditor.setScrollPosition({ scrollTop: 0, scrollLeft: 0 });
  }
  readerEmpty.hidden = true;
  readerStatusPath.textContent = `${tab.repositoryName} / ${tab.entry.path}`;
  readerStatusMeta.textContent = `${formatFileSize(tab.size)} · 只读`;
  renderReaderTabs();
  updateReaderActiveRow();
  updateReaderRevealButton();
  hideReaderTabMenu();
}

// 关闭单个标签；若关闭的是当前标签，优先激活右侧标签，否则激活左侧，全部关闭时回到空状态。
function closeReaderTab(key) {
  const index = openReaderTabs.findIndex((tab) => tab.key === key);
  if (index === -1) return;
  const [tab] = openReaderTabs.splice(index, 1);
  tab.model.dispose();
  if (key === activeReaderTabKey) {
    const next = openReaderTabs[index] || openReaderTabs[index - 1] || null;
    if (next) activateReaderTab(next.key);
    else showReaderEmptyState();
  } else {
    renderReaderTabs();
  }
  hideReaderTabMenu();
}

function closeOtherReaderTabs(key) {
  const keep = openReaderTabs.find((tab) => tab.key === key);
  if (!keep) return;
  openReaderTabs.filter((tab) => tab !== keep).forEach((tab) => tab.model.dispose());
  openReaderTabs = [keep];
  activateReaderTab(keep.key);
}

function closeAllReaderTabs() {
  openReaderTabs.forEach((tab) => tab.model.dispose());
  openReaderTabs = [];
  showReaderEmptyState();
  hideReaderTabMenu();
}

function openReaderTabMenu(event, key) {
  event.preventDefault();
  readerTabMenuKey = key;
  readerTabMenu.querySelector('[data-tab-action="close-others"]').disabled = openReaderTabs.length <= 1;
  readerTabMenu.hidden = false;
  const rect = readerTabMenu.getBoundingClientRect();
  const left = Math.min(event.clientX, window.innerWidth - rect.width - 8);
  const top = Math.min(event.clientY, window.innerHeight - rect.height - 8);
  readerTabMenu.style.left = `${Math.max(8, left)}px`;
  readerTabMenu.style.top = `${Math.max(8, top)}px`;
}

function hideReaderTabMenu() {
  readerTabMenu.hidden = true;
  readerTabMenuKey = null;
}

function updateReaderRevealButton() {
  readerRevealButton.disabled = !activeReaderTabKey;
}

function findReaderDirectoryRow(repositoryIndex, relativePath) {
  return [...readerTree.querySelectorAll('.reader-tree-row[data-chain-start]')]
    .find((row) => {
      if (row.dataset.repositoryIndex !== String(repositoryIndex)) return false;
      const start = row.dataset.chainStart;
      const end = row.dataset.chainEnd;
      if (relativePath === start || relativePath === end) return true;
      return relativePath.startsWith(`${start}/`) && end.startsWith(`${relativePath}/`);
    });
}

function expandReaderDirectory(row, repositoryIndex) {
  if (row.classList.contains('expanded')) return Promise.resolve(true);
  return toggleReaderDirectory(row, row.nextElementSibling, repositoryIndex, row.dataset.treePath || '')
    .then(() => row.classList.contains('expanded'));
}

// 展开当前文件的所有上级目录，把文件行滚动到可视区域并短暂高亮。
async function revealActiveReaderFile() {
  const space = activeSpace;
  const tab = openReaderTabs.find((item) => item.key === activeReaderTabKey);
  if (!space || !tab) return;
  const rootRow = readerTree.querySelector(
    `.reader-repo-row[data-repository-index="${tab.repositoryIndex}"]`,
  );
  if (!rootRow) return;
  showReaderTreeStatus('');

  let expanded = await expandReaderDirectory(rootRow, tab.repositoryIndex);
  const segments = tab.entry.path.split('/').slice(0, -1);
  let prefix = '';
  for (const segment of segments) {
    if (!expanded) break;
    prefix = prefix ? `${prefix}/${segment}` : segment;
    const row = findReaderDirectoryRow(tab.repositoryIndex, prefix);
    if (!row) {
      expanded = false;
      break;
    }
    expanded = await expandReaderDirectory(row, tab.repositoryIndex);
  }
  if (activeSpace !== space || !openReaderTabs.includes(tab)) return;

  const fileRow = expanded && [...readerTree.querySelectorAll('.reader-tree-file')]
    .find((item) => item.dataset.readerKey === tab.key);
  if (!fileRow) {
    showReaderTreeStatus('无法在文件树中定位当前文件。');
    return;
  }
  fileRow.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  fileRow.classList.remove('is-revealed');
  void fileRow.offsetWidth;
  fileRow.classList.add('is-revealed');
  setTimeout(() => fileRow.classList.remove('is-revealed'), 1400);
}

function resetReader() {
  readerRequestToken += 1;
  hideReaderTabMenu();
  openReaderTabs.forEach((tab) => tab.model.dispose());
  openReaderTabs = [];
  activeReaderTabKey = null;
  if (monacoEditor) monacoEditor.setModel(null);
  readerEmpty.textContent = '从左侧选择一个文件开始阅读。';
  readerEmpty.hidden = false;
  readerStatusPath.textContent = '';
  readerStatusMeta.textContent = '';
  renderReaderTabs();
  updateReaderRevealButton();
  readerTree.replaceChildren();
  showReaderTreeStatus('');
}

// 读取文件并作为新标签打开；已打开的同一文件直接激活，不重复读取。
async function openReaderFile(repositoryIndex, entry) {
  const space = activeSpace;
  if (!space) return;
  const key = getReaderTabKey(repositoryIndex, entry.path);
  if (openReaderTabs.some((tab) => tab.key === key)) {
    activateReaderTab(key);
    return;
  }

  const token = ++readerRequestToken;
  showReaderTreeStatus('');

  let result;
  try {
    result = await window.whyWeave.readFile({
      spaceDirectoryName: space.directoryName,
      repositoryIndex,
      relativePath: entry.path,
    });
  } catch {
    if (token === readerRequestToken) showReaderTreeStatus('读取文件时发生错误，请重试。');
    return;
  }
  if (token !== readerRequestToken || activeSpace !== space) return;
  if (!result?.ok) {
    showReaderTreeStatus(result?.message || '无法打开文件。');
    return;
  }

  try {
    await ensureReaderEditor();
    const model = window.monaco.editor.createModel(result.content, getReaderLanguage(entry.path));
    openReaderTabs.push({
      key,
      entry,
      model,
      size: result.size,
      repositoryIndex,
      repositoryName: getRepositoryName(space.repositories[repositoryIndex].path),
    });
    activateReaderTab(key);
  } catch {
    showReaderTreeStatus('代码阅读器加载失败，请重试。');
  }
}

const READER_GIT_STATUS_LABELS = {
  added: '新增',
  conflict: '冲突',
  deleted: '已删除',
  modified: '修改',
  renamed: '重命名',
  untracked: '未跟踪',
};

// 组装文件树行标题，保留 Git 状态说明供目录链合并后更新路径。
function formatReaderRowTitle(relativePath, gitStatusNote) {
  return gitStatusNote ? `${relativePath} · ${gitStatusNote}` : relativePath;
}

// 把后端返回的 Git 状态应用到文件或目录行，设置状态类名和带状态说明的悬停标题。
function applyReaderGitStatus(row, relativePath, gitStatus, isDirectory = false) {
  const label = READER_GIT_STATUS_LABELS[gitStatus];
  if (!label) {
    row.title = relativePath;
    return;
  }
  row.classList.add(`git-status-${gitStatus}`);
  const note = isDirectory ? `目录包含 Git 变更：${label}` : `Git 状态：${label}`;
  row.dataset.gitStatusNote = note;
  row.title = formatReaderRowTitle(relativePath, note);
}

function createReaderDirectoryEntry(repositoryIndex, entry) {
  const branch = document.createElement('div');
  branch.className = 'reader-tree-branch';

  const packageInfo = getJavaPackageInfo(entry.path);

  const row = document.createElement('button');
  row.type = 'button';
  row.className = 'reader-tree-row';
  applyReaderGitStatus(row, entry.path, entry.gitStatus, true);
  row.dataset.repositoryIndex = String(repositoryIndex);
  row.dataset.treePath = entry.path;
  row.dataset.chainStart = entry.path;
  row.dataset.chainEnd = entry.path;

  const chevron = document.createElement('span');
  chevron.className = 'reader-tree-chevron';
  chevron.setAttribute('aria-hidden', 'true');
  chevron.textContent = '›';

  const name = document.createElement('span');
  name.className = 'reader-tree-name';
  name.textContent = packageInfo?.packageSegments.length
    ? packageInfo.packageSegments.join('.')
    : entry.name;
  row.append(chevron, name);

  const children = document.createElement('div');
  children.className = 'reader-tree-children';
  children.hidden = true;

  row.addEventListener('click', () => {
    void toggleReaderDirectory(row, children, repositoryIndex, row.dataset.treePath);
  });
  branch.append(row, children);
  if (packageInfo?.packageSegments.length) {
    void compactJavaPackageEntry(row, repositoryIndex, entry, packageInfo);
  } else if (!packageInfo) {
    void compactReaderDirectoryEntry(row, repositoryIndex, entry);
  }
  return branch;
}

// Java 系源码根内的包目录按 . 合并，展示完整包路径，不再逐级缩进。
async function compactJavaPackageEntry(row, repositoryIndex, entry, packageInfo) {
  const space = activeSpace;
  if (!space) return;
  let targetPath = entry.path;
  let packageSegments = [...packageInfo.packageSegments];

  for (let depth = 0; depth < 16; depth += 1) {
    let result;
    try {
      result = await window.whyWeave.listDirectory({
        spaceDirectoryName: space.directoryName,
        repositoryIndex,
        relativePath: targetPath,
      });
    } catch {
      break;
    }
    if (activeSpace !== space || !row.isConnected) return;
    if (!result?.ok || result.entries.length !== 1 || result.entries[0].type !== 'directory') break;
    const child = result.entries[0];
    if (!isJavaPackageSegment(child.name)) break;
    packageSegments = [...packageSegments, child.name];
    targetPath = child.path;
  }

  if (row.classList.contains('expanded')) return;
  if (targetPath === entry.path) return;
  row.querySelector('.reader-tree-name').textContent = packageSegments.join('.');
  row.title = formatReaderRowTitle(targetPath, row.dataset.gitStatusNote);
  row.dataset.treePath = targetPath;
  row.dataset.chainEnd = targetPath;
}

// 目录链上每级只有一个子目录时合并展示为 a/b/c，点击时直接加载最深层目录。
async function compactReaderDirectoryEntry(row, repositoryIndex, entry) {
  const space = activeSpace;
  if (!space) return;
  let displayName = entry.name;
  let targetPath = entry.path;

  for (let depth = 0; depth < 16; depth += 1) {
    let result;
    try {
      result = await window.whyWeave.listDirectory({
        spaceDirectoryName: space.directoryName,
        repositoryIndex,
        relativePath: targetPath,
      });
    } catch {
      break;
    }
    if (activeSpace !== space || !row.isConnected) return;
    if (!result?.ok || result.entries.length !== 1 || result.entries[0].type !== 'directory') break;
    const child = result.entries[0];
    if (getJavaPackageInfo(child.path)?.packageSegments.length) break;
    displayName = `${displayName}/${child.name}`;
    targetPath = child.path;
  }

  if (displayName === entry.name || row.classList.contains('expanded')) return;
  const name = row.querySelector('.reader-tree-name');
  if (!name) return;
  name.textContent = displayName;
  row.title = formatReaderRowTitle(targetPath, row.dataset.gitStatusNote);
  row.dataset.treePath = targetPath;
  row.dataset.chainEnd = targetPath;
}

function createReaderFileEntry(repositoryIndex, entry) {
  const row = document.createElement('button');
  row.type = 'button';
  row.className = 'reader-tree-row reader-tree-file';
  applyReaderGitStatus(row, entry.path, entry.gitStatus, false);
  row.dataset.readerKey = getReaderTabKey(repositoryIndex, entry.path);

  const spacer = document.createElement('span');
  spacer.className = 'reader-tree-chevron';
  spacer.setAttribute('aria-hidden', 'true');

  const name = document.createElement('span');
  name.className = 'reader-tree-name';
  name.textContent = entry.name;
  row.append(spacer, name);

  row.addEventListener('click', () => {
    void openReaderFile(repositoryIndex, entry);
  });
  return row;
}

// 展开目录时按需请求子项；读取失败允许下次重新加载。
async function toggleReaderDirectory(row, children, repositoryIndex, relativePath) {
  if (row.classList.contains('expanded')) {
    row.classList.remove('expanded');
    children.hidden = true;
    return;
  }

  row.classList.add('expanded');
  children.hidden = false;
  if (children.dataset.loaded === 'true') return;

  const space = activeSpace;
  const loading = document.createElement('p');
  loading.className = 'reader-tree-loading';
  loading.textContent = '正在读取…';
  children.replaceChildren(loading);

  let result;
  try {
    result = await window.whyWeave.listDirectory({
      spaceDirectoryName: space?.directoryName,
      repositoryIndex,
      relativePath,
    });
  } catch {
    result = { ok: false, message: '读取目录时发生错误，请重试。' };
  }
  if (activeSpace !== space) return;
  if (!result?.ok) {
    children.replaceChildren();
    row.classList.remove('expanded');
    children.hidden = true;
    showReaderTreeStatus(result?.message || '无法读取目录。');
    return;
  }

  children.dataset.loaded = 'true';
  showReaderTreeStatus('');
  if (result.entries.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'reader-tree-loading';
    empty.textContent = '空目录';
    children.replaceChildren(empty);
    return;
  }
  children.replaceChildren(...result.entries.map((entry) => (
    entry.type === 'directory'
      ? createReaderDirectoryEntry(repositoryIndex, entry)
      : createReaderFileEntry(repositoryIndex, entry)
  )));
}

// 渲染仓库根节点；第一个仓库默认展开，便于直接开始阅读。
function renderReaderRepositories(space) {
  readerTree.replaceChildren();
  if (space.repositories.length === 0) {
    showReaderTreeStatus('这个项目空间还没有登记代码仓库。');
    return;
  }

  space.repositories.forEach((repository, repositoryIndex) => {
    const branch = document.createElement('section');
    branch.className = 'reader-repo';

    const row = document.createElement('button');
    row.type = 'button';
    row.className = 'reader-tree-row reader-repo-row';
    row.title = repository.path;
    row.dataset.repositoryIndex = String(repositoryIndex);
    row.dataset.treePath = '';

    const chevron = document.createElement('span');
    chevron.className = 'reader-tree-chevron';
    chevron.setAttribute('aria-hidden', 'true');
    chevron.textContent = '›';

    const name = document.createElement('span');
    name.className = 'reader-tree-name';
    name.textContent = getRepositoryName(repository.path);

    row.append(chevron, name);

    const children = document.createElement('div');
    children.className = 'reader-tree-children';
    children.hidden = true;

    row.addEventListener('click', () => {
      void toggleReaderDirectory(row, children, repositoryIndex, '');
    });
    branch.append(row, children);
    readerTree.append(branch);

    if (repositoryIndex === 0) {
      void toggleReaderDirectory(row, children, repositoryIndex, '');
    }
  });
}

// 展示空间工作台；默认进入只读代码阅读器并加载仓库文件树。
function renderSpaceView(space) {
  window.location.hash = '';
  readerExplorerName.textContent = space.name;
  readerExplorerName.title = space.name;
  workspaceChangeSpaceName.textContent = space.name;
  projectDiffSpaceName.textContent = space.name;
  activeSpace = space;
  resetReader();
  resetChangeView();
  resetProjectDiffView();
  renderProjectDiffRepoOptions(space);
  renderReaderRepositories(space);
  welcomeView.hidden = true;
  spaceView.hidden = false;
  setWorkspaceView('reader');
  void loadChangeRecords();
  window.scrollTo(0, 0);
}

function showWelcomeView() {
  spaceView.hidden = true;
  welcomeView.hidden = false;
  window.location.hash = '';
  window.scrollTo(0, 0);
  refreshSpaces();
}

// 关闭“全部项目空间”弹窗，与新建空间弹层共用 hash 路由。
function closeAllSpacesView() {
  window.location.hash = '';
}

function joinToolNames(names) {
  if (names.length <= 1) return names[0] || '';
  if (names.length === 2) return `${names[0]} 和 ${names[1]}`;
  return `${names.slice(0, -1).join('、')} 和 ${names.at(-1)}`;
}

function getToolKindLabel(tool) {
  const labels = [];
  if (tool.kinds.includes('ide')) labels.push('IDE');
  if (tool.kinds.includes('cli')) labels.push('命令行');
  return labels.join(' · ');
}

// 构建单个检测到的工具行：选择框、名称、检测方式、全局配置路径与配置状态。
function createHookToolRow(tool) {
  const row = document.createElement('label');
  row.className = 'hook-tool-row';

  const checkbox = document.createElement('input');
  checkbox.type = 'checkbox';
  checkbox.value = tool.id;
  checkbox.checked = selectedHookToolIds.has(tool.id);
  checkbox.addEventListener('change', () => {
    if (checkbox.checked) selectedHookToolIds.add(tool.id);
    else selectedHookToolIds.delete(tool.id);
    updateHookInstallButton();
  });

  const icon = document.createElement('span');
  icon.className = 'hook-tool-icon';
  icon.setAttribute('aria-hidden', 'true');
  icon.textContent = Array.from(tool.name)[0] || '?';

  const copy = document.createElement('span');
  copy.className = 'hook-tool-copy';
  const name = document.createElement('strong');
  name.textContent = tool.name;
  const meta = document.createElement('span');
  meta.textContent = `${getToolKindLabel(tool)} · 全局配置 ${tool.configDisplayPath}`;
  copy.append(name, meta);

  const state = document.createElement('span');
  state.className = `hook-tool-state${tool.configured ? ' configured' : ''}`;
  state.textContent = tool.configured ? '已配置' : '未配置';

  row.append(checkbox, icon, copy, state);
  return row;
}

function updateHookInstallButton() {
  const selectedTools = detectedHookTools.filter((tool) => selectedHookToolIds.has(tool.id));
  const selectedCount = selectedTools.length;
  const configuredCount = selectedTools.filter((tool) => tool.configured).length;
  hookSetupInstall.disabled = isInstallingHooks || selectedCount === 0;
  hookSetupInstall.hidden = selectedCount > 0 && configuredCount === selectedCount;
  if (isInstallingHooks) hookSetupInstall.textContent = hookInstallMode === 'reinstall' ? '正在重新安装…' : '正在安装…';
  else if (selectedCount > 0) hookSetupInstall.textContent = `安装所选 Hook（${selectedCount}）`;
  else hookSetupInstall.textContent = '安装所选 Hook';

  hookSetupReinstall.hidden = configuredCount === 0;
  hookSetupReinstall.disabled = isInstallingHooks || configuredCount === 0;
  hookSetupReinstall.textContent = isInstallingHooks && hookInstallMode === 'reinstall'
    ? '正在重新安装…'
    : `重新安装配置（${configuredCount}）`;
}

function renderHookToolList() {
  hookToolList.replaceChildren(...detectedHookTools.map((tool) => createHookToolRow(tool)));
  hookSetupEmpty.hidden = detectedHookTools.length > 0;
  if (detectedHookTools.length === 0) selectedHookToolIds.clear();
  updateHookInstallButton();
}

// 默认勾选尚未配置的工具；若都已配置则全部勾选，方便重新安装。
function resetHookToolSelection() {
  const pendingTools = detectedHookTools.filter((tool) => !tool.configured);
  const defaults = pendingTools.length > 0 ? pendingTools : detectedHookTools;
  selectedHookToolIds = new Set(defaults.map((tool) => tool.id));
}

function showHookSetupStatus(message, isError = false) {
  hookSetupStatus.textContent = message;
  hookSetupStatus.classList.toggle('is-error', isError);
  hookSetupStatus.hidden = !message;
}

// 仅在存在尚未配置的工具时显示右下角提示；本次会话关闭后不再打扰。
function renderHookToast(tools) {
  if (hookToastDismissedForSession) return;
  const pendingTools = tools.filter((tool) => !tool.configured);
  if (pendingTools.length === 0) {
    hookToast.hidden = true;
    return;
  }
  hookToastMessage.textContent = `检测到 ${joinToolNames(pendingTools.map((tool) => tool.name))}。配置 Hook 后即可关联编码会话。`;
  hookToast.hidden = false;
}

async function fetchHookTools() {
  try {
    const result = await window.whyWeave.detectHookTools();
    if (result?.ok && Array.isArray(result.tools)) {
      detectedHookTools = result.tools;
      hookShouldPrompt = result.shouldPrompt === true;
    }
  } catch {
    // 检测失败不阻塞应用启动。
  }
  return detectedHookTools;
}

async function openHookSetupView() {
  resetHookToolSelection();
  renderHookToolList();
  showHookSetupStatus('');
  closeHookSetupButton.focus();

  await fetchHookTools();
  resetHookToolSelection();
  renderHookToolList();
}

function closeHookSetupView() {
  window.location.hash = '';
}

function showLlmSettingsStatus(message, isError = false) {
  llmSettingsStatus.textContent = message;
  llmSettingsStatus.classList.toggle('is-error', isError);
  llmSettingsStatus.hidden = !message;
}

// 根据配置来源更新 API Key 输入提示，已保存的密钥始终不回显到界面。
function updateLlmApiKeyHint(config) {
  const source = config?.apiKeySource || 'none';
  if (source === 'environment') {
    llmApiKeyInput.placeholder = '当前使用环境变量中的 API Key';
    llmApiKeyHint.textContent = '当前使用环境变量 WHYWEAVE_INFERENCE_API_KEY，会覆盖这里保存的密钥。';
    return;
  }
  if (source === 'file' && config?.configured) {
    llmApiKeyInput.placeholder = '已保存 API Key（留空保持不变）';
    llmApiKeyHint.textContent = '已在本机保存 API Key 且不会回显；留空保持，填写可替换。';
    return;
  }
  llmApiKeyInput.placeholder = '填写 API Key';
  llmApiKeyHint.textContent = '密钥仅保存在本机，不会回传到界面；留空表示保持已保存的密钥。';
}

// 用生效配置填充设置表单；缺失字段回退到推荐默认值。
function fillLlmSettingsForm(config, defaults) {
  const merged = { ...(defaults || {}), ...(config || {}) };
  llmBaseUrlInput.value = merged.baseUrl || '';
  llmModelInput.value = merged.model || '';
  llmTemperatureInput.value = String(merged.temperature ?? 0.2);
  llmMaxTokensInput.value = String(merged.maxTokens ?? 1500);
  llmTimeoutInput.value = String(merged.timeoutMs ?? 300000);
  llmResponseFormatInput.checked = merged.responseFormat !== false;
  llmDisableThinkingInput.checked = merged.disableThinking === true;
  llmApiKeyInput.value = '';
  llmClearKeyInput.checked = false;
  llmApiKeyInput.disabled = false;
  updateLlmApiKeyHint(config);
}

// 打开 AI 模型配置弹窗，读取当前生效配置并填充表单，同时使旧的连通性测试结果失效。
async function openLlmSettingsView() {
  llmSettingsTestToken += 1;
  showLlmSettingsStatus('');
  updateLlmSettingsBusyState();
  closeLlmSettingsButton.focus();
  try {
    const result = await window.whyWeave.getInferenceConfig();
    if (!result?.ok) {
      showLlmSettingsStatus(result?.message || '读取模型设置失败。', true);
      return;
    }
    llmSettingsConfig = result.config || {};
    llmSettingsDefaults = result.defaults || {};
    fillLlmSettingsForm(llmSettingsConfig, llmSettingsDefaults);
  } catch {
    showLlmSettingsStatus('读取模型设置失败，请重试。', true);
  }
}

function closeLlmSettingsView() {
  llmSettingsTestToken += 1;
  llmApiKeyInput.value = '';
  llmClearKeyInput.checked = false;
  llmApiKeyInput.disabled = false;
  window.location.hash = '';
}

// 根据保存或连通性测试状态统一禁用设置页的保存、测试与重置按钮，避免并发操作。
function updateLlmSettingsBusyState() {
  const busy = llmSettingsSaving || llmSettingsTesting;
  llmSettingsSave.disabled = busy;
  llmSettingsTest.disabled = busy;
  llmSettingsReset.disabled = busy;
}

// 只重置生成参数为推荐默认值，不影响接口地址、模型和已保存密钥。
function resetLlmRecommendedParams() {
  const defaults = llmSettingsDefaults || {};
  llmTemperatureInput.value = String(defaults.temperature ?? 0.2);
  llmMaxTokensInput.value = String(defaults.maxTokens ?? 1500);
  llmTimeoutInput.value = String(defaults.timeoutMs ?? 300000);
  llmResponseFormatInput.checked = defaults.responseFormat !== false;
  llmDisableThinkingInput.checked = defaults.disableThinking === true;
  showLlmSettingsStatus('已填入推荐参数，点击“保存设置”后生效。');
}

// 校验表单并组装保存载荷；数值范围和 URL 协议与主进程校验保持一致。
function collectLlmSettingsPayload() {
  const baseUrl = llmBaseUrlInput.value.trim().replace(/\/+$/, '');
  if (!baseUrl) return { ok: false, message: '请填写 API 地址。' };
  try {
    const parsed = new URL(baseUrl);
    if (!['http:', 'https:'].includes(parsed.protocol)) {
      return { ok: false, message: 'API 地址必须以 http:// 或 https:// 开头。' };
    }
  } catch {
    return { ok: false, message: 'API 地址格式不正确。' };
  }
  const model = llmModelInput.value.trim();
  if (!model) return { ok: false, message: '请填写模型 ID。' };
  const apiKey = llmApiKeyInput.value.trim();
  const clearApiKey = llmClearKeyInput.checked;
  if (!clearApiKey && !apiKey && !llmSettingsConfig?.configured) {
    return { ok: false, message: '请填写 API Key。' };
  }
  const temperature = Number(llmTemperatureInput.value);
  if (!Number.isFinite(temperature) || temperature < 0 || temperature > 2) {
    return { ok: false, message: '温度需为 0 到 2 之间的数字。' };
  }
  const maxTokens = Number(llmMaxTokensInput.value);
  if (!Number.isInteger(maxTokens) || maxTokens < 1 || maxTokens > 32768) {
    return { ok: false, message: '最大输出 tokens 需为 1 到 32768 之间的整数。' };
  }
  const timeoutMs = Number(llmTimeoutInput.value);
  if (!Number.isInteger(timeoutMs) || timeoutMs < 1000 || timeoutMs > 600000) {
    return { ok: false, message: '超时时间需为 1000 到 600000 毫秒之间的整数。' };
  }
  return {
    ok: true,
    payload: {
      baseUrl,
      model,
      apiKey: clearApiKey ? '' : apiKey,
      clearApiKey,
      temperature,
      maxTokens,
      timeoutMs,
      responseFormat: llmResponseFormatInput.checked,
      disableThinking: llmDisableThinkingInput.checked,
    },
  };
}

// 保存模型设置到主进程；成功后刷新设置状态并在变更详情可见时重新读取推断状态。
// 保存模型设置到主进程；成功后刷新提示与界面状态，并在变更详情可见时重新读取推断。
async function saveLlmSettings() {
  if (llmSettingsSaving || llmSettingsTesting) return;
  const collected = collectLlmSettingsPayload();
  if (!collected.ok) {
    showLlmSettingsStatus(collected.message, true);
    return;
  }
  llmSettingsSaving = true;
  updateLlmSettingsBusyState();
  showLlmSettingsStatus('正在保存…');
  try {
    const result = await window.whyWeave.saveInferenceConfig(collected.payload);
    if (!result?.ok) {
      showLlmSettingsStatus(result?.message || '保存设置失败。', true);
      return;
    }
    llmSettingsConfig = result.config || {};
    if (result.defaults) llmSettingsDefaults = result.defaults;
    llmApiKeyInput.value = '';
    llmClearKeyInput.checked = false;
    llmApiKeyInput.disabled = false;
    updateLlmApiKeyHint(llmSettingsConfig);
    showLlmSettingsStatus('设置已保存。');
    if (activeChangeRecord && !workspaceChangeDetail.hidden) {
      void loadInferenceForRecord(activeChangeRecord);
    }
  } catch {
    showLlmSettingsStatus('保存设置失败，请重试。', true);
  } finally {
    llmSettingsSaving = false;
    updateLlmSettingsBusyState();
  }
}

// 用当前表单（含未保存改动）测试模型连通性，不保存配置；关闭弹窗后返回的状态会被忽略。
async function testLlmSettings() {
  if (llmSettingsSaving || llmSettingsTesting) return;
  const collected = collectLlmSettingsPayload();
  if (!collected.ok) {
    showLlmSettingsStatus(collected.message, true);
    return;
  }
  const token = llmSettingsTestToken;
  llmSettingsTesting = true;
  updateLlmSettingsBusyState();
  showLlmSettingsStatus('正在测试连通性…');
  try {
    const result = await window.whyWeave.testInferenceConnection(collected.payload);
    if (token !== llmSettingsTestToken) return;
    if (!result?.ok) {
      showLlmSettingsStatus(result?.message || '连通性测试失败。', true);
      return;
    }
    showLlmSettingsStatus(result.message || '连通性测试成功。');
  } catch {
    if (token !== llmSettingsTestToken) return;
    showLlmSettingsStatus('连通性测试失败，请检查网络或配置后重试。', true);
  } finally {
    llmSettingsTesting = false;
    updateLlmSettingsBusyState();
  }
}

// 一次安装或重新安装所有勾选工具的全局 Hook，并把逐项成功/失败结果反馈在弹窗内。
async function applyHookSelection(reinstall = false) {
  if (isInstallingHooks) return;
  const clientIds = [...selectedHookToolIds];
  if (clientIds.length === 0) return;

  isInstallingHooks = true;
  hookInstallMode = reinstall ? 'reinstall' : 'install';
  showHookSetupStatus('');
  updateHookInstallButton();

  try {
    const result = reinstall
      ? await window.whyWeave.reinstallHooks(clientIds)
      : await window.whyWeave.installHooks(clientIds);
    if (Array.isArray(result?.tools)) detectedHookTools = result.tools;

    const results = Array.isArray(result?.results) ? result.results : [];
    const succeeded = results.filter((item) => item.ok);
    const failed = results.filter((item) => !item.ok);
    const messages = [];
    if (succeeded.length > 0) {
      if (reinstall) {
        messages.push(`已重新安装：${succeeded.map((item) => item.name).join('、')}。`);
      } else {
        const added = succeeded.filter((item) => !item.previouslyConfigured);
        const updated = succeeded.filter((item) => item.previouslyConfigured);
        if (added.length > 0) messages.push(`已配置：${added.map((item) => item.name).join('、')}。`);
        if (updated.length > 0) messages.push(`已更新现有配置：${updated.map((item) => item.name).join('、')}。`);
      }
    }
    if (failed.length > 0) {
      messages.push(`未完成：${failed.map((item) => `${item.name}（${item.message}）`).join('；')}`);
    }
    if (messages.length === 0 && result?.message) messages.push(result.message);
    showHookSetupStatus(
      messages.join(' '),
      failed.length > 0 || (!result?.ok && results.length === 0),
    );

    selectedHookToolIds = new Set(clientIds.filter((id) => (
      detectedHookTools.some((tool) => tool.id === id)
    )));
    renderHookToolList();
    hookToastDismissedForSession = true;
    hookToast.hidden = true;
  } catch {
    showHookSetupStatus(
      reinstall ? '重新安装 Hook 时发生错误，请重试。' : '安装 Hook 时发生错误，请重试。',
      true,
    );
  } finally {
    isInstallingHooks = false;
    hookInstallMode = 'install';
    updateHookInstallButton();
  }
}

async function initializeHookOnboarding() {
  const tools = await fetchHookTools();
  if (hookShouldPrompt && tools.length > 0) renderHookToast(tools);
}

function renderRepositories() {
  repositoryList.replaceChildren();
  repositoryEmpty.hidden = repositories.length > 0;
  repositoryList.append(repositoryEmpty);

  if (repositories.length === 0) {
    repositoryCount.textContent = '尚未添加仓库';
  } else {
    repositoryCount.textContent = `已添加 ${repositories.length} 个仓库`;
  }

  repositories.forEach((repository, index) => {
    const item = document.createElement('article');
    item.className = 'repository-item';

    const details = buildRepositoryDetails(repository);

    const removeButton = document.createElement('button');
    removeButton.className = 'remove-repository-button';
    removeButton.type = 'button';
    removeButton.textContent = '移除';
    removeButton.setAttribute('aria-label', `移除仓库 ${getRepositoryName(repository.path)}`);
    removeButton.addEventListener('click', () => {
      repositories.splice(index, 1);
      showSpaceError('');
      renderRepositories();
    });

    item.append(details, removeButton);
    repositoryList.append(item);
  });

  createSpaceButton.disabled = isCreatingSpace || !nameInput.value.trim() || repositories.length === 0;
}

function resetSpaceForm() {
  nameInput.value = '';
  repositories.splice(0, repositories.length);
  showSpaceError('');
  renderRepositories();
}

nameInput.addEventListener('input', () => {
  showSpaceError('');
  renderRepositories();
});

addRepositoryButton.addEventListener('click', async () => {
  addRepositoryButton.disabled = true;
  showSpaceError('');

  try {
    const result = await window.whyWeave.pickRepository();
    if (!result.ok) {
      if (!result.canceled) showSpaceError(result.message);
      return;
    }

    const repository = result.repository;
    const repositoryKey = getRepositoryKey(repository.path);
    if (repositories.some((item) => getRepositoryKey(item.path) === repositoryKey)) {
      showSpaceError('这个代码仓库已经添加到当前项目空间。');
      return;
    }

    repositories.push(repository);
    renderRepositories();
  } catch {
    showSpaceError('选择仓库时发生错误，请重试。');
  } finally {
    addRepositoryButton.disabled = false;
  }
});

createSpaceButton.addEventListener('click', async () => {
  if (createSpaceButton.disabled) return;

  isCreatingSpace = true;
  createSpaceButton.textContent = '正在创建…';
  showSpaceError('');
  renderRepositories();

  try {
    const result = await window.whyWeave.createSpace({
      name: nameInput.value,
      repositories,
    });

    if (!result.ok) {
      showSpaceError(result.message);
      return;
    }

    operationStatus.textContent = `项目空间“${result.space.name}”已创建。元数据保存在：${result.space.metadataPath}`;
    operationStatus.hidden = false;
    resetSpaceForm();
    window.location.hash = '';
    await refreshSpaces();
    await openSpace(result.space.directoryName);
  } catch {
    showSpaceError('创建项目空间时发生错误，请重试。');
  } finally {
    isCreatingSpace = false;
    createSpaceButton.textContent = '创建并打开';
    renderRepositories();
  }
});

cancelCreateSpace.addEventListener('click', resetSpaceForm);
backToWelcome.addEventListener('click', showWelcomeView);
spaceSearchInput.addEventListener('input', renderAllSpaces);
closeAllSpacesButton.addEventListener('click', closeAllSpacesView);
closeAllSpacesFooterButton.addEventListener('click', closeAllSpacesView);
hookToastOpen.addEventListener('click', () => {
  window.location.hash = '#hook-setup';
});
hookToastClose.addEventListener('click', () => {
  hookToastDismissedForSession = true;
  hookToast.hidden = true;
  void window.whyWeave.dismissHookOnboarding();
});
closeHookSetupButton.addEventListener('click', closeHookSetupView);
hookSetupLater.addEventListener('click', () => {
  hookToastDismissedForSession = true;
  hookToast.hidden = true;
  closeHookSetupView();
});
hookSetupInstall.addEventListener('click', () => applyHookSelection(false));
hookSetupReinstall.addEventListener('click', () => applyHookSelection(true));
closeLlmSettingsButton.addEventListener('click', closeLlmSettingsView);
llmSettingsCancel.addEventListener('click', closeLlmSettingsView);
llmSettingsSave.addEventListener('click', () => {
  void saveLlmSettings();
});
llmSettingsReset.addEventListener('click', resetLlmRecommendedParams);
llmSettingsTest.addEventListener('click', () => {
  void testLlmSettings();
});
llmSettingsForm.addEventListener('submit', (event) => {
  event.preventDefault();
  void saveLlmSettings();
});
llmClearKeyInput.addEventListener('change', () => {
  llmApiKeyInput.disabled = llmClearKeyInput.checked;
  if (llmClearKeyInput.checked) llmApiKeyInput.value = '';
});
openSettingsRailButton?.addEventListener('click', () => {
  window.location.hash = '#llm-settings';
});
openHookSettingsRailButton?.addEventListener('click', () => {
  window.location.hash = '#hook-setup';
});

// 打开弹窗时重置搜索或 Hook 选择，并聚焦主要操作区域。
window.addEventListener('hashchange', () => {
  if (window.location.hash === '#all-spaces') {
    spaceSearchInput.value = '';
    showAllSpacesStatus('');
    renderAllSpaces();
    spaceSearchInput.focus();
    return;
  }
  if (window.location.hash === '#hook-setup') {
    void openHookSetupView();
  }
  if (window.location.hash === '#llm-settings') {
    void openLlmSettingsView();
  }
});

document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return;
  if (!inferenceConfirm.hidden) {
    closeInferenceConfirm();
    return;
  }
  if (!readerTabMenu.hidden) hideReaderTabMenu();
  if (window.location.hash === '#all-spaces') closeAllSpacesView();
  else if (window.location.hash === '#hook-setup') closeHookSetupView();
  else if (window.location.hash === '#llm-settings') closeLlmSettingsView();
  else if (!workspaceDiffDrawer.hidden) closeDiffDrawer();
  else if (!workspaceChangeDetail.hidden) closeChangeDetail();
});

changeDetailBack.addEventListener('click', closeChangeDetail);
changeDetailConfirmButton.addEventListener('click', () => {
  void confirmActiveAuthorNote();
});
changeDetailInferenceBody.addEventListener('click', handleInferenceAction);
inferenceConfirmCancel.addEventListener('click', closeInferenceConfirm);
inferenceConfirmBackdrop.addEventListener('click', closeInferenceConfirm);
inferenceConfirmSubmit.addEventListener('click', () => {
  void submitInferenceConfirm();
});
changeDetailAuthorCode.addEventListener('click', () => {
  openCodeRefDiff(changeDetailAuthorCode);
});
changeDetailUserPromptToggle.addEventListener('click', () => {
  toggleConversationText(changeDetailUserPrompt, changeDetailUserPromptToggle);
});
changeDetailAssistantReplyToggle.addEventListener('click', () => {
  toggleConversationText(changeDetailAssistantReply, changeDetailAssistantReplyToggle);
});
workspaceDiffBackdrop.addEventListener('click', () => closeDiffDrawer());
workspaceDiffClose.addEventListener('click', () => closeDiffDrawer());
workspaceDiffPrev.addEventListener('click', () => {
  void loadDiffAtIndex(activeDiffIndex - 1);
});
workspaceDiffNext.addEventListener('click', () => {
  void loadDiffAtIndex(activeDiffIndex + 1);
});
workspaceDiffDrawer.addEventListener('keydown', trapDiffDrawerFocus);

changeFilterTabs.forEach((button) => {
  button.addEventListener('click', () => {
    changeFilter = button.dataset.changeFilter;
    changeFilterTabs.forEach((tab) => {
      const active = tab === button;
      tab.classList.toggle('active', active);
      tab.setAttribute('aria-selected', String(active));
    });
    renderChangeRecords();
  });
});

changeRepoSelect.addEventListener('change', () => {
  changeRepoFilter = changeRepoSelect.value;
  renderChangeRecords();
});

changeStatusSelect.addEventListener('change', () => {
  changeStatusFilter = changeStatusSelect.value;
  renderChangeRecords();
});

changeSearchInput.addEventListener('input', () => {
  changeQuery = changeSearchInput.value;
  renderChangeRecords();
});

projectDiffRepoSelect.addEventListener('change', () => {
  const nextIndex = Number(projectDiffRepoSelect.value);
  projectDiffRepositoryIndex = Number.isInteger(nextIndex) && nextIndex >= 0 ? nextIndex : 0;
  const savedTarget = projectDiffTargetByRepo.get(projectDiffRepositoryIndex) ?? null;
  void loadProjectDiffOverview({ targetBranch: savedTarget, preserveSelection: false });
});

projectDiffBranchSelect.addEventListener('change', () => {
  const branch = projectDiffBranchSelect.value || null;
  if (branch) projectDiffTargetByRepo.set(projectDiffRepositoryIndex, branch);
  else projectDiffTargetByRepo.delete(projectDiffRepositoryIndex);
  void loadProjectDiffOverview({ targetBranch: branch, preserveSelection: false });
});

projectDiffRefresh.addEventListener('click', () => {
  const targetBranch = projectDiffTargetBranch
    || projectDiffTargetByRepo.get(projectDiffRepositoryIndex)
    || null;
  void loadProjectDiffOverview({ targetBranch, preserveSelection: true });
});

workspaceViewButtons.forEach((button) => {
  button.addEventListener('click', () => setWorkspaceView(button.dataset.workspaceView));
});

readerTabMenu.addEventListener('click', (event) => {
  const button = event.target.closest('[data-tab-action]');
  if (!button || button.disabled) return;
  if (button.dataset.tabAction === 'close-others' && readerTabMenuKey) closeOtherReaderTabs(readerTabMenuKey);
  else if (button.dataset.tabAction === 'close-all') closeAllReaderTabs();
});

document.addEventListener('click', (event) => {
  if (!readerTabMenu.hidden && !readerTabMenu.contains(event.target)) hideReaderTabMenu();
});

document.addEventListener('contextmenu', (event) => {
  if (!readerTabMenu.hidden && !readerTabMenu.contains(event.target) && !event.target.closest('.reader-tab')) {
    hideReaderTabMenu();
  }
});

readerTabs.addEventListener('scroll', hideReaderTabMenu);
window.addEventListener('resize', hideReaderTabMenu);
readerRevealButton.addEventListener('click', () => {
  void revealActiveReaderFile();
});

// 图标栏提示浮层：固定定位即时显示，避免原生 title 的延迟和容器裁切。
const railTooltip = document.createElement('div');
railTooltip.className = 'rail-tooltip';
railTooltip.hidden = true;
document.body.append(railTooltip);

// 按图标栏方向把提示放在按钮右侧（竖排）或下方（横排），并限制在窗口内。
function positionRailTooltip(button) {
  railTooltip.textContent = button.dataset.tooltip;
  railTooltip.hidden = false;
  const rect = button.getBoundingClientRect();
  const tip = railTooltip.getBoundingClientRect();
  const horizontalRail = getComputedStyle(button.closest('.workspace-rail')).flexDirection === 'row';
  let left = horizontalRail ? rect.left + rect.width / 2 - tip.width / 2 : rect.right + 10;
  let top = horizontalRail ? rect.bottom + 8 : rect.top + rect.height / 2 - tip.height / 2;
  left = Math.min(Math.max(8, left), window.innerWidth - tip.width - 8);
  top = Math.min(Math.max(8, top), window.innerHeight - tip.height - 8);
  railTooltip.style.left = `${left}px`;
  railTooltip.style.top = `${top}px`;
}

function hideRailTooltip() {
  railTooltip.hidden = true;
}

document.querySelectorAll('.workspace-rail-button[data-tooltip]').forEach((button) => {
  button.addEventListener('mouseenter', () => positionRailTooltip(button));
  button.addEventListener('focus', () => positionRailTooltip(button));
  button.addEventListener('mouseleave', hideRailTooltip);
  button.addEventListener('blur', hideRailTooltip);
});

if (typeof window.whyWeave.onOpenHookSettings === 'function') {
  window.whyWeave.onOpenHookSettings(() => {
    window.location.hash = '#hook-setup';
  });
}

if (typeof window.whyWeave.onInferenceUpdated === 'function') {
  window.whyWeave.onInferenceUpdated((update) => {
    if (!activeChangeRecord) return;
    const activeIds = Array.isArray(activeChangeRecord.groupRecordIds)
      && activeChangeRecord.groupRecordIds.length > 0
      ? activeChangeRecord.groupRecordIds
      : [activeChangeRecord.id];
    const updateIds = Array.isArray(update?.recordIds) && update.recordIds.length > 0
      ? update.recordIds
      : [update?.recordId].filter(Boolean);
    const matches = update?.recordId === activeChangeRecord.id
      || updateIds.includes(activeChangeRecord.id)
      || updateIds.some((id) => activeIds.includes(id));
    if (!matches) return;
    if (workspaceChangeDetail.hidden) return;
    void loadInferenceForRecord(activeChangeRecord);
  });
}

renderRepositories();
refreshSpaces();
initializeHookOnboarding();

window.addEventListener('resize', scheduleDetailConnectorDraw);
window.addEventListener('resize', scheduleConversationToggleRefresh);
const detailConnectorObserver = new ResizeObserver(() => scheduleDetailConnectorDraw());
detailConnectorObserver.observe(workspaceDetailGrid);
const detailColumn = workspaceDetailGrid.querySelector('.workspace-detail-column');
const detailSide = workspaceDetailGrid.querySelector('.workspace-detail-side');
if (detailColumn) detailConnectorObserver.observe(detailColumn);
if (detailSide) detailConnectorObserver.observe(detailSide);
const conversationResizeObserver = new ResizeObserver(() => scheduleConversationToggleRefresh());
conversationResizeObserver.observe(changeDetailConversationCard);
