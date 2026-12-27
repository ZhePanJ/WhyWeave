const nameInput = document.getElementById('space-name');
const newSpaceKickerLabel = document.getElementById('new-space-kicker-label');
const newSpaceTitle = document.getElementById('new-space-title');
const newSpaceSubtitle = document.getElementById('new-space-subtitle');
const spaceNameHint = document.getElementById('space-name-hint');
const spaceFormCard = document.getElementById('space-form-card');
const repositoryList = document.getElementById('repository-list');
const repositoryEmpty = document.getElementById('repository-empty');
const repositoryCount = document.getElementById('repository-count');
const addRepositoryButton = document.getElementById('add-repository-button');
const createSpaceButton = document.getElementById('create-space-button');
const cancelCreateSpace = document.getElementById('cancel-create-space');
const editSpaceDeleteButton = document.getElementById('edit-space-delete');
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
const changeLoadMoreWrap = document.getElementById('change-load-more-wrap');
const changeLoadMoreButton = document.getElementById('change-load-more');
const changeLoadMoreCount = document.getElementById('change-load-more-count');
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
const changeSectionTabs = [...document.querySelectorAll('[data-change-section-tab]')];
const changeAuthorPanel = document.getElementById('change-tab-panel-author');
const changeInferencePanel = document.getElementById('change-tab-panel-inference');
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
const terminalCloseConfirm = document.getElementById('terminal-close-confirm');
const terminalCloseConfirmCopy = document.getElementById('terminal-close-confirm-copy');
const terminalCloseConfirmBackdrop = document.getElementById('terminal-close-confirm-backdrop');
const terminalCloseConfirmCancel = document.getElementById('terminal-close-confirm-cancel');
const terminalCloseConfirmSubmit = document.getElementById('terminal-close-confirm-submit');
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
const workspaceMaterialsView = document.getElementById('workspace-materials');
const workspaceMaterialsSpaceName = document.getElementById('workspace-materials-space-name');
const branchIntentPanel = document.getElementById('branch-intent-panel');
const projectMaterialsPanel = document.getElementById('project-materials-panel');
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
const workspaceSearchView = document.getElementById('workspace-search-view');
const workspaceSearchInput = document.getElementById('workspace-search-input');
const workspaceSearchClear = document.getElementById('workspace-search-clear');
const workspaceSearchShortcut = document.getElementById('workspace-search-shortcut');
const workspaceSearchSummary = document.getElementById('workspace-search-summary');
const workspaceSearchResults = document.getElementById('workspace-search-results');
const workspaceSearchSpaceName = document.getElementById('workspace-search-space-name');
const readerRefreshButton = document.getElementById('reader-refresh');
const readerRevealButton = document.getElementById('reader-reveal');
const readerTabs = document.getElementById('reader-tabs');
const readerTabMenu = document.getElementById('reader-tab-menu');
const readerTreeMenu = document.getElementById('reader-tree-menu');
const readerPanesContainer = document.getElementById('reader-panes');
const readerPanePrimary = document.getElementById('reader-pane-primary');
const readerEmpty = document.getElementById('reader-empty');
const readerEditorHost = document.getElementById('reader-editor-host');
const readerMarkdownMode = document.getElementById('reader-markdown-mode');
const readerMarkdownPreview = document.getElementById('reader-markdown-preview');
const readerStatusPath = document.getElementById('reader-status-path');
const readerStatusMeta = document.getElementById('reader-status-meta');
const readerPaneViews = {
  primary: {
    root: readerPanePrimary,
    tabs: readerTabs,
    modeToggle: readerMarkdownMode,
    editorHost: readerEditorHost,
    preview: readerMarkdownPreview,
    empty: readerEmpty,
    statusPath: readerStatusPath,
    statusMeta: readerStatusMeta,
    modeButtons: [...readerMarkdownMode.querySelectorAll('[data-reader-mode]')],
  },
};
const readerIndexStatus = document.getElementById('reader-index-status');
const readerIndexActions = document.getElementById('reader-index-actions');
const readerIndexCancel = document.getElementById('reader-index-cancel');
const readerIndexProgress = document.getElementById('reader-index-progress');
const readerIndexProgressBar = document.getElementById('reader-index-progress-bar');
const readerIndexProgressText = document.getElementById('reader-index-progress-text');
const readerIndexNotice = document.getElementById('reader-index-notice');
const readerIndexPanel = document.getElementById('reader-index-panel');
const readerDeclarationsSection = document.getElementById('reader-declarations-section');
const readerDeclarationCount = document.getElementById('reader-declaration-count');
const readerDeclarations = document.getElementById('reader-declarations');
const readerReferencesSection = document.getElementById('reader-references-section');
const readerReferencesTitle = document.getElementById('reader-references-title');
const readerReferencesSymbol = document.getElementById('reader-references-symbol');
const readerReferences = document.getElementById('reader-references');
const readerReferencesBack = document.getElementById('reader-references-back');
const readerReferencesClose = document.getElementById('reader-references-close');
const readerSymbolMenu = document.getElementById('reader-symbol-menu');
const workspaceViewButtons = [...document.querySelectorAll('[data-workspace-view]')];
const changeRailButton = document.querySelector('.workspace-rail-button[data-workspace-view="change"]');
const changeRailBadge = document.getElementById('change-rail-badge');
const changeStatusSelect = document.getElementById('change-status-select');
const backToWelcome = document.getElementById('back-to-welcome');
const manageSpacesButton = document.getElementById('manage-spaces');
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
const projectInstructionList = document.getElementById('project-instruction-list');
const projectInstructionEmpty = document.getElementById('project-instruction-empty');
const projectInstructionStatus = document.getElementById('project-instruction-status');
const projectInstructionRefresh = document.getElementById('project-instruction-refresh');
const projectInstructionCopy = document.getElementById('project-instruction-copy');
const projectInstructionModal = document.getElementById('project-instruction-modal');
const projectInstructionModalSummary = document.getElementById('project-instruction-modal-summary');
const projectInstructionModalBody = document.getElementById('project-instruction-modal-body');
const projectInstructionModalStatus = document.getElementById('project-instruction-modal-status');
const projectInstructionModalClose = document.getElementById('project-instruction-modal-close');
const projectInstructionModalCancel = document.getElementById('project-instruction-modal-cancel');
const projectInstructionModalConfirm = document.getElementById('project-instruction-modal-confirm');
const projectInstructionOnboardingModal = document.getElementById('project-instruction-onboarding-modal');
const projectInstructionOnboardingSummary = document.getElementById('project-instruction-onboarding-summary');
const projectInstructionOnboardingBody = document.getElementById('project-instruction-onboarding-body');
const projectInstructionOnboardingStatus = document.getElementById('project-instruction-onboarding-status');
const projectInstructionOnboardingClose = document.getElementById('project-instruction-onboarding-close');
const projectInstructionOnboardingLater = document.getElementById('project-instruction-onboarding-later');
const projectInstructionOnboardingConfirm = document.getElementById('project-instruction-onboarding-confirm');
const settingsModal = document.getElementById('settings-modal');
const settingsModalClose = document.getElementById('settings-modal-close');
const aboutModal = document.getElementById('about-modal');
const aboutModalClose = document.getElementById('about-modal-close');
const aboutVersion = document.getElementById('about-version');
const settingsNavItems = [...document.querySelectorAll('.settings-nav-item[data-settings-section]')];
const settingsContent = document.querySelector('.settings-content');
const settingsPanelAi = document.getElementById('settings-panel-ai');
const settingsPanelHook = document.getElementById('settings-panel-hook');
const settingsPanelLanguage = document.getElementById('settings-panel-language');
const settingsPanelAppearance = document.getElementById('settings-panel-appearance');
const settingsPanelShortcuts = document.getElementById('settings-panel-shortcuts');
const themePreferenceInputs = [...document.querySelectorAll('input[name="theme-preference"]')];
const themeSettingsStatus = document.getElementById('theme-settings-status');
const themeSettingsClose = document.getElementById('theme-settings-close');
const shortcutSearchInput = document.getElementById('shortcut-search-input');
const shortcutSearchReset = document.getElementById('shortcut-search-reset');
const shortcutSettingsStatus = document.getElementById('shortcut-settings-status');
const shortcutSettingsClose = document.getElementById('shortcut-settings-close');
const languagePreferenceInputs = [...document.querySelectorAll('input[name="language-preference"]')];
const languageSystemHint = document.getElementById('language-system-hint');
const languageSettingsStatus = document.getElementById('language-settings-status');
const languageSettingsClose = document.getElementById('language-settings-close');
const languageSettingsRestart = document.getElementById('language-settings-restart');
const llmSettingsForm = document.getElementById('llm-settings-form');
const llmProfileSelect = document.getElementById('llm-profile-select');
const llmProfileNameInput = document.getElementById('llm-profile-name');
const llmProfileNewButton = document.getElementById('llm-profile-new');
const llmProfileDeleteButton = document.getElementById('llm-profile-delete');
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
const workspaceTerminalToggle = document.getElementById('workspace-terminal-toggle');
const workspaceTerminal = document.getElementById('workspace-terminal');
const workspaceTerminalResizer = document.getElementById('workspace-terminal-resizer');
const workspaceTerminalTabs = document.getElementById('workspace-terminal-tabs');
const workspaceTerminalPaneTabs = document.getElementById('workspace-terminal-pane-tabs');
const workspaceTerminalNew = document.getElementById('workspace-terminal-new');
const workspaceTerminalMenu = document.getElementById('workspace-terminal-menu');
const workspaceTerminalTabMenu = document.getElementById('workspace-terminal-tab-menu');
const workspaceTerminalMeta = document.getElementById('workspace-terminal-meta');
const workspaceTerminalShell = document.getElementById('workspace-terminal-shell');
const workspaceTerminalCwd = document.getElementById('workspace-terminal-cwd');
const workspaceTerminalRestart = document.getElementById('workspace-terminal-restart');
const workspaceTerminalMaximize = document.getElementById('workspace-terminal-maximize');
const workspaceTerminalClose = document.getElementById('workspace-terminal-close');
const workspaceTerminalHost = document.getElementById('workspace-terminal-host');
const workspaceTerminalEmpty = document.getElementById('workspace-terminal-empty');
const workspaceTerminalStatus = document.getElementById('workspace-terminal-status');
const terminalLaunchersModal = document.getElementById('terminal-launchers-modal');
const terminalLaunchersClose = document.getElementById('terminal-launchers-close');
const terminalLaunchersScopeButtons = [...document.querySelectorAll('[data-launcher-scope]')];
const terminalLaunchersList = document.getElementById('terminal-launchers-list');
const terminalLaunchersEmpty = document.getElementById('terminal-launchers-empty');
const terminalLaunchersNew = document.getElementById('terminal-launchers-new');
const terminalLaunchersForm = document.getElementById('terminal-launchers-form');
const terminalLaunchersEditorTitle = document.getElementById('terminal-launchers-editor-title');
const terminalLauncherNameInput = document.getElementById('terminal-launcher-name');
const terminalLauncherScriptInput = document.getElementById('terminal-launcher-script');
const terminalLaunchersStatus = document.getElementById('terminal-launchers-status');
const terminalLauncherResetButton = document.getElementById('terminal-launcher-reset');
const terminalLauncherSaveButton = document.getElementById('terminal-launcher-save');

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
let editingSpaceDirectoryName = null;
let editingSpaceOriginalName = '';
let isRemovingEditedSpace = false;
let activeSpace = null;
let activeWorkspaceView = 'reader';
let navigationState = { version: 1, lastSpaceDirectoryName: null, spaces: {} };
let navigationStateLoaded = false;
let navigationRestoreToken = 0;
let navigationSaveTimer = null;
let isRestoringNavigation = false;
const startupParams = new URLSearchParams(window.location.search);
const activeLanguage = (() => {
  const i18n = window.WhyWeaveI18n;
  const fromQuery = i18n?.normalizeLanguage?.(startupParams.get('lang'));
  if (fromQuery) return fromQuery;
  const locales = Array.isArray(navigator.languages) && navigator.languages.length > 0
    ? navigator.languages
    : [navigator.language];
  const firstLocale = locales.find((item) => typeof item === 'string' && item.trim());
  return String(firstLocale || '').trim().toLowerCase().startsWith('zh') ? 'zh' : 'en';
})();
function tr(text, params) {
  return window.WhyWeaveI18n?.translate
    ? window.WhyWeaveI18n.translate(text, activeLanguage, params)
    : text;
}
window.WhyWeaveI18n?.installDomTranslator?.(document.documentElement, activeLanguage);
const openWelcomeOnStartup = startupParams.get('startup') === 'welcome';
let hasEnteredSpaceInWindow = false;
if (openWelcomeOnStartup) {
  window.history.replaceState(null, '', `${window.location.pathname}${window.location.hash}`);
}
let readerPaneEditors = { primary: null };
let monacoLoadPromise = null;
const TERMINAL_OUTPUT_BATCH_MS = 24;
let terminalSessions = [];
let activeTerminalId = null;
let terminalSplitEnabled = false;
let terminalActivePaneIndex = 0;
let terminalPaneSessionIds = [];
let terminalHeight = 280;
let terminalMaximized = false;
let terminalFitFrame = null;
let terminalDragState = null;
let terminalLauncherScope = 'global';
let terminalLauncherEditingId = null;
let terminalLauncherEntries = { global: [], space: [] };
let terminalLauncherBusy = false;
let terminalMenuBusy = false;
let readerRequestToken = 0;
let openReaderTabs = [];
let readerPaneIds = ['primary'];
let readerPaneCounter = 1;
let readerTabCounter = 0;
let readerPaneTabKeys = { primary: null };
let readerActivePane = 'primary';
let readerSplitEnabled = false;
let activeReaderTabKey = null;
let readerTabMenuKey = null;
let readerTabMenuPane = null;
let terminalTabMenuSessionId = null;
let terminalTabMenuSelection = '';
let terminalCloseConfirmResolver = null;
let terminalCloseConfirmTrigger = null;
let terminalCloseConfirmSessionId = null;
const closingTerminalSessionIds = new Set();
let readerTreeMenuTarget = null;
let readerTreeStatusTimer = null;
let readerTreeRefreshTimer = null;
let readerTreeFocusRefreshAt = 0;
let readerTreeReloadChain = Promise.resolve();
const pendingReaderTreeChanges = new Map();
const READER_TREE_REFRESH_DELAY_MS = 60;
const READER_TREE_FOCUS_REFRESH_INTERVAL_MS = 1500;
let readerIndexStatusToken = 0;
let readerDeclarationsToken = 0;
let readerReferencesToken = 0;
let readerIndexPollTimer = null;
let readerIndexState = null;
let readerIndexDeclarations = [];
let readerSymbolMenuDeclaration = null;
let detectedHookTools = [];
let llmSettingsConfig = null;
let llmSettingsDefaults = null;
let llmSettingsProfiles = [];
let llmSettingsActiveProfileId = null;
let llmSettingsEditingProfileId = null;
let llmSettingsCreatingProfile = false;
let llmSettingsSaving = false;
let llmSettingsTesting = false;
let llmSettingsTestToken = 0;
let languageSettingsState = null;
let languageSettingsSaving = false;
const systemThemeQuery = typeof window.matchMedia === 'function'
  ? window.matchMedia('(prefers-color-scheme: dark)')
  : null;
let themePreference = ['light', 'dark', 'system'].includes(
  document.documentElement.dataset.themePreference,
)
  ? document.documentElement.dataset.themePreference
  : 'system';
let effectiveTheme = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
let themeSettingsSaving = false;
let shortcutSettings = { search: 'Mod+Shift+F' };
let shortcutDefaults = { search: 'Mod+Shift+F' };
let shortcutRecording = false;
let workspaceSearchTimer = null;
let workspaceSearchRequestToken = 0;
let selectedHookToolIds = new Set();
let isInstallingHooks = false;
let hookInstallMode = 'install';
let hookToastDismissedForSession = false;
let hookShouldPrompt = false;
let projectInstructionRepositories = [];
let projectInstructionTemplate = '';
let pendingProjectInstruction = null;
let isLoadingProjectInstructions = false;
let isInitializingProjectInstruction = false;
let pendingOnboardingProjectInstructions = [];
let isInitializingProjectInstructionOnboarding = false;
let changeRecords = [];
const pendingChangeViewIds = new Set();
const locallyViewedRecordIds = new Set();
let changeCounts = { total: 0, author: 0, missing: 0, hidden: 0 };
let changeFilter = 'all';
let changeStatusFilter = 'all';
let changeRepoFilter = 'all';
let changeQuery = '';
const CHANGE_PAGE_SIZE = 10;
let changeVisibleLimit = CHANGE_PAGE_SIZE;
let activeChangeTab = 'author';
let branchIntentChangeSpaceId = '';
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
const CHANGE_EMPTY_HIDDEN_ONLY = '没有可展示的代码变更记录；纯讨论与提交记录已自动合并隐藏。';
const PROJECT_DIFF_STATUS_LABELS = {
  A: '新增',
  M: '修改',
  D: '已删除',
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

// 更新启动页操作状态提示，并按错误类型切换危险样式。
// 输入：message 提示文案，isError 是否为错误；输出：无。
function showOperationStatus(message, isError = false) {
  operationStatus.textContent = message;
  operationStatus.classList.toggle('is-error', Boolean(message && isError));
  operationStatus.hidden = !message;
}

function getRepositoryName(repositoryPath) {
  return repositoryPath.split(/[\\/]/).filter(Boolean).at(-1) || repositoryPath;
}

function getRepositoryKey(repositoryPath) {
  const normalizedPath = repositoryPath.replace(/[\\/]+$/, '');
  return window.whyWeave.platform === 'win32' ? normalizedPath.toLowerCase() : normalizedPath;
}

// 相对时间用于最近打开卡片：当天显示“今天 HH:mm”或“Today HH:mm”，前一天显示昨天，更早显示当前界面语言的日期。
function formatRelativeTime(isoString) {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const dateStart = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const daysAgo = Math.round((todayStart - dateStart) / 86_400_000);
  if (daysAgo <= 0) {
    const locale = activeLanguage === 'en' ? 'en-GB' : 'zh-CN';
    const time = date.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit', hour12: false });
    return tr('今天 {0}', [time]);
  }
  if (daysAgo === 1) return tr('昨天');
  if (date.getFullYear() === now.getFullYear()) {
    return tr('{0}月{1}日', [date.getMonth() + 1, date.getDate()]);
  }
  return tr('{0}年{1}月{2}日', [date.getFullYear(), date.getMonth() + 1, date.getDate()]);
}

function getSpaceAvatar(name) {
  const first = Array.from(name.trim())[0];
  return first ? first.toUpperCase() : '·';
}

// 按当前界面语言汇总成“3 个仓库 · store-web、order-service…”格式；preview 为 true 时只列两个仓库名。
function describeSpaceRepositories(repositories, preview) {
  const names = repositories.map((repository) => getRepositoryName(repository.path));
  const shown = preview ? names.slice(0, 2) : names;
  const english = activeLanguage === 'en';
  const suffix = preview && names.length > 2 ? (english ? ', etc.' : ' 等') : '';
  return tr('{0} 个仓库 · {1}{2}', [
    repositories.length,
    shown.join(english ? ', ' : '、'),
    suffix,
  ]);
}

// 生成空间行：首字头像、名称、仓库摘要与相对时间；传入 onEdit/onRemove 时在卡片旁附加操作按钮。
// 输入：space 空间对象，options 展示与回调选项；输出：卡片元素或带操作按钮的行元素。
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

  if (!options.onEdit && !options.onRemove) return card;

  const row = document.createElement('div');
  row.className = 'space-card-row';

  const actions = document.createElement('div');
  actions.className = 'space-card-actions';

  if (options.onEdit) {
    const editButton = document.createElement('button');
    editButton.type = 'button';
    editButton.className = 'space-edit-button';
    editButton.textContent = tr('编辑');
    editButton.setAttribute('aria-label', tr('编辑项目空间 {0}', [space.name]));
    editButton.addEventListener('click', () => options.onEdit(space, editButton));
    actions.append(editButton);
  }

  if (options.onRemove) {
    const removeButton = document.createElement('button');
    removeButton.type = 'button';
    removeButton.className = 'space-remove-button';
    removeButton.textContent = tr('移除');
    removeButton.setAttribute('aria-label', tr('移除项目空间 {0}', [space.name]));
    removeButton.addEventListener('click', () => options.onRemove(space, removeButton));
    actions.append(removeButton);
  }

  row.append(card, actions);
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

// 确认并移除指定空间，通过调用方提供的状态函数反馈结果；只删除本机空间信息，不触碰仓库文件。
// 输入：space 空间对象，button 触发按钮，showStatus 状态输出函数；输出：无。
async function removeSpaceWithStatus(space, button, showStatus) {
  button.disabled = true;
  showStatus('');
  try {
    const result = await window.whyWeave.removeSpace({
      directoryName: space.directoryName,
      name: space.name,
    });
    if (!result?.ok) {
      if (!result?.canceled) showStatus(result?.message || '移除项目空间时发生错误。', true);
      return;
    }
    if (activeSpace?.directoryName === space.directoryName) activeSpace = null;
    await refreshSpaces();
    showStatus(`已移除项目空间“${space.name}”。`);
  } catch {
    showStatus('移除项目空间时发生错误，请重试。', true);
  } finally {
    button.disabled = false;
  }
}

// 移除“全部项目空间”弹窗中的空间，并在弹窗底部显示结果。
// 输入：space 空间对象，button 触发按钮；输出：无。
function removeSpaceFromAllSpaces(space, button) {
  return removeSpaceWithStatus(space, button, showAllSpacesStatus);
}

// 移除启动页最近打开列表中的空间，并在启动页状态区显示结果。
// 输入：space 空间对象，button 触发按钮；输出：无。
function removeSpaceFromWelcome(space, button) {
  return removeSpaceWithStatus(space, button, showOperationStatus);
}

// 渲染“全部项目空间”列表，同步空状态与底部计数；每行提供编辑与移除入口。
// 输入：无；输出：无。
function renderAllSpaces() {
  const matches = filterSpaces(knownSpaces, spaceSearchInput.value);
  allSpacesList.replaceChildren(...matches.map((space) => (
    createSpaceRow(space, {
      previewMeta: false,
      showArrow: false,
      onEdit: openSpaceEditor,
      onRemove: removeSpaceFromAllSpaces,
    })
  )));
  allSpacesEmpty.hidden = matches.length > 0;
  allSpacesCount.textContent = `${matches.length} 个空间 · 可滚动浏览`;
}

// 按主进程提供的最近打开顺序渲染前几个空间；全部空间在弹窗中展示，列表为空时显示引导占位。
// 输入：spaces 空间列表，recentDirectoryNames 最近打开目录名顺序；输出：无。
function renderSpaces(spaces, recentDirectoryNames = []) {
  knownSpaces = spaces;
  const spacesByDirectoryName = new Map(
    spaces.map((space) => [space.directoryName, space]),
  );
  const recent = recentDirectoryNames
    .map((directoryName) => spacesByDirectoryName.get(directoryName))
    .filter(Boolean)
    .slice(0, RECENT_SPACE_LIMIT);
  spaceList.replaceChildren(...recent.map((space) => (
    createSpaceRow(space, {
      previewMeta: true,
      showArrow: true,
      onEdit: openSpaceEditor,
      onRemove: removeSpaceFromWelcome,
    })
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
    ? tr('Git 分支：{0}', [repository.branch])
    : (repository.head
      ? tr('Git 分支：分离 HEAD（{0}）', [repository.head])
      : tr('Git 分支：分离 HEAD'));

  details.append(name, repositoryPath, branch);
  return details;
}

async function refreshSpaces() {
  try {
    const result = await window.whyWeave.listSpaces();
    if (!result.ok) {
      renderSpaces([], []);
      showOperationStatus(result.message, true);
      return;
    }
    renderSpaces(result.spaces, result.recentDirectoryNames || []);
  } catch {
    renderSpaces([], []);
    showOperationStatus('读取项目空间列表时发生错误。', true);
  }
}

async function openSpace(directoryName) {
  try {
    const result = await window.whyWeave.openSpace(directoryName);
    if (!result.ok) {
      showOperationStatus(result.message, true);
      return false;
    }
    await renderSpaceView(result.space);
    return true;
  } catch {
    showOperationStatus('打开项目空间时发生错误，请重试。', true);
    return false;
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

// 判断文件是否应按 Markdown 文档打开预览，优先复用共享渲染模块的扩展名规则。
// 输入：filePath 仓库内相对路径；输出：布尔值。
function isMarkdownReaderPath(filePath) {
  if (window.WhyWeaveMarkdown?.isMarkdownPath) {
    return window.WhyWeaveMarkdown.isMarkdownPath(filePath);
  }
  return /\.(?:md|markdown)$/i.test(String(filePath || ''));
}

// 判断阅读器标签是否为 Markdown 文档，决定是否展示预览/源码切换控件。
// 输入：tab 阅读器标签；输出：布尔值。
function isMarkdownReaderTab(tab) {
  return Boolean(tab && isMarkdownReaderPath(tab.entry?.path));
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

// 记录时间：今天与昨天带具体时刻，更早显示日期，并按当前界面语言格式化；无法解析时返回空字符串。
function formatRecordTime(isoString) {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const dateStart = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const daysAgo = Math.round((todayStart - dateStart) / 86_400_000);
  const locale = activeLanguage === 'en' ? 'en-GB' : 'zh-CN';
  const clock = date.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit', hour12: false });
  if (daysAgo <= 0) return tr('今天 {0}', [clock]);
  if (daysAgo === 1) return tr('昨天 {0}', [clock]);
  if (date.getFullYear() === now.getFullYear()) {
    return tr('{0}月{1}日 {2}', [date.getMonth() + 1, date.getDate(), clock]);
  }
  return tr('{0}年{1}月{2}日', [date.getFullYear(), date.getMonth() + 1, date.getDate()]);
}

function describeGitStatus(status) {
  const code = String(status || '').trim();
  if (!code) return tr('变更');
  if (code === '??') return tr('新增');
  if (code.startsWith('R')) return tr('重命名');
  if (code.includes('D')) return tr('已删除');
  if (code.includes('A')) return tr('新增');
  if (code.includes('M')) return tr('修改');
  return tr('变更');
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

// 生成分支标签：拼接记录捕获时的分支名，多个仓库分支以圆点分隔并保留换行提示。
function createChangeBranchChip(branches) {
  const names = Array.isArray(branches)
    ? branches.filter((branch) => typeof branch === 'string' && branch.trim().length > 0)
    : [];
  if (names.length === 0) return null;
  const chip = document.createElement('span');
  chip.className = 'workspace-record-branch-chip';
  chip.title = names.join('\n');
  const icon = document.createElement('span');
  icon.className = 'workspace-record-branch-icon';
  icon.setAttribute('aria-hidden', 'true');
  icon.textContent = '⑂';
  chip.append(icon, document.createTextNode(names.join(' · ')));
  return chip;
}

// 生成一条编码记录列表项：只展示客户端、时间、分支、仓库、作者说明状态与标题，点击进入详情页。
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

  const branchChip = createChangeBranchChip(record.branches);
  if (branchChip) meta.append(branchChip);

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
  const discussionCount = Number.isInteger(record.discussionCount) ? record.discussionCount : 0;
  if (discussionCount > 0) {
    const discussionChip = document.createElement('span');
    discussionChip.className = 'workspace-record-related-chip';
    discussionChip.textContent = `含 ${discussionCount} 轮前置讨论`;
    discussionChip.title = '无代码改动的讨论已合并到本次变更，生成推断时会先由 AI 过滤明显无关内容并生成摘要';
    meta.append(discussionChip);
  }
  const commitCount = Number.isInteger(record.commitCount) ? record.commitCount : 0;
  if (commitCount > 0) {
    const commitChip = document.createElement('span');
    commitChip.className = 'workspace-record-related-chip';
    commitChip.textContent = `含 ${commitCount} 次提交`;
    commitChip.title = '提交动作记录已合并到本次代码变更，不单独展示';
    meta.append(commitChip);
  }

  const isAuthor = record.status === 'author';
  const confirmed = isAuthor && record.confirmed === true;
  const status = document.createElement('span');
  status.className = `workspace-record-status ${isAuthor ? 'is-author' : 'is-missing'}${confirmed ? ' is-confirmed' : ''}`;
  status.textContent = isAuthor
    ? tr('✎ {0}自述 · {1}', [
      getClientLabel(record.client),
      confirmed ? tr('已确认') : tr('未确认'),
    ])
    : tr('作者说明未捕获');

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

// 同步统计、筛选标签与当前页列表内容；加载中、出错、无记录和无匹配时显示对应空状态，并保留卡片焦点。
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
  const shown = visible.slice(0, changeVisibleLimit);
  changeRecordList.replaceChildren(...shown.map((record) => createChangeRecordCard(record)));
  changeRecordList.hidden = visible.length === 0;
  renderChangeLoadMore(visible.length);
  if (focusedRecordId) {
    const focusedCard = [...changeRecordList.children]
      .find((card) => card.dataset.recordId === focusedRecordId);
    focusedCard?.focus({ preventScroll: true });
  }

  const newest = changeRecords[0]?.capturedAt;
  changeCaptionRange.textContent = newest ? tr('最近更新：{0}', [formatRecordTime(newest)]) : '';

  if (changeErrorMessage) changeEmptyState.textContent = changeErrorMessage;
  else if (isChangeLoading && changeRecords.length === 0) changeEmptyState.textContent = '正在读取编码记录…';
  else if (changeRecords.length === 0) {
    changeEmptyState.textContent = changeCounts.hidden > 0 ? CHANGE_EMPTY_HIDDEN_ONLY : CHANGE_EMPTY_DEFAULT;
  } else changeEmptyState.textContent = '没有符合条件的记录。可以更换筛选条件或搜索词。';
  changeEmptyState.hidden = visible.length > 0;
}

// 输入当前筛选后的记录总数，更新“更多”分页按钮与“已显示/总数”提示；不足一页时隐藏。
function renderChangeLoadMore(total) {
  const remaining = Math.max(0, total - changeVisibleLimit);
  const hasMore = remaining > 0;
  changeLoadMoreWrap.hidden = !hasMore;
  if (!hasMore) return;
  changeLoadMoreCount.textContent = tr('已显示 {0} / {1} 条', [Math.min(changeVisibleLimit, total), total]);
  changeLoadMoreButton.textContent = tr('更多（剩余 {0} 条）', [remaining]);
}

// 筛选条件变化时把作者说明列表重置回第一页并重新渲染。
function resetChangeRecordPage() {
  changeVisibleLimit = CHANGE_PAGE_SIZE;
  renderChangeRecords();
}

// 切换项目空间时清空筛选和列表状态，并重新填充仓库下拉选项。
function resetChangeView() {
  closeDiffDrawer({ restoreFocus: false });
  closeInferenceConfirm();
  inferenceRequestToken += 1;
  activeInference = null;
  changeRequestToken += 1;
  changeRecords = [];
  changeCounts = { total: 0, author: 0, missing: 0, hidden: 0 };
  changeFilter = 'all';
  changeStatusFilter = 'all';
  changeRepoFilter = 'all';
  changeQuery = '';
  changeVisibleLimit = CHANGE_PAGE_SIZE;
  activeChangeTab = 'author';
  branchIntentChangeSpaceId = '';
  setChangeTab('author', { load: false });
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

// 输入目标 Tab（author 或 inference）与可选 load=false，切换两个内容面板和 ARIA 状态，并在需要时加载对应数据。
function setChangeTab(tab, options = {}) {
  const next = tab === 'inference' ? 'inference' : 'author';
  activeChangeTab = next;
  changeSectionTabs.forEach((button) => {
    const active = button.dataset.changeSectionTab === next;
    button.classList.toggle('active', active);
    button.setAttribute('aria-selected', String(active));
    button.tabIndex = active ? 0 : -1;
  });
  changeAuthorPanel.hidden = next !== 'author';
  changeInferencePanel.hidden = next !== 'inference';
  if (options.load === false || !activeSpace || workspaceChangeView.hidden) return;
  if (next === 'inference') ensureBranchIntentChangeMounted();
  else void loadChangeRecords();
}

// 确保当前空间的推断面板已挂载且保留原有预览状态，避免在作者说明与推断 Tab 间切换时重复加载预览。
function ensureBranchIntentChangeMounted() {
  if (!activeSpace || workspaceChangeView.hidden) return;
  if (branchIntentChangeSpaceId === activeSpace.directoryName) return;
  if (!window.WhyWeaveBranchIntent?.mount) return;
  mountBranchIntent('change');
  branchIntentChangeSpaceId = activeSpace.directoryName;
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
      changeCounts = { total: 0, author: 0, missing: 0, hidden: 0 };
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
        hidden: 0,
      };
      changeErrorMessage = '';
    }
  } catch {
    if (token === changeRequestToken && activeSpace === space) {
      changeRecords = [];
      changeCounts = { total: 0, author: 0, missing: 0, hidden: 0 };
      changeErrorMessage = '读取编码记录时发生错误，请重试。';
    }
  } finally {
    if (token === changeRequestToken && activeSpace === space) {
      isChangeLoading = false;
      renderChangeRecords();
    }
  }
}

// 详情页使用完整年月日，避免列表里的相对时间在跨天后失去参照，并按当前界面语言格式化。
function formatRecordDate(isoString) {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  return tr('{0}年{1}月{2}日', [date.getFullYear(), date.getMonth() + 1, date.getDate()]);
}

// 把作者说明中的行号范围格式化为当前界面语言的“第 28–46 行”；缺少行号时返回空串。
function formatCodeRefRange(ref) {
  if (!ref || !ref.lineStart) return '';
  return ref.lineEnd && ref.lineEnd !== ref.lineStart
    ? tr('第 {0}–{1} 行', [ref.lineStart, ref.lineEnd])
    : tr('第 {0} 行', [ref.lineStart]);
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
  if (decision.reason && decision.reason !== '未记录') row.title = tr('理由：{0}', [decision.reason]);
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
  changeDetailRelatedCount.textContent = tr('共 {0} 条', [group.length]);
  const english = activeLanguage === 'en';
  const rows = group.map((item) => {
    const isCurrent = item.id === record.id;
    const row = document.createElement(isCurrent ? 'div' : 'button');
    row.className = `workspace-related-record-row${isCurrent ? ' is-current' : ''}`;
    if (isCurrent) {
      row.title = tr('当前正在查看的变更');
    } else {
      row.type = 'button';
      row.title = tr('查看关联变更：{0}', [item.title || tr('未命名编码记录')]);
      row.addEventListener('click', () => openChangeDetail(item, null));
    }
    const repositoryText = (item.repositories || [])
      .map((repository) => repository?.name || (repository?.path ? getRepositoryName(repository.path) : ''))
      .filter(Boolean)
      .join(english ? ', ' : '、');
    const copy = document.createElement('div');
    copy.className = 'workspace-related-record-copy';
    copy.append(
      createInferenceElement('div', 'workspace-related-record-repo', repositoryText || tr('未关联仓库')),
      createInferenceElement('div', 'workspace-related-record-title', item.title || tr('未命名编码记录')),
    );
    const meta = createInferenceElement(
      'span',
      'workspace-related-record-meta',
      tr(isCurrent ? '当前' : '查看 ›'),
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
    ['文', tr('技术方案')],
    ['会', tr('{0} 会话记录', [getClientLabel(record.client)])],
    ['图', tr('代码地图')],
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
  renderConversationText(changeDetailUserPrompt, changeDetailUserPromptToggle, userPrompt, tr('未捕获用户输入。'));
  renderConversationText(changeDetailAssistantReply, changeDetailAssistantReplyToggle, lastReply, tr('未捕获最后一条回复。'));
  scheduleConversationToggleRefresh();
}

// 用选中的编码记录填充详情页，未捕获的字段以空状态或提示文案呈现。
function renderChangeDetail(record) {
  changeDetailSpaceName.textContent = activeSpace?.name || tr('项目空间');
  changeDetailDate.textContent = formatRecordDate(record.capturedAt);
  changeDetailTitle.textContent = record.title || tr('未命名编码记录');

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
  if (confidence === 'high') return tr('高置信');
  if (confidence === 'low') return tr('低置信');
  return tr('中置信');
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
        copy.append(createInferenceElement('div', 'workspace-inference-reason', tr('理由：{0}', [decision.reason])));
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
          chip.setAttribute('aria-label', tr('查看变更代码：{0}', [chipText]));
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
  const metaParts = [tr('WhyWeave 推断')];
  if (meta?.model?.model) metaParts.push(meta.model.model);
  const time = formatRecordTime(meta?.createdAt);
  if (time) metaParts.push(time);
  if (result.confidence) metaParts.push(tr('整体{0}', [getConfidenceLabel(result.confidence)]));
  block.append(createInferenceElement('div', 'workspace-inference-meta', metaParts.join(' · ')));
  if (meta?.lastError?.message) {
    block.append(createInferenceElement(
      'div',
      'workspace-inference-notice is-error',
      tr('上次重新生成失败：{0}', [tr(meta.lastError.message)]),
    ));
  }
  container.append(block);
}

// 翻译推断证据裁剪说明，并处理嵌套在 hunk 细节里的中文行范围与预算原因。
// 输入：item 后端生成的单条裁剪说明；输出：当前语言文本。
function localizeInferenceOmission(item) {
  const translated = tr(item);
  if (activeLanguage !== 'en') return translated;
  return translated
    .replace(/新文件行 (\d+)-(\d+)/g, 'new file lines $1-$2')
    .replace(/新文件行 (\d+)/g, 'new file line $1')
    .replace(/超出单文件 (\d+) 行预算或总字符预算/g, 'exceeds the single-file $1-line budget or total character budget')
    .replace(/超出单文件 (\d+) 行预算/g, 'exceeds the single-file $1-line budget')
    .replace(/超出总字符预算/g, 'exceeds the total character budget')
    .replace(/（([^）]*)）/g, ' ($1)')
    .replace(/、/g, ', ');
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
    const english = activeLanguage === 'en';
    const names = Array.isArray(preview.repositoryNames)
      ? preview.repositoryNames.join(english ? ', ' : '、')
      : '';
    const nameSuffix = names ? (english ? ` (${names})` : `（${names}）`) : '';
    addItem(tr('关联变更 · 已合并 {0} 条记录{1}的对话与代码证据', [
      preview.recordCount,
      nameSuffix,
    ]));
  }
  const contextCandidates = Number.isInteger(preview.discussionCandidateCount)
    ? preview.discussionCandidateCount
    : 0;
  const contextSummarized = Number.isInteger(preview.discussionSummarizedCount)
    ? preview.discussionSummarizedCount
    : null;
  const preprocessIgnored = Number.isInteger(preview.discussionPreprocessIgnoredCount)
    ? preview.discussionPreprocessIgnoredCount
    : 0;
  const contextSelected = Number.isInteger(preview.discussionSelectedCount)
    ? preview.discussionSelectedCount
    : null;
  const excludedByInference = Number.isInteger(preview.discussionExcludedByInferenceCount)
    ? preview.discussionExcludedByInferenceCount
    : 0;
  if (contextSummarized !== null && (contextCandidates > 0 || contextSummarized > 0 || preprocessIgnored > 0)) {
    const separator = activeLanguage === 'en' ? ', ' : '，';
    const parts = [tr('AI 预处理摘要 {0} 轮', [contextSummarized])];
    if (preprocessIgnored > 0) parts.push(tr('过滤明显无关 {0} 轮', [preprocessIgnored]));
    if (contextSelected !== null) parts.push(tr('结合代码采用 {0} 条摘要', [contextSelected]));
    if (excludedByInference > 0) parts.push(tr('排除无关摘要 {0} 条', [excludedByInference]));
    addItem(tr('前置讨论 · {0}', [parts.join(separator)]));
  } else if (contextCandidates > 0) {
    addItem(tr('前置讨论 · 候选 {0} 轮，生成时由 AI 预处理过滤并摘要', [contextCandidates]));
  }
  addItem(preview.promptChars > 0
    ? tr('用户输入 · 已包含（{0} 字符）', [preview.promptChars])
    : tr('用户输入 · 未捕获'));
  addItem(preview.replyChars > 0
    ? tr('最终回复 · 已包含（{0} 字符）', [preview.replyChars])
    : tr('最终回复 · 未捕获'));
  addItem(preview.changedFiles > 0
    ? tr('代码变更 · 已包含 {0}/{1} 个文件（{2} 字符）', [
      preview.includedFiles,
      preview.changedFiles,
      preview.includedChars,
    ])
    : tr('代码变更 · 没有捕获到文件'));
  if (preview.captureState === 'partial') {
    addItem(tr('代码快照未完整捕获，部分变更证据可能缺失'));
  }
  const excluded = Array.isArray(preview.excludedFiles) ? preview.excludedFiles : [];
  if (excluded.length > 0) {
    const english = activeLanguage === 'en';
    const names = excluded.slice(0, 3).map((item) => item.path).join(english ? ', ' : '、');
    const title = excluded
      .map((item) => (english ? `${item.path} (${item.reason})` : `${item.path}（${item.reason}）`))
      .join('\n');
    const more = excluded.length > 3 ? (english ? ', etc.' : ' 等') : '';
    addItem(tr('已按 Hook 规则排除 {0} 个文件：{1}{2}', [excluded.length, names, more]), title);
  }
  const omissions = Array.isArray(preview.omissions) ? preview.omissions : [];
  if (omissions.length > 0) {
    const extra = omissions.length > 1
      ? (activeLanguage === 'en' ? `, etc. (${omissions.length} items)` : ` 等 ${omissions.length} 项`)
      : '';
    addItem(
      tr('证据已按预算裁剪：{0}{1}', [localizeInferenceOmission(omissions[0]), extra]),
      omissions.map((item) => localizeInferenceOmission(item)).join('\n'),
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
    const noCodeChanges = state?.reason === 'no_code_changes';
    changeDetailInferenceBadge.textContent = noCodeChanges ? '无代码证据' : '无需推断';
    body.append(createInferenceElement(
      'div',
      'workspace-detail-infobox',
      noCodeChanges
        ? (state.message || '这条记录没有捕获到可发送的代码变更证据（diff 或未跟踪文件），不生成推断。')
        : '这条记录已包含编码 AI 的作者自述，不提供第三方 AI 推断。',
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
    const english = activeLanguage === 'en';
    const repoText = repositoryNames.length > 0
      ? (english ? ` (${repositoryNames.join(', ')})` : `（${repositoryNames.join('、')}）`)
      : '';
    body.prepend(createInferenceElement(
      'div',
      'workspace-detail-infobox workspace-inference-shared',
      tr('这条推断覆盖 {0} 条关联变更{1}，在任意一条关联记录中触发一次即可共享结果。', [
        groupCount,
        repoText,
      ]),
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
    const hasDiscussionCandidates = Number.isInteger(preview.discussionCandidateCount)
      && preview.discussionCandidateCount > 0;
    body.append(createInferenceElement(
      'div',
      'workspace-detail-infobox',
      hasDiscussionCandidates
        ? '正在调用第三方 AI 预处理前置讨论并生成推断，请稍候…'
        : '正在调用第三方 AI 生成推断，请稍候…',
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
  const english = activeLanguage === 'en';
  addRow(tr('模型'), tr('{0}（{1}）', [
    config.model || tr('未配置'),
    config.provider || 'openai-compatible',
  ]));
  const groupCount = Number.isInteger(preview.recordCount) ? preview.recordCount : 1;
  const repositoryNames = Array.isArray(preview.repositoryNames) ? preview.repositoryNames : [];
  if (groupCount > 1) {
    const repoText = repositoryNames.length > 0
      ? ` · ${repositoryNames.join(english ? ', ' : '、')}`
      : '';
    addRow(tr('关联变更'), tr('{0} 条记录{1}', [groupCount, repoText]));
  }
  addRow(tr('用户输入'), preview.promptChars > 0
    ? tr('已包含 · {0} 字符', [preview.promptChars])
    : tr('未包含'));
  addRow(tr('最终回复'), preview.replyChars > 0
    ? tr('已包含 · {0} 字符', [preview.replyChars])
    : tr('未包含'));
  const contextCandidates = Number.isInteger(preview.discussionCandidateCount)
    ? preview.discussionCandidateCount
    : 0;
  if (contextCandidates > 0) {
    addRow(tr('前置讨论'), tr('候选 {0} 轮 · 生成时先由 AI 过滤明显无关内容并生成摘要', [contextCandidates]));
  }
  addRow(tr('代码证据'), preview.changedFiles > 0
    ? tr('{0} / {1} 个文件 · {2} 字符', [
      preview.includedFiles,
      preview.changedFiles,
      preview.includedChars,
    ])
    : tr('没有捕获到代码变更'));
  const stateLabels = { complete: '完整', partial: '部分捕获', failed: '捕获失败' };
  addRow(tr('快照状态'), tr(stateLabels[preview.captureState] || '未知'));
  const warnings = [];
  if (groupCount > 1) {
    warnings.push(tr('本次推断会合并发送 {0} 条关联记录中的对话和代码证据。', [groupCount]));
  }
  if (contextCandidates > 0) {
    warnings.push(tr('本次生成会分两步调用第三方 AI：先预处理 {0} 轮前置讨论、过滤明显无关内容并生成摘要，再把摘要和代码 diff 交给推断模型筛除无关摘要后再推断。', [contextCandidates]));
  }
  if (preview.captureState === 'partial') {
    warnings.push(tr('代码快照未完整捕获，部分变更证据可能缺失。'));
  }
  if (preview.truncated) warnings.push(tr('部分 diff 或未跟踪文件已按预算截断。'));
  if (Array.isArray(preview.excludedFiles) && preview.excludedFiles.length > 0) {
    warnings.push(tr('有 {0} 个文件按 Hook 规则排除，不会发送。', [preview.excludedFiles.length]));
  }
  if (Array.isArray(preview.omissions) && preview.omissions.length > 0) {
    const omissionText = preview.omissions.slice(0, 2).map((item) => localizeInferenceOmission(item)).join(' ');
    warnings.push(tr('证据裁剪说明：{0}', [omissionText]));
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
    void openSettingsModal('ai');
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
    tr(result.kind === 'file' ? '来自本轮快照 · 未跟踪文件' : '来自本轮快照 · tracked.patch'),
  ];
  if (result.truncated) footParts.push(tr('已截断，仅显示锚点附近代码'));
  if (record.captureState === 'partial') footParts.push(tr('快照未完整捕获'));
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

// 挂载分支意图推断/项目资料界面控制器，并只在变更理解视图加载时刷新对应面板。
function mountBranchIntent(view) {
  if (!activeSpace || !window.WhyWeaveBranchIntent?.mount) return;
  window.WhyWeaveBranchIntent.mount({
    view,
    space: activeSpace,
    api: window.whyWeave,
    translate: tr,
    changeContainer: branchIntentPanel,
    materialsContainer: projectMaterialsPanel,
    openCodeLocation: openIntentCodeLocation,
  });
}

// 输入证据或代码引用定位，匹配当前空间的仓库索引并在阅读器中打开对应文件与起始行。
async function openIntentCodeLocation(location) {
  if (!activeSpace || !location || typeof location.path !== 'string' || !location.path) return;
  const repos = Array.isArray(activeSpace.repositories) ? activeSpace.repositories : [];
  const normalizedRoot = typeof location.repoRoot === 'string' ? location.repoRoot : '';
  const rootKey = normalizedRoot ? getRepositoryKey(normalizedRoot) : '';
  let repositoryIndex = repos.findIndex((repo) => getRepositoryKey(repo.path) === rootKey);
  if (repositoryIndex < 0 && normalizedRoot) {
    const targetName = getRepositoryName(normalizedRoot);
    repositoryIndex = repos.findIndex((repo) => getRepositoryName(repo.path) === targetName);
  }
  if (repositoryIndex < 0 && repos.length === 1) repositoryIndex = 0;
  if (repositoryIndex < 0 || repositoryIndex >= repos.length) return;
  const lineStart = Number.isFinite(Number(location.lineStart)) ? Math.max(1, Number(location.lineStart)) : 1;
  setWorkspaceView('reader');
  await openReaderFile(
    repositoryIndex,
    { path: location.path, name: location.path.split('/').at(-1) || location.path },
    { startRow: lineStart - 1, startColumn: 0 },
  );
}

// 在文件阅读器、搜索、变更理解列表/详情和项目变更之间切换；详情页沿用“变更理解”的导航高亮。
function setWorkspaceView(view) {
  const showReader = view === 'reader';
  const showSearch = view === 'search';
  const showChangeList = view === 'change';
  const showChangeDetail = view === 'change-detail';
  const showProjectDiff = view === 'project-diff';
  const showProjectMaterials = view === 'project-materials';
  activeWorkspaceView = view;
  if (!showChangeDetail) closeDiffDrawer({ restoreFocus: false });
  readerView.hidden = !showReader;
  workspaceSearchView.hidden = !showSearch;
  workspaceChangeView.hidden = !showChangeList;
  workspaceChangeDetail.hidden = !showChangeDetail;
  workspaceProjectDiffView.hidden = !showProjectDiff;
  workspaceMaterialsView.hidden = !showProjectMaterials;
  const railView = showChangeDetail ? 'change' : view;
  workspaceViewButtons.forEach((button) => {
    const isActive = button.dataset.workspaceView === railView;
    button.classList.toggle('active', isActive);
    if (isActive) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  });
  if (showReader) {
    for (const editor of Object.values(readerPaneEditors)) {
      if (editor) editor.layout();
    }
  }
  if (showSearch) workspaceSearchInput.focus({ preventScroll: true });
  if (showChangeList) {
    if (activeSpace && window.WhyWeaveBranchIntent?.mount) {
      mountBranchIntent('change');
      branchIntentChangeSpaceId = activeSpace.directoryName;
    }
    setChangeTab(activeChangeTab);
  }
  if (showProjectMaterials) mountBranchIntent('materials');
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
  scheduleNavigationStateSave();
}

// 显示或清除文件树状态提示，并支持以成功样式展示复制反馈。
// 输入：message 提示文本与 options { success }；输出：无。
function showReaderTreeStatus(message, options = {}) {
  if (readerTreeStatusTimer !== null) {
    clearTimeout(readerTreeStatusTimer);
    readerTreeStatusTimer = null;
  }
  readerTreeStatus.textContent = message ? tr(message) : '';
  readerTreeStatus.classList.toggle('is-success', Boolean(options.success && message));
  readerTreeStatus.hidden = !message;
}

// 判断当前运行平台是否使用 macOS 的 Command 键作为 Mod 修饰键。
// 输入：无；输出：是否 macOS。
function isMacPlatform() {
  return window.whyWeave?.platform === 'darwin';
}

// 将内部快捷键字符串转换为当前平台可读的展示文本。
// 输入：accelerator 内部快捷键；输出：界面展示字符串。
function formatShortcutDisplay(accelerator) {
  const mac = isMacPlatform();
  const labels = {
    Mod: mac ? '⌘' : 'Ctrl',
    Ctrl: mac ? '⌃' : 'Ctrl',
    Alt: mac ? '⌥' : 'Alt',
    Shift: mac ? '⇧' : 'Shift',
  };
  const tokens = String(accelerator || '').split('+').filter(Boolean);
  if (mac) return tokens.map((token) => labels[token] || token).join('');
  return tokens.map((token) => labels[token] || token).join('+');
}

// 解析内部快捷键字符串为修饰键集合和按键名。
// 输入：accelerator 内部快捷键；输出：{ modifiers, key } 或 null。
function parseShortcutAccelerator(accelerator) {
  const tokens = String(accelerator || '').split('+').map((token) => token.trim()).filter(Boolean);
  if (tokens.length < 2) return null;
  const modifiers = new Set();
  let key = null;
  for (const token of tokens) {
    const lower = token.toLowerCase();
    if (lower === 'mod') modifiers.add('Mod');
    else if (lower === 'ctrl') modifiers.add('Ctrl');
    else if (lower === 'alt') modifiers.add('Alt');
    else if (lower === 'shift') modifiers.add('Shift');
    else if (key === null) key = token.toUpperCase();
    else return null;
  }
  if (!key) return null;
  return { modifiers, key };
}

// 判断键盘事件是否与指定内部快捷键完全匹配。
// 输入：event KeyboardEvent、accelerator 内部快捷键；输出：是否匹配。
function matchesShortcut(event, accelerator) {
  const parsed = parseShortcutAccelerator(accelerator);
  if (!parsed) return false;
  const mac = isMacPlatform();
  const modifiers = parsed.modifiers;
  const expectedMeta = mac && modifiers.has('Mod');
  const expectedCtrl = mac
    ? modifiers.has('Ctrl')
    : (modifiers.has('Mod') || modifiers.has('Ctrl'));
  if (event.metaKey !== expectedMeta) return false;
  if (event.ctrlKey !== expectedCtrl) return false;
  if (event.altKey !== modifiers.has('Alt')) return false;
  if (event.shiftKey !== modifiers.has('Shift')) return false;
  const eventKey = event.key.length === 1 ? event.key.toUpperCase() : event.key.toUpperCase();
  return eventKey === parsed.key;
}

// 把快捷键录制状态下的键盘事件转换为内部快捷键字符串。
// 输入：event KeyboardEvent；输出：合法内部快捷键或 null。
function acceleratorFromKeyboardEvent(event) {
  if (['Shift', 'Control', 'Alt', 'Meta'].includes(event.key)) return null;
  const mac = isMacPlatform();
  if (!mac && event.metaKey) return null;
  const modifiers = [];
  if (mac && event.metaKey) modifiers.push('Mod');
  if (mac && event.ctrlKey) modifiers.push('Ctrl');
  if (!mac && event.ctrlKey) modifiers.push('Mod');
  if (event.altKey) modifiers.push('Alt');
  if (event.shiftKey) modifiers.push('Shift');
  if (!modifiers.some((token) => token === 'Mod' || token === 'Ctrl' || token === 'Alt')) return null;
  const key = event.key.toUpperCase();
  if (!/^[A-Z0-9]$/u.test(key) && !/^F([1-9]|1[0-2])$/u.test(key)) return null;
  return [...modifiers, key].join('+');
}

// 根据当前快捷键配置刷新左侧搜索提示和设置页快捷键按钮。
// 输入：无，读取 shortcutSettings 与 shortcutRecording；输出：无。
function renderShortcutSettingsUi() {
  const display = formatShortcutDisplay(shortcutSettings.search);
  workspaceSearchShortcut.textContent = display;
  workspaceSearchShortcut.title = tr('搜索工作区快捷键：{0}', [display]);
  shortcutSearchInput.textContent = shortcutRecording
    ? tr('请按下快捷键…')
    : display;
  shortcutSearchInput.classList.toggle('is-recording', shortcutRecording);
  shortcutSearchInput.setAttribute('aria-label', tr('搜索工作区快捷键，当前为 {0}', [display]));
}

// 显示或清除快捷键设置状态提示。
// 输入：message 文本、isError 是否错误；输出：无。
function showShortcutSettingsStatus(message, isError = false) {
  shortcutSettingsStatus.textContent = message || '';
  shortcutSettingsStatus.classList.toggle('is-error', Boolean(message && isError));
  shortcutSettingsStatus.hidden = !message;
}

// 从主进程读取快捷键配置并刷新界面，失败时保留当前配置。
// 输入：options.silent 是否不显示读取错误；输出：读取后的 Promise。
async function loadShortcutSettings(options = {}) {
  try {
    const result = await window.whyWeave.getShortcutSettings();
    if (!result?.ok) {
      if (!options.silent) showShortcutSettingsStatus(result?.message || tr('读取快捷键设置失败。'), true);
      return;
    }
    shortcutSettings = { ...shortcutSettings, ...(result.shortcuts || {}) };
    shortcutDefaults = { ...shortcutDefaults, ...(result.defaults || {}) };
    renderShortcutSettingsUi();
  } catch {
    if (!options.silent) showShortcutSettingsStatus(tr('读取快捷键设置失败。'), true);
  }
}

// 保存搜索工作区快捷键并同步到左侧搜索提示，失败时回显错误。
// 输入：accelerator 内部快捷键；输出：保存完成的 Promise。
async function saveSearchShortcut(accelerator) {
  try {
    const result = await window.whyWeave.saveShortcutSettings({ search: accelerator });
    if (!result?.ok) {
      showShortcutSettingsStatus(result?.message || tr('保存快捷键失败。'), true);
      renderShortcutSettingsUi();
      return;
    }
    shortcutSettings = { ...shortcutSettings, ...(result.shortcuts || {}) };
    renderShortcutSettingsUi();
    showShortcutSettingsStatus(tr('快捷键已保存。'));
  } catch {
    renderShortcutSettingsUi();
    showShortcutSettingsStatus(tr('保存快捷键失败，请重试。'), true);
  }
}

// 打开快捷键设置面板时刷新配置并清除旧提示。
// 输入：无；输出：加载完成的 Promise。
async function loadShortcutSettingsPanel() {
  showShortcutSettingsStatus('');
  renderShortcutSettingsUi();
  await loadShortcutSettings();
}

// 清空搜索面板内容并恢复初始提示，同时取消待执行的搜索请求。
// 输入：无，读取 workspaceSearchInput；输出：无。
function clearWorkspaceSearch() {
  if (workspaceSearchTimer) {
    clearTimeout(workspaceSearchTimer);
    workspaceSearchTimer = null;
  }
  workspaceSearchRequestToken += 1;
  workspaceSearchInput.value = '';
  workspaceSearchResults.replaceChildren();
  workspaceSearchSummary.textContent = tr('输入关键词搜索文件路径和内容。');
  workspaceSearchClear.hidden = true;
}

// 根据搜索接口响应渲染搜索面板结果，点击结果切回阅读器并定位到对应行。
// 输入：space 发起搜索时的项目空间、results 结果数组、truncated 是否截断；输出：无。
function renderWorkspaceSearchResults(space, results, truncated) {
  workspaceSearchResults.replaceChildren();
  if (results.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'workspace-search-empty';
    empty.textContent = tr('没有找到匹配的文件或内容。');
    workspaceSearchResults.append(empty);
    workspaceSearchSummary.textContent = tr('找到 0 个结果');
    return;
  }
  const fragments = results.map((result) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'workspace-search-result';
    const pathRow = document.createElement('span');
    pathRow.className = 'workspace-search-result-path';
    const name = document.createElement('span');
    name.className = 'workspace-search-result-name';
    name.textContent = result.name || result.path.split('/').at(-1) || result.path;
    const location = document.createElement('span');
    location.className = 'workspace-search-result-location';
    const repo = space.repositories[result.repositoryIndex];
    const repoName = repo ? getRepositoryName(repo.path) : '';
    const parentPath = result.path.includes('/') ? result.path.slice(0, result.path.lastIndexOf('/')) : '';
    const parts = [result.matchType === 'content' && result.line ? tr('行 {0}', [result.line]) : tr('路径匹配')];
    if (repoName) parts.push(repoName);
    if (parentPath) parts.push(parentPath);
    location.textContent = parts.join(' · ');
    location.title = result.path;
    pathRow.append(name, location);
    button.append(pathRow);
    if (result.matchType === 'content' && result.snippet) {
      const snippet = document.createElement('span');
      snippet.className = 'workspace-search-result-snippet';
      snippet.textContent = result.snippet;
      button.append(snippet);
    }
    button.title = result.path;
    button.addEventListener('click', () => {
      const line = Number(result.line);
      const column = Number(result.column);
      setWorkspaceView('reader');
      void openReaderFile(
        result.repositoryIndex,
        { path: result.path, name: result.name || result.path.split('/').at(-1) || result.path },
        Number.isFinite(line) && line > 0
          ? { startRow: line - 1, startColumn: Number.isFinite(column) && column > 0 ? column - 1 : 0 }
          : null,
      );
    });
    return button;
  });
  workspaceSearchResults.append(...fragments);
  workspaceSearchSummary.textContent = truncated
    ? tr('找到 {0} 个结果（仅显示前 {0} 条）', [results.length])
    : tr('找到 {0} 个结果', [results.length]);
}

// 调用主进程搜索当前项目空间，并忽略已过期或空间切换后的响应。
// 输入：query 搜索关键词；输出：搜索完成的 Promise。
async function runWorkspaceSearch(query) {
  const space = activeSpace;
  if (!space) return;
  const token = ++workspaceSearchRequestToken;
  workspaceSearchSummary.textContent = tr('正在搜索…');
  try {
    const result = await window.whyWeave.searchWorkspace({
      spaceDirectoryName: space.directoryName,
      query,
    });
    if (token !== workspaceSearchRequestToken || activeSpace !== space) return;
    if (workspaceSearchInput.value.trim() !== query) return;
    if (!result?.ok) {
      workspaceSearchResults.replaceChildren();
      workspaceSearchSummary.textContent = result?.message || tr('搜索失败，请重试。');
      return;
    }
    renderWorkspaceSearchResults(space, Array.isArray(result.results) ? result.results : [], result.truncated === true);
  } catch {
    if (token !== workspaceSearchRequestToken || activeSpace !== space) return;
    workspaceSearchResults.replaceChildren();
    workspaceSearchSummary.textContent = tr('搜索失败，请重试。');
  }
}

// 处理搜索面板输入：空内容恢复初始提示，非空内容防抖后发起搜索。
// 输入：无，读取 workspaceSearchInput；输出：无。
function handleWorkspaceSearchInput() {
  const query = workspaceSearchInput.value.trim();
  if (workspaceSearchTimer) {
    clearTimeout(workspaceSearchTimer);
    workspaceSearchTimer = null;
  }
  if (!query) {
    clearWorkspaceSearch();
    return;
  }
  workspaceSearchClear.hidden = false;
  workspaceSearchResults.replaceChildren();
  workspaceSearchSummary.textContent = tr('正在搜索…');
  workspaceSearchTimer = setTimeout(() => {
    workspaceSearchTimer = null;
    if (workspaceSearchInput.value.trim() === query) void runWorkspaceSearch(query);
  }, 180);
}

// 切换到搜索视图并聚焦搜索输入框，供左侧导航和全局快捷键共用。
// 输入：无；输出：无。
function focusWorkspaceSearch() {
  if (!activeSpace) return;
  if (activeWorkspaceView !== 'search') setWorkspaceView('search');
  if (workspaceSearchInput.value) workspaceSearchInput.select();
  else workspaceSearchInput.focus();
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

// 按需为指定阅读器窗格创建 Monaco 只读编辑器并监听滚动，同一窗格只创建一次。
// 输入：pane 窗格标识；输出：该窗格的 Monaco 编辑器实例或 null。
async function ensureReaderPaneEditor(pane) {
  if (readerPaneEditors[pane]) return readerPaneEditors[pane];
  const monaco = await loadMonaco();
  if (readerPaneEditors[pane]) return readerPaneEditors[pane];
  const view = readerPaneViews[pane];
  if (!view) return null;
  const editor = monaco.editor.create(view.editorHost, {
    value: '',
    language: 'plaintext',
    theme: getMonacoTheme(),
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
  readerPaneEditors[pane] = editor;
  if (typeof editor.onDidScrollChange === 'function') {
    editor.onDidScrollChange(() => {
      storeReaderPaneScroll(pane);
      scheduleNavigationStateSave();
    });
  }
  return editor;
}

// 获取当前焦点窗格的 Monaco 编辑器，未创建时返回 null。
// 输入：无；输出：Monaco 编辑器实例或 null。
function getActiveReaderEditor() {
  return readerPaneEditors[readerActivePane] || null;
}

function getProjectDiffStatusLabel(status) {
  return tr(PROJECT_DIFF_STATUS_LABELS[status] || status || '变更');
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
    || (overview.headSha ? tr('分离 HEAD {0}', [overview.headSha]) : 'HEAD');
  projectDiffCurrentLabel.textContent = tr('当前分支：{0}', [current]);
  projectDiffCurrentLabel.title = projectDiffCurrentLabel.textContent;
  projectDiffTargetLabel.textContent = tr('目标分支：{0}', [overview.targetBranch || tr('未选择')]);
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
  if (!side.exists) return tr('文件不存在');
  if (side.tooLarge) {
    return side.bytes ? tr('文件过大（{0}）', [formatFileSize(side.bytes)]) : tr('文件过大');
  }
  if (side.binary) return tr('二进制或非文本文件');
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
    theme: getMonacoTheme(),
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
    tr('当前分支 · {0} · {1}', [
      result.currentBranch || 'HEAD',
      `${result.path}${currentMeta ? ` · ${currentMeta}` : ''}`,
    ]),
  );
  setProjectDiffSideLabel(
    projectDiffSideTarget,
    tr('目标分支 · {0} · {1}', [
      result.targetBranch,
      `${result.targetPath || result.path}${targetMeta ? ` · ${targetMeta}` : ''}`,
    ]),
  );

  const unsupported = [];
  if (current.exists && current.tooLarge) {
    unsupported.push(current.bytes
      ? tr('当前分支文件过大（{0}）', [formatFileSize(current.bytes)])
      : tr('当前分支文件过大'));
  } else if (current.exists && current.binary) {
    unsupported.push(tr('当前分支文件为二进制或非文本文件'));
  }
  if (target.exists && target.tooLarge) {
    unsupported.push(target.bytes
      ? tr('目标分支文件过大（{0}）', [formatFileSize(target.bytes)])
      : tr('目标分支文件过大'));
  } else if (target.exists && target.binary) {
    unsupported.push(tr('目标分支文件为二进制或非文本文件'));
  }
  if (unsupported.length > 0) {
    const message = tr('{0}，暂不支持在差异编辑器中对比。', [
      unsupported.join(activeLanguage === 'en' ? '; ' : '；'),
    ]);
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
  const renamedSuffix = renamed ? tr(' · 源自 {0}', [entry.targetPath]) : '';
  projectDiffFileMeta.textContent = entry
    ? `${getProjectDiffStatusLabel(entry.status)}${renamedSuffix}`
    : '';
  setProjectDiffSideLabel(
    projectDiffSideCurrent,
    tr('当前分支 · {0} · {1}', [overview.currentBranch || 'HEAD', filePath]),
  );
  setProjectDiffSideLabel(
    projectDiffSideTarget,
    tr('目标分支 · {0} · {1}', [overview.targetBranch, entry?.targetPath || filePath]),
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

const READER_DECLARATION_KIND_LABELS = {
  class: '类',
  interface: '接口',
  enum: '枚举',
  record: '记录',
  method: '方法',
  function: '函数',
  type: '类型',
};

const READER_REFERENCE_ROLE_LABELS = {
  call: '调用',
  extends: '继承',
  implements: '实现',
  type_use: '类型使用',
  import: '导入',
  read: '读取',
  write: '写入',
};

const READER_REFERENCE_METHOD_LABELS = {
  import_path: '导入路径',
  lexical_scope: '词法作用域',
  static_type: '静态类型',
};

function getReaderDeclarationKindLabel(kind) {
  return tr(READER_DECLARATION_KIND_LABELS[kind] || kind || '符号');
}

function getReaderReferenceRoleLabel(role) {
  return tr(READER_REFERENCE_ROLE_LABELS[role] || role || '引用');
}

function getReaderReferenceMethodLabel(method) {
  if (!method) return '';
  return tr(READER_REFERENCE_METHOD_LABELS[method] || method);
}

// 获取指定窗格当前激活的阅读器标签，无激活标签时返回 null。
// 输入：pane 窗格标识；输出：标签对象或 null。
function getReaderPaneActiveTab(pane = readerActivePane) {
  const key = readerPaneTabKeys[pane];
  return openReaderTabs.find((tab) => tab.key === key) || null;
}

// 获取当前焦点窗格激活的标签，无激活标签时返回 null。
// 输入：无；输出：标签对象或 null。
function getActiveReaderTab() {
  return getReaderPaneActiveTab(readerActivePane);
}

// 将当前焦点窗格的激活标签键同步到兼容变量，供索引与导航逻辑读取。
// 输入：无；输出：无。
function syncActiveReaderTabKey() {
  activeReaderTabKey = readerPaneTabKeys[readerActivePane] || null;
}

// 把索引状态映射为面板徽标与提示文案。
function getReaderIndexStatusMeta(status) {
  const syntax = status?.syntaxStatus || 'empty';
  const binding = status?.bindingStatus || 'empty';
  if (syntax === 'scanning') {
    return {
      label: tr('索引中'),
      className: 'is-busy',
      notice: tr('正在后台建立索引，可以继续阅读文件。'),
    };
  }
  if (syntax === 'empty' || syntax === 'evicted') {
    return {
      label: tr(syntax === 'evicted' ? '已清理' : '未索引'),
      className: '',
      notice: tr('索引将在后台自动建立。'),
    };
  }
  if (syntax === 'error') {
    return {
      label: tr('索引失败'),
      className: 'is-error',
      notice: tr(status.errorMessage || '索引失败。'),
    };
  }
  if (syntax === 'truncated') {
    return {
      label: tr('索引已截断'),
      className: 'is-warn',
      notice: tr('索引达到文件数量或单文件大小上限，部分文件未纳入索引。'),
    };
  }
  if (syntax === 'partial') {
    return {
      label: tr('索引不完整'),
      className: 'is-warn',
      notice: tr(status.errorMessage || '上次索引未完整完成（已取消或部分失败），仅展示已保留的结果。'),
    };
  }
  let notice = '';
  if (binding === 'partial') notice = tr('部分引用未能完成绑定，精确引用计数可能不完整。');
  return {
    label: tr(binding === 'pending' ? '绑定中' : '已索引'),
    className: 'is-ready',
    notice,
  };
}

// 将扫描进度对象转换为进度条百分比与可读文本。
function formatReaderIndexProgress(progress) {
  const data = progress || {};
  if (data.phase === 'walking') return { percent: null, text: tr('正在枚举仓库文件…') };
  if (data.phase === 'cleanup') return { percent: null, text: tr('正在清理已移除文件…') };
  if (data.phase === 'done') {
    return { percent: 100, text: tr('索引完成（{0} 个文件）', [Number(data.total) || 0]) };
  }
  if (data.phase === 'cancelled') return { percent: null, text: tr('索引已取消') };
  const total = Number(data.total) || 0;
  const processed = Number(data.processed) || 0;
  const percent = total > 0 ? Math.min(100, Math.round((processed / total) * 100)) : null;
  const suffix = data.truncated ? ` ${tr('· 已截断')}` : '';
  return { percent, text: tr('正在解析 {0}/{1}{2}', [processed, total, suffix]) };
}

function compareReaderPosition(rowA, columnA, rowB, columnB) {
  if (rowA !== rowB) return rowA - rowB;
  return columnA - columnB;
}

// 在声明列表中查找包含指定行列的最内层声明，坐标均为 1 基。
function findReaderDeclarationAtPosition(declarations, lineNumber, column) {
  const row = lineNumber - 1;
  const col = column - 1;
  let best = null;
  for (const declaration of declarations) {
    if (compareReaderPosition(row, col, declaration.startRow, declaration.startColumn) < 0) continue;
    if (compareReaderPosition(row, col, declaration.endRow, declaration.endColumn) > 0) continue;
    if (!best || compareReaderPosition(
      declaration.startRow,
      declaration.startColumn,
      best.startRow,
      best.startColumn,
    ) > 0) {
      best = declaration;
    }
  }
  return best;
}

function setReaderIndexNotice(message, isError = false) {
  readerIndexNotice.textContent = message || '';
  readerIndexNotice.hidden = !message;
  readerIndexNotice.classList.toggle('is-error', Boolean(message && isError));
}

// 根据当前仓库索引状态更新面板徽标、取消按钮、进度与提示。
function renderReaderIndexStatusUI() {
  const state = readerIndexState;
  if (!state || !state.status) {
    readerIndexStatus.textContent = tr('未索引');
    readerIndexStatus.className = 'reader-index-status';
    readerIndexActions.hidden = true;
    readerIndexCancel.hidden = true;
    readerIndexProgress.hidden = true;
    setReaderIndexNotice(tr('索引将在后台自动建立。'));
    return;
  }
  const status = state.status;
  const meta = getReaderIndexStatusMeta(status);
  readerIndexStatus.textContent = meta.label;
  readerIndexStatus.className = `reader-index-status ${meta.className}`.trim();
  const scanning = status.syntaxStatus === 'scanning';
  readerIndexActions.hidden = !scanning;
  readerIndexCancel.hidden = !scanning;
  readerIndexCancel.disabled = false;
  if (scanning) {
    const progress = formatReaderIndexProgress(status.progress);
    readerIndexProgress.hidden = false;
    readerIndexProgressBar.style.width = progress.percent === null ? '0%' : `${progress.percent}%`;
    readerIndexProgressText.textContent = progress.text;
  } else {
    readerIndexProgress.hidden = true;
  }
  const extra = status.syntaxStatus === 'ready' && status.errorMessage ? status.errorMessage : '';
  setReaderIndexNotice(meta.notice || extra, status.syntaxStatus === 'error');
}

function clearReaderIndexPoll() {
  if (readerIndexPollTimer) {
    clearTimeout(readerIndexPollTimer);
    readerIndexPollTimer = null;
  }
}

// 索引进行中时定时查询状态；状态查询不更新 LRU 访问时间。
function scheduleReaderIndexPoll(space, tabKey, repositoryIndex) {
  clearReaderIndexPoll();
  readerIndexPollTimer = setTimeout(() => {
    readerIndexPollTimer = null;
    if (activeSpace !== space || activeReaderTabKey !== tabKey) return;
    const tab = getActiveReaderTab();
    if (!tab || tab.repositoryIndex !== repositoryIndex) return;
    void refreshReaderIndexForActiveTab();
  }, 500);
}

function renderReaderDeclarationsMessage(message) {
  const placeholder = document.createElement('p');
  placeholder.className = 'reader-index-placeholder';
  placeholder.textContent = message;
  readerDeclarations.replaceChildren(placeholder);
}

// 清除当前标签模型上的声明引用数内联装饰，避免切换文件或索引未完成时残留旧计数。
function clearReaderEditorReferenceCounts(tab) {
  if (!tab || !tab.model || !Array.isArray(tab.referenceDecorationIds)) return;
  if (tab.referenceDecorationIds.length > 0) {
    tab.model.deltaDecorations(tab.referenceDecorationIds, []);
  }
  tab.referenceDecorationIds = [];
}

// 在每个类、方法或函数声明行末尾以灰色文字展示可点击的已解析引用数，点击打开引用列表，悬停查看完整说明。
function renderReaderEditorReferenceCounts(tab, declarations) {
  if (!tab || !tab.model || !window.monaco?.Range) return;
  clearReaderEditorReferenceCounts(tab);
  if (!Array.isArray(declarations) || declarations.length === 0) return;
  const decorations = [];
  for (const declaration of declarations) {
    const lineNumber = Number(declaration.startRow) + 1;
    if (!Number.isFinite(lineNumber) || lineNumber < 1 || lineNumber > tab.model.getLineCount()) continue;
    const symbolName = declaration.name || '';
    const resolvedCount = Number(declaration.resolvedCount) || 0;
    const candidateCount = Number(declaration.candidateCount) || 0;
    const endColumn = tab.model.getLineMaxColumn(lineNumber);
    const startColumn = Math.max(1, endColumn - 1);
    decorations.push({
      range: new window.monaco.Range(lineNumber, startColumn, lineNumber, endColumn),
      options: {
        after: {
          content: `  ${tr('{0} 处引用', [resolvedCount])}`,
          inlineClassName: `reader-editor-ref-count reader-editor-ref-symbol-${declaration.symbolId}`,
        },
        hoverMessage: {
          value: tr(
            '{0}：已解析 {1} 处引用，可能候选 {2} 处；点击查看引用列表',
            [declaration.qualifiedName || symbolName, resolvedCount, candidateCount],
          ),
        },
        stickiness: window.monaco.editor.TrackedRangeStickiness.NeverGrowsWhenTypingAtEdges,
      },
    });
  }
  if (decorations.length > 0 && typeof tab.model.deltaDecorations === 'function') {
    tab.referenceDecorationIds = tab.model.deltaDecorations([], decorations);
  }
}

function createReaderDeclarationItem(declaration) {
  const item = document.createElement('button');
  item.type = 'button';
  item.className = 'reader-declaration-item';
  item.dataset.symbolId = String(declaration.symbolId);
  item.title = tr(
    '{0} · 已解析 {1} 处引用 · 可能候选 {2} 处；点击跳转，右键查找引用',
    [declaration.qualifiedName || declaration.name, declaration.resolvedCount, declaration.candidateCount],
  );
  const kind = document.createElement('span');
  kind.className = 'reader-declaration-kind';
  kind.textContent = getReaderDeclarationKindLabel(declaration.kind);
  const name = document.createElement('span');
  name.className = 'reader-declaration-name';
  name.textContent = declaration.name;
  const counts = document.createElement('span');
  counts.className = 'reader-declaration-counts';
  const resolved = document.createElement('span');
  resolved.className = 'reader-count-badge';
  resolved.textContent = tr('已解析 {0}', [declaration.resolvedCount]);
  counts.append(resolved);
  if (declaration.candidateCount > 0) {
    const candidate = document.createElement('span');
    candidate.className = 'reader-count-badge has-candidates';
    candidate.textContent = tr('候选 {0}', [declaration.candidateCount]);
    counts.append(candidate);
  }
  item.append(kind, name, counts);
  item.addEventListener('click', () => revealReaderPosition(declaration));
  item.addEventListener('contextmenu', (event) => {
    event.preventDefault();
    event.stopPropagation();
    openReaderSymbolMenu(event, declaration);
  });
  return item;
}

// 渲染当前文件声明列表与引用计数；未索引、扫描中或解析失败给出明确说明。
function renderReaderDeclarations() {
  readerDeclarations.replaceChildren();
  const state = readerIndexState;
  if (!state || !state.status) {
    renderReaderDeclarationsMessage(tr('打开已索引文件后显示声明与引用计数。'));
    return;
  }
  const syntax = state.status.syntaxStatus;
  if (syntax === 'scanning') {
    renderReaderDeclarationsMessage(tr('正在建立索引，完成后显示声明与引用计数…'));
    return;
  }
  if (syntax === 'empty' || syntax === 'evicted') {
    renderReaderDeclarationsMessage(tr('正在后台自动建立索引，完成后显示声明与引用计数…'));
    return;
  }
  if (readerIndexDeclarations.length === 0) {
    const file = state.file;
    if (!file) {
      renderReaderDeclarationsMessage(tr('该文件尚未纳入索引。'));
    } else if (file.parseStatus === 'unsupported') {
      renderReaderDeclarationsMessage(tr('当前语言未接入索引（首批支持 Java、JavaScript、Python），不显示引用计数。'));
    } else if (file.parseStatus === 'parse_error') {
      renderReaderDeclarationsMessage(tr('该文件解析失败，声明与引用计数不可用。'));
    } else {
      renderReaderDeclarationsMessage(tr('该文件没有可显示的类、方法或函数声明。'));
    }
    return;
  }
  readerDeclarations.append(...readerIndexDeclarations.map(createReaderDeclarationItem));
}

// 查询当前文件声明及计数；过期响应不会覆盖最新标签页内容。
async function loadReaderDeclarationsForTab(tab) {
  const token = ++readerDeclarationsToken;
  const space = activeSpace;
  if (!space) return;
  let result = null;
  try {
    result = await window.whyWeave.getIndexDeclarations({
      spaceDirectoryName: space.directoryName,
      repositoryIndex: tab.repositoryIndex,
      relativePath: tab.entry.path,
    });
  } catch {
    result = null;
  }
  if (token !== readerDeclarationsToken || activeSpace !== space || activeReaderTabKey !== tab.key) return;
  if (!result?.ok) {
    readerIndexDeclarations = [];
    readerDeclarationCount.textContent = '';
    clearReaderEditorReferenceCounts(tab);
    if (readerIndexState && readerIndexState.tabKey === tab.key) readerIndexState.file = null;
    renderReaderDeclarationsMessage(tr(result?.message || '读取声明索引失败。'));
    return;
  }
  readerIndexDeclarations = Array.isArray(result.declarations) ? result.declarations : [];
  if (readerIndexState && readerIndexState.tabKey === tab.key) {
    readerIndexState.file = result.file || null;
    if (result.indexStatus) {
      readerIndexState.status = result.indexStatus;
      renderReaderIndexStatusUI();
    }
  }
  readerDeclarationCount.textContent = tr('{0} 个', [readerIndexDeclarations.length]);
  renderReaderDeclarations();
  renderReaderEditorReferenceCounts(tab, readerIndexDeclarations);
}

// 查询当前标签页所属仓库的索引状态，并按状态加载声明列表或安排进度轮询。
async function refreshReaderIndexForActiveTab() {
  clearReaderIndexPoll();
  const token = ++readerIndexStatusToken;
  const space = activeSpace;
  const tab = getActiveReaderTab();
  if (!space || !tab) {
    resetReaderIndexPanel();
    return;
  }
  const tabKey = tab.key;
  const contextKey = `${space.directoryName}:${tab.repositoryIndex}`;
  const previousFile = readerIndexState && readerIndexState.tabKey === tabKey ? readerIndexState.file : null;
  let result = null;
  try {
    result = await window.whyWeave.getIndexStatus({
      spaceDirectoryName: space.directoryName,
      repositoryIndex: tab.repositoryIndex,
    });
  } catch {
    result = null;
  }
  if (token !== readerIndexStatusToken || activeSpace !== space || activeReaderTabKey !== tabKey) return;
  if (!result?.ok) {
    readerIndexState = {
      tabKey,
      contextKey,
      space,
      repositoryIndex: tab.repositoryIndex,
      relativePath: tab.entry.path,
      status: null,
      file: null,
    };
    readerIndexDeclarations = [];
    readerDeclarationCount.textContent = '';
    renderReaderIndexStatusUI();
    setReaderIndexNotice(tr(result?.message || '读取索引状态失败。'), true);
    renderReaderDeclarationsMessage(tr('无法读取索引状态。'));
    return;
  }
  const status = result.status || {};
  readerIndexState = {
    tabKey,
    contextKey,
    space,
    repositoryIndex: tab.repositoryIndex,
    relativePath: tab.entry.path,
    status,
    file: previousFile,
  };
  readerIndexDeclarations = [];
  readerDeclarationCount.textContent = '';
  renderReaderIndexStatusUI();
  if (status.syntaxStatus === 'scanning') {
    readerDeclarationsToken += 1;
    clearReaderEditorReferenceCounts(tab);
    renderReaderDeclarationsMessage(tr('正在建立索引，完成后显示声明与引用计数…'));
    scheduleReaderIndexPoll(space, tabKey, tab.repositoryIndex);
    return;
  }
  if (status.syntaxStatus === 'empty' || status.syntaxStatus === 'evicted') {
    readerDeclarationsToken += 1;
    clearReaderEditorReferenceCounts(tab);
    renderReaderDeclarationsMessage(tr('正在后台自动建立索引，完成后显示声明与引用计数…'));
    scheduleReaderIndexPoll(space, tabKey, tab.repositoryIndex);
    return;
  }
  await loadReaderDeclarationsForTab(tab);
}

// 请求取消当前仓库进行中的索引任务，并稍后刷新状态。
async function cancelReaderIndexForActiveTab() {
  const space = activeSpace;
  const tab = getActiveReaderTab();
  if (!space || !tab) return;
  const repositoryIndex = tab.repositoryIndex;
  readerIndexCancel.disabled = true;
  setReaderIndexNotice(tr('正在取消索引…'));
  let result = null;
  try {
    result = await window.whyWeave.cancelIndexing({
      spaceDirectoryName: space.directoryName,
      repositoryIndex,
    });
  } catch {
    result = null;
  }
  if (activeSpace !== space) return;
  if (!result?.ok) setReaderIndexNotice(tr(result?.message || '取消索引失败。'), true);
  setTimeout(() => {
    const current = getActiveReaderTab();
    if (activeSpace === space && current && current.repositoryIndex === repositoryIndex) {
      void refreshReaderIndexForActiveTab();
    }
  }, 120);
}

function openReaderSymbolMenu(event, declaration) {
  event.preventDefault();
  hideReaderTabMenu();
  hideReaderTreeMenu();
  readerSymbolMenuDeclaration = declaration;
  readerSymbolMenu.hidden = false;
  const rect = readerSymbolMenu.getBoundingClientRect();
  const left = Math.min(event.clientX, window.innerWidth - rect.width - 8);
  const top = Math.min(event.clientY, window.innerHeight - rect.height - 8);
  readerSymbolMenu.style.left = `${Math.max(8, left)}px`;
  readerSymbolMenu.style.top = `${Math.max(8, top)}px`;
}

function hideReaderSymbolMenu() {
  readerSymbolMenu.hidden = true;
  readerSymbolMenuDeclaration = null;
}

// 将编辑器中右键位置映射到包含该位置的最内层声明符号。
// 输入：event 右键事件；输出：声明对象或 null。
function findReaderDeclarationAtEditorEvent(event) {
  const editor = getActiveReaderEditor();
  if (!editor || typeof editor.getTargetAtClientPoint !== 'function') return null;
  let position = null;
  try {
    const target = editor.getTargetAtClientPoint(event.clientX, event.clientY);
    position = target?.position || null;
  } catch {
    position = null;
  }
  if (!position) return null;
  return findReaderDeclarationAtPosition(readerIndexDeclarations, position.lineNumber, position.column);
}

// 在当前 Monaco 模型中定位到声明的行列并居中显示。
// 输入：location { startRow, startColumn }；输出：无。
function revealReaderPosition(location) {
  const tab = getActiveReaderTab();
  if (!location || !tab) return;
  if (isMarkdownReaderTab(tab) && tab.mode === 'preview') {
    storeActiveReaderScroll();
    tab.mode = 'source';
    applyReaderPaneState(readerActivePane);
    scheduleNavigationStateSave();
  }
  const editor = getActiveReaderEditor();
  if (!editor || editor.getModel() !== tab.model) return;
  const row = Number(location.startRow) || 0;
  const col = Number(location.startColumn) || 0;
  const lineNumber = Math.min(Math.max(1, row + 1), tab.model.getLineCount());
  const maxColumn = tab.model.getLineMaxColumn(lineNumber);
  const column = Math.min(Math.max(1, col + 1), maxColumn);
  editor.setPosition({ lineNumber, column });
  editor.revealLineInCenter(lineNumber);
  editor.focus();
}

function formatReaderReferenceMeta(item) {
  const parts = [tr('行 {0}', [(Number(item.startRow) || 0) + 1])];
  if (item.role) parts.push(getReaderReferenceRoleLabel(item.role));
  if (item.method) parts.push(getReaderReferenceMethodLabel(item.method));
  return parts.join(' · ');
}

function createReaderReferenceButton(item, repositoryIndex) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'reader-reference-item';
  const pathLabel = document.createElement('span');
  pathLabel.className = 'reader-reference-path';
  pathLabel.textContent = item.filePath;
  pathLabel.title = item.filePath;
  const meta = document.createElement('span');
  meta.className = 'reader-reference-meta';
  meta.textContent = formatReaderReferenceMeta(item);
  button.append(pathLabel, meta);
  button.addEventListener('click', () => {
    void openReaderFile(
      repositoryIndex,
      { path: item.filePath, name: item.filePath.split('/').at(-1) },
      { startRow: item.startRow, startColumn: item.startColumn },
    );
  });
  return button;
}

function appendReaderReferenceGroup(container, title, items, repositoryIndex, emptyText = null) {
  const group = document.createElement('div');
  group.className = 'reader-reference-group';
  const heading = document.createElement('div');
  heading.className = 'reader-reference-group-title';
  heading.textContent = tr('{0}（{1}）', [title, items.length]);
  group.append(heading);
  if (items.length === 0) {
    if (emptyText) {
      const placeholder = document.createElement('p');
      placeholder.className = 'reader-index-placeholder';
      placeholder.textContent = emptyText;
      group.append(placeholder);
    }
  } else {
    const shown = items.slice(0, 100);
    group.append(...shown.map((item) => createReaderReferenceButton(item, repositoryIndex)));
    if (items.length > shown.length) {
      const note = document.createElement('p');
      note.className = 'reader-index-placeholder';
      note.textContent = tr('仅展示前 {0} 条，共 {1} 条。', [shown.length, items.length]);
      group.append(note);
    }
  }
  container.append(group);
}

function appendReaderCandidateGroup(container, items, repositoryIndex) {
  const group = document.createElement('div');
  group.className = 'reader-reference-group';
  const heading = document.createElement('div');
  heading.className = 'reader-reference-group-title';
  heading.textContent = tr('可能候选（{0}）', [items.length]);
  group.append(heading);
  if (items.length === 0) {
    const placeholder = document.createElement('p');
    placeholder.className = 'reader-index-placeholder';
    placeholder.textContent = tr('暂无可能候选');
    group.append(placeholder);
    container.append(group);
    return;
  }
  const shown = items.slice(0, 100);
  for (const item of shown) {
    const details = document.createElement('details');
    details.className = 'reader-candidate-item';
    const summary = document.createElement('summary');
    summary.textContent = `${item.filePath}:${(Number(item.startRow) || 0) + 1} · ${getReaderReferenceRoleLabel(item.role)}`;
    const reason = document.createElement('p');
    reason.className = 'reader-candidate-reason';
    const parts = [tr('解析状态：可能候选（{0}）', [item.status || 'ambiguous'])];
    if (item.method) parts.push(tr('解析方法：{0}', [getReaderReferenceMethodLabel(item.method)]));
    if (item.reason) parts.push(tr('原因：{0}', [tr(item.reason)]));
    reason.textContent = parts.join(' · ');
    const open = document.createElement('button');
    open.type = 'button';
    open.className = 'reader-reference-item';
    open.textContent = tr('打开位置');
    open.addEventListener('click', () => {
      void openReaderFile(
        repositoryIndex,
        { path: item.filePath, name: item.filePath.split('/').at(-1) },
        { startRow: item.startRow, startColumn: item.startColumn },
      );
    });
    details.append(summary, reason, open);
    group.append(details);
  }
  if (items.length > shown.length) {
    const note = document.createElement('p');
    note.className = 'reader-index-placeholder';
    note.textContent = tr('仅展示前 {0} 条，共 {1} 条。', [shown.length, items.length]);
    group.append(note);
  }
  container.append(group);
}

// 渲染符号引用分组：已解析、可能候选、未解析与不支持分别展示。
function renderReaderReferences(result, repositoryIndex) {
  readerReferences.replaceChildren();
  const symbol = result.symbol;
  const kindLabel = getReaderDeclarationKindLabel(symbol.kind);
  const resolved = Array.isArray(result.resolved) ? result.resolved : [];
  const candidates = Array.isArray(result.candidates) ? result.candidates : [];
  const unresolved = Array.isArray(result.unresolved) ? result.unresolved : [];
  const unsupported = Array.isArray(result.unsupported) ? result.unsupported : [];
  const metaParts = [
    `${kindLabel} ${symbol.qualifiedName || symbol.name}`,
    tr('已解析 {0}', [resolved.length]),
    tr('可能候选 {0}', [candidates.length]),
  ];
  if (unresolved.length > 0) metaParts.push(tr('未解析 {0}', [unresolved.length]));
  if (unsupported.length > 0) metaParts.push(tr('不支持 {0}', [unsupported.length]));
  readerReferencesSymbol.textContent = metaParts.join(' · ');
  appendReaderReferenceGroup(readerReferences, tr('已解析引用'), resolved, repositoryIndex, tr('暂无已解析引用'));
  appendReaderCandidateGroup(readerReferences, candidates, repositoryIndex);
  if (unresolved.length > 0) {
    appendReaderReferenceGroup(readerReferences, tr('未解析引用（同名但未绑定）'), unresolved, repositoryIndex);
  }
  if (unsupported.length > 0) {
    appendReaderReferenceGroup(readerReferences, tr('不支持引用（语言未接入）'), unsupported, repositoryIndex);
  }
}

// 为指定声明打开引用列表面板并查询已解析与候选引用位置。
async function openReaderReferencesForDeclaration(declaration) {
  const space = activeSpace;
  const tab = getActiveReaderTab();
  if (!space || !tab || !declaration) return;
  hideReaderSymbolMenu();
  const token = ++readerReferencesToken;
  const repositoryIndex = tab.repositoryIndex;
  readerIndexPanel.hidden = false;
  readerDeclarationsSection.hidden = true;
  readerReferencesSection.hidden = false;
  readerReferencesTitle.textContent = tr('引用');
  readerReferencesSymbol.textContent = `${getReaderDeclarationKindLabel(declaration.kind)} ${declaration.qualifiedName || declaration.name}`;
  const loading = document.createElement('p');
  loading.className = 'reader-index-placeholder';
  loading.textContent = tr('正在读取引用列表…');
  readerReferences.replaceChildren(loading);
  let result = null;
  try {
    result = await window.whyWeave.getIndexReferences({
      spaceDirectoryName: space.directoryName,
      repositoryIndex,
      symbolId: declaration.symbolId,
    });
  } catch {
    result = null;
  }
  if (
    token !== readerReferencesToken
    || activeSpace !== space
    || activeReaderTabKey !== tab.key
  ) return;
  if (!result?.ok) {
    const message = document.createElement('p');
    message.className = 'reader-index-placeholder';
    message.textContent = tr(result?.message || '读取引用列表失败。');
    readerReferences.replaceChildren(message);
    return;
  }
  if (result.status === 'empty' || result.status === 'evicted') {
    const message = document.createElement('p');
    message.className = 'reader-index-placeholder';
    message.textContent = tr('尚未建立索引或无可用索引，无法查看引用列表。');
    readerReferences.replaceChildren(message);
    return;
  }
  if (!result.symbol) {
    const message = document.createElement('p');
    message.className = 'reader-index-placeholder';
    message.textContent = result.status === 'scanning'
      ? tr('索引仍在建立中，该符号尚未完成索引。')
      : tr('未找到该符号的索引记录。');
    readerReferences.replaceChildren(message);
    return;
  }
  renderReaderReferences(result, repositoryIndex);
}

function resetReaderReferencesPanel() {
  readerReferencesToken += 1;
  readerReferences.replaceChildren();
  readerReferencesTitle.textContent = tr('引用');
  readerReferencesSymbol.textContent = '';
  readerReferencesSection.hidden = true;
  readerDeclarationsSection.hidden = false;
  readerIndexPanel.hidden = true;
}

// 清空并复位索引面板，停止轮询与过期请求。
function resetReaderIndexPanel() {
  clearReaderIndexPoll();
  clearReaderEditorReferenceCounts(getActiveReaderTab());
  readerIndexStatusToken += 1;
  readerDeclarationsToken += 1;
  readerReferencesToken += 1;
  readerIndexState = null;
  readerIndexDeclarations = [];
  readerDeclarationsSection.hidden = false;
  readerReferencesSection.hidden = true;
  readerIndexPanel.hidden = true;
  readerReferences.replaceChildren();
  readerReferencesTitle.textContent = tr('引用');
  readerReferencesSymbol.textContent = '';
  readerDeclarationCount.textContent = '';
  renderReaderIndexStatusUI();
  renderReaderDeclarationsMessage(tr('打开文件后显示声明与引用计数。'));
  hideReaderSymbolMenu();
}

function getReaderTabKey(repositoryIndex, relativePath) {
  return `${repositoryIndex}:${relativePath}`;
}

// 返回标签对应的文件键，用于文件树高亮与定位；标签键在分屏复制时保持唯一。
// 输入：tab 阅读器标签；输出：文件键字符串。
function getReaderTabFileKey(tab) {
  return tab?.fileKey || tab?.key || '';
}

// 为同一文件分配唯一标签键；首次打开使用文件键，分屏复制时追加递增后缀。
// 输入：fileKey 标签对应的文件键；输出：当前打开标签中唯一的标签键。
function allocateReaderTabKey(fileKey) {
  if (!openReaderTabs.some((tab) => tab.key === fileKey)) return fileKey;
  let candidate = '';
  do {
    readerTabCounter += 1;
    candidate = `${fileKey}#${readerTabCounter}`;
  } while (openReaderTabs.some((tab) => tab.key === candidate));
  return candidate;
}

// 返回标签所属阅读器窗格，缺失或非法时回退到最左侧窗格。
// 输入：tab 阅读器标签；输出：存在的窗格标识。
function getReaderTabPane(tab) {
  if (tab && readerPaneIds.includes(tab.pane)) return tab.pane;
  return readerPaneIds[0] || 'primary';
}

// 分配新的阅读器窗格标识，避免与当前存在的窗格重复。
// 输入：无；输出：新的窗格标识字符串。
function allocateReaderPaneId() {
  let candidate = '';
  do {
    readerPaneCounter += 1;
    candidate = `pane-${readerPaneCounter}`;
  } while (readerPaneViews[candidate]);
  return candidate;
}

// 为阅读器窗格绑定焦点、模式切换、标签滚动与 Markdown 预览事件。
// 输入：paneId 窗格标识，view 窗格视图对象；输出：无。
function bindReaderPaneView(paneId, view) {
  view.root.addEventListener('pointerdown', () => focusReaderPane(paneId));
  view.root.addEventListener('focusin', () => focusReaderPane(paneId));
  view.root.addEventListener('click', (event) => {
    if (!(event.target instanceof Element)) return;
    const modeButton = event.target.closest('[data-reader-mode]');
    if (modeButton && view.modeToggle.contains(modeButton)) {
      setReaderTabMode(modeButton.dataset.readerMode, paneId);
    }
  });
  view.tabs.addEventListener('scroll', hideReaderTabMenu);
  view.preview.addEventListener('scroll', () => {
    storeReaderPaneScroll(paneId);
    scheduleNavigationStateSave();
  });
  view.preview.addEventListener('click', (event) => {
    const link = event.target instanceof Element ? event.target.closest('a[href]') : null;
    if (!link) return;
    event.preventDefault();
    const href = link.getAttribute('href') || '';
    if (/^(?:https?:\/\/|mailto:)/i.test(href)) {
      void window.whyWeave?.openExternal?.(href);
    }
  });
}

// 动态创建一个阅读器窗格 DOM 视图并登记到窗格映射中。
// 输入：paneId 窗格标识；输出：包含窗格各子元素的视图对象。
function createReaderPaneView(paneId) {
  if (readerPaneViews[paneId]) return readerPaneViews[paneId];
  const root = document.createElement('section');
  root.className = 'reader-editor';
  root.id = paneId === 'primary' ? 'reader-pane-primary' : `reader-pane-${paneId}`;
  root.dataset.readerPane = paneId;
  root.setAttribute('aria-label', tr('代码阅读器'));
  root.hidden = true;

  const filebar = document.createElement('div');
  filebar.className = 'reader-filebar';
  const tabs = document.createElement('div');
  tabs.className = 'reader-tabs';
  tabs.setAttribute('role', 'tablist');
  tabs.setAttribute('aria-label', tr('已打开的文件'));
  const tools = document.createElement('div');
  tools.className = 'reader-filebar-tools';
  const modeToggle = document.createElement('div');
  modeToggle.className = 'reader-mode-toggle';
  modeToggle.setAttribute('role', 'tablist');
  modeToggle.setAttribute('aria-label', tr('Markdown 视图'));
  modeToggle.hidden = true;
  const previewButton = document.createElement('button');
  previewButton.type = 'button';
  previewButton.className = 'reader-mode-button active';
  previewButton.dataset.readerMode = 'preview';
  previewButton.setAttribute('role', 'tab');
  previewButton.setAttribute('aria-selected', 'true');
  previewButton.textContent = tr('预览');
  const sourceButton = document.createElement('button');
  sourceButton.type = 'button';
  sourceButton.className = 'reader-mode-button';
  sourceButton.dataset.readerMode = 'source';
  sourceButton.setAttribute('role', 'tab');
  sourceButton.setAttribute('aria-selected', 'false');
  sourceButton.textContent = tr('源码');
  modeToggle.append(previewButton, sourceButton);
  const readonlyBadge = document.createElement('span');
  readonlyBadge.className = 'reader-readonly-badge';
  readonlyBadge.textContent = tr('只读');
  tools.append(modeToggle, readonlyBadge);
  filebar.append(tabs, tools);

  const editorHost = document.createElement('div');
  editorHost.className = 'reader-editor-host';
  const preview = document.createElement('div');
  preview.className = 'reader-markdown-preview';
  preview.setAttribute('aria-label', tr('Markdown 预览'));
  preview.hidden = true;
  const empty = document.createElement('p');
  empty.className = 'reader-empty';
  empty.textContent = tr('从左侧选择一个文件开始阅读。');
  const statusbar = document.createElement('footer');
  statusbar.className = 'reader-statusbar';
  const statusPath = document.createElement('span');
  const statusMeta = document.createElement('span');
  statusbar.append(statusPath, statusMeta);
  root.append(filebar, editorHost, preview, empty, statusbar);
  readerPanesContainer.append(root);

  const view = {
    root,
    tabs,
    modeToggle,
    editorHost,
    preview,
    empty,
    statusPath,
    statusMeta,
    modeButtons: [previewButton, sourceButton],
  };
  readerPaneViews[paneId] = view;
  readerPaneTabKeys[paneId] = null;
  readerPaneEditors[paneId] = null;
  bindReaderPaneView(paneId, view);
  return view;
}

// 移除指定阅读器窗格，释放其 Monaco 编辑器与 DOM，但保留标签模型供调用方迁移或销毁。
// 输入：paneId 窗格标识；输出：无。
function removeReaderPane(paneId) {
  const view = readerPaneViews[paneId];
  if (!view) return;
  const editor = readerPaneEditors[paneId];
  if (editor) {
    try {
      editor.dispose();
    } catch {
      // 编辑器已释放时忽略重复释放错误。
    }
  }
  view.root.remove();
  delete readerPaneViews[paneId];
  delete readerPaneEditors[paneId];
  delete readerPaneTabKeys[paneId];
  const index = readerPaneIds.indexOf(paneId);
  if (index !== -1) readerPaneIds.splice(index, 1);
  if (readerTabMenuPane === paneId) readerTabMenuPane = null;
  if (readerActivePane === paneId) {
    readerActivePane = readerPaneIds[Math.min(index, readerPaneIds.length - 1)]
      || readerPaneIds[0]
      || 'primary';
  }
}

// 移除位于非空窗格左侧的空窗格，使关闭最左侧分屏后由右侧内容窗格直接顶上。
// 输入：无；输出：无。
function pruneLeadingEmptyReaderPanes() {
  while (readerPaneIds.length > 1) {
    const firstPane = readerPaneIds[0];
    if (openReaderTabs.some((tab) => getReaderTabPane(tab) === firstPane)) return;
    const hasContentPane = readerPaneIds
      .slice(1)
      .some((pane) => openReaderTabs.some((tab) => getReaderTabPane(tab) === pane));
    if (!hasContentPane) return;
    removeReaderPane(firstPane);
  }
}

// 校正阅读器窗格、标签归属与激活键，保证数组顺序、焦点窗格与分屏标志一致。
// 输入：无；输出：无。
function normalizeReaderPanes() {
  readerPaneIds = readerPaneIds.filter((pane) => readerPaneViews[pane]);
  if (readerPaneIds.length === 0) {
    if (!readerPaneViews.primary) createReaderPaneView('primary');
    readerPaneIds = ['primary'];
  }
  for (const pane of Object.keys(readerPaneViews)) {
    if (!readerPaneIds.includes(pane)) removeReaderPane(pane);
  }
  for (const tab of openReaderTabs) {
    if (!readerPaneIds.includes(tab.pane)) tab.pane = readerPaneIds[0];
  }
  pruneLeadingEmptyReaderPanes();
  for (const pane of readerPaneIds) {
    const key = readerPaneTabKeys[pane];
    const current = openReaderTabs.find(
      (tab) => tab.key === key && getReaderTabPane(tab) === pane,
    );
    if (!current) {
      const fallback = openReaderTabs.find((tab) => getReaderTabPane(tab) === pane);
      readerPaneTabKeys[pane] = fallback ? fallback.key : null;
    }
  }
  readerSplitEnabled = readerPaneIds.length > 1;
  if (!readerPaneIds.includes(readerActivePane)) readerActivePane = readerPaneIds[0];
}

// 按窗格顺序同步阅读器多窗格布局、标签栏、内容状态与焦点样式。
// 输入：无；输出：无。
function syncReaderPaneUi() {
  normalizeReaderPanes();
  for (const paneId of readerPaneIds) {
    const view = readerPaneViews[paneId];
    if (!view) continue;
    const index = readerPaneIds.indexOf(paneId);
    view.root.hidden = false;
    view.root.classList.toggle('is-first-pane', index === 0);
    view.root.dataset.paneIndex = String(index);
    view.root.style.order = String(index + 1);
  }
  renderReaderTabs();
  for (const paneId of readerPaneIds) applyReaderPaneState(paneId);
  syncReaderPaneFocusClasses();
  syncActiveReaderTabKey();
}

// 重建指定窗格的标签栏：仅显示属于该窗格的标签，并高亮该窗格当前激活标签。
// 输入：pane 窗格标识；输出：无。
function renderReaderPaneTabs(pane) {
  const view = readerPaneViews[pane];
  if (!view) return;
  const activeKey = readerPaneTabKeys[pane];
  const tabs = openReaderTabs
    .filter((tab) => getReaderTabPane(tab) === pane)
    .map((tab) => {
      const tabElement = document.createElement('div');
      tabElement.className = 'reader-tab';
      tabElement.classList.toggle('active', tab.key === activeKey);

      const label = document.createElement('button');
      label.type = 'button';
      label.className = 'reader-tab-label';
      label.textContent = tab.entry.name;
      label.title = tab.entry.path;
      label.setAttribute('role', 'tab');
      label.setAttribute('aria-selected', String(tab.key === activeKey));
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
  view.tabs.replaceChildren(...tabs);
  view.tabs.querySelector('.reader-tab.active')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}

// 重建当前全部阅读器窗格的标签栏。
// 输入：无；输出：无。
function renderReaderTabs() {
  for (const pane of readerPaneIds) renderReaderPaneTabs(pane);
}

function updateReaderActiveRow() {
  document.querySelectorAll('.reader-tree-row.active').forEach((item) => item.classList.remove('active'));
  const activeTab = openReaderTabs.find((item) => item.key === activeReaderTabKey);
  if (!activeTab) return;
  const fileKey = getReaderTabFileKey(activeTab);
  const row = [...document.querySelectorAll('.reader-tree-file')]
    .find((item) => item.dataset.readerKey === fileKey);
  if (row) row.classList.add('active');
}

// 获取指定 Markdown 标签的预览 HTML，无共享渲染模块时回退为纯文本。
// 输入：tab 阅读器标签；输出：预览 HTML 字符串。
function getReaderMarkdownHtml(tab) {
  if (typeof tab.previewHtml === 'string') return tab.previewHtml;
  const source = tab.model ? tab.model.getValue() : '';
  if (window.WhyWeaveMarkdown?.render) {
    tab.previewHtml = window.WhyWeaveMarkdown.render(source, { language: activeLanguage });
    return tab.previewHtml;
  }
  const pre = document.createElement('pre');
  pre.textContent = source;
  return pre.outerHTML;
}

// 同步全部阅读器窗格的焦点样式，突出当前接收打开文件操作的窗格。
// 输入：无；输出：无。
function syncReaderPaneFocusClasses() {
  for (const pane of readerPaneIds) {
    const view = readerPaneViews[pane];
    if (!view) continue;
    view.root.classList.toggle('is-focused', pane === readerActivePane);
  }
}

// 按窗格激活标签的模式显示 Monaco 源码或 Markdown 预览，同步标签、空状态与滚动位置。
// 输入：pane 窗格标识；输出：无。
function applyReaderPaneState(pane) {
  const view = readerPaneViews[pane];
  if (!view) return;
  const paneIndex = readerPaneIds.indexOf(pane);
  view.root.hidden = paneIndex === -1;
  view.root.classList.toggle('is-focused', pane === readerActivePane && paneIndex !== -1);
  const tab = getReaderPaneActiveTab(pane);
  const editor = readerPaneEditors[pane] || null;
  if (!tab) {
    if (editor && editor.getModel()) editor.setModel(null);
    view.preview.hidden = true;
    view.preview.replaceChildren();
    view.preview.dataset.tabKey = '';
    view.editorHost.hidden = false;
    view.modeToggle.hidden = true;
    view.modeButtons.forEach((button) => {
      const active = button.dataset.readerMode === 'preview';
      button.classList.toggle('active', active);
      button.setAttribute('aria-selected', String(active));
    });
    view.empty.textContent = paneIndex > 0
      ? tr('从左侧选择一个文件或标签页在此分屏阅读。')
      : tr('从左侧选择一个文件开始阅读。');
    view.empty.hidden = false;
    view.statusPath.textContent = '';
    view.statusMeta.textContent = '';
    return;
  }
  const markdown = isMarkdownReaderTab(tab);
  const mode = markdown ? tab.mode : 'source';
  const showPreview = Boolean(markdown && mode === 'preview');
  view.empty.hidden = true;
  view.statusPath.textContent = `${tab.repositoryName} / ${tab.entry.path}`;
  view.statusMeta.textContent = tr('{0} · 只读', [formatFileSize(tab.size)]);
  view.modeToggle.hidden = !markdown;
  view.modeButtons.forEach((button) => {
    const active = button.dataset.readerMode === mode;
    button.classList.toggle('active', active);
    button.setAttribute('aria-selected', String(active));
  });
  if (editor && editor.getModel() !== tab.model) editor.setModel(tab.model);
  if (showPreview) {
    if (view.preview.dataset.tabKey !== tab.key) {
      view.preview.innerHTML = getReaderMarkdownHtml(tab);
      view.preview.dataset.tabKey = tab.key;
    }
    view.editorHost.hidden = true;
    view.preview.hidden = false;
    view.preview.scrollTop = Math.max(0, Number(tab.previewScrollTop) || 0);
    return;
  }
  view.preview.hidden = true;
  view.editorHost.hidden = false;
  if (editor && editor.getModel() === tab.model) {
    editor.layout();
    applyReaderScrollPosition({ scrollTop: tab.scrollTop, scrollLeft: tab.scrollLeft }, pane);
  }
}

// 切换指定窗格 Markdown 标签的预览与只读源码模式，并保存切换前的滚动位置。
// 输入：mode 'preview' 或 'source'，pane 窗格标识；输出：无。
function setReaderTabMode(mode, pane = readerActivePane) {
  if (pane !== readerActivePane) focusReaderPane(pane);
  const tab = getReaderPaneActiveTab(pane);
  if (!tab || !isMarkdownReaderTab(tab)) return;
  const nextMode = mode === 'preview' ? 'preview' : 'source';
  if (tab.mode === nextMode) return;
  storeReaderPaneScroll(pane);
  tab.mode = nextMode;
  applyReaderPaneState(pane);
  scheduleNavigationStateSave();
}

// 显式打开仓库以刷新 LRU 并在需要时触发重校验/淘汰重建，完成后刷新当前标签索引面板。
async function openReaderRepositoryForTab(tab, space) {
  if (!tab || !space) return;
  try {
    await window.whyWeave.openIndexRepository({
      spaceDirectoryName: space.directoryName,
      repositoryIndex: tab.repositoryIndex,
    });
  } catch {
    return;
  }
  if (activeSpace !== space || activeReaderTabKey !== tab.key) return;
  void refreshReaderIndexForActiveTab();
}

// 在焦点窗格或激活标签变化后刷新文件树高亮、定位按钮、菜单与索引面板。
// 输入：无；输出：无。
function refreshReaderActiveTabContext() {
  hideReaderTabMenu();
  hideReaderSymbolMenu();
  hideReaderTreeMenu();
  updateReaderActiveRow();
  syncReaderPaneFocusClasses();
  updateReaderRevealButton();
  resetReaderReferencesPanel();
  const tab = getActiveReaderTab();
  if (tab) {
    void refreshReaderIndexForActiveTab();
    void openReaderRepositoryForTab(tab, activeSpace);
  } else {
    resetReaderIndexPanel();
  }
  scheduleNavigationStateSave();
}

// 聚焦指定阅读器窗格，保存原窗格滚动位置并切换索引、定位与文件树高亮上下文。
// 输入：pane 窗格标识；输出：无。
function focusReaderPane(pane) {
  if (pane === readerActivePane || !readerPaneIds.includes(pane) || !readerPaneViews[pane]) return;
  storeActiveReaderScroll();
  readerActivePane = pane;
  syncActiveReaderTabKey();
  refreshReaderActiveTabContext();
}

// 切换到指定阅读器标签，自动聚焦其所属窗格、保存并恢复滚动位置，同时刷新索引面板。
// 输入：key 标签键；输出：无。
function activateReaderTab(key) {
  const tab = openReaderTabs.find((item) => item.key === key);
  if (!tab) return;
  const pane = getReaderTabPane(tab);
  if (!readerPaneIds.includes(tab.pane)) tab.pane = pane;
  const previousPane = readerActivePane;
  if (previousPane !== pane) storeActiveReaderScroll();
  const previousKey = readerPaneTabKeys[pane];
  if (previousKey && previousKey !== key) storeReaderPaneScroll(pane);
  readerPaneTabKeys[pane] = key;
  readerActivePane = pane;
  syncActiveReaderTabKey();
  syncReaderPaneUi();
  refreshReaderActiveTabContext();
}

// 释放已从 openReaderTabs 移除标签的 Monaco 模型，仍被其他分屏标签共享的模型保持存活。
// 输入：tabs 已移除的标签数组；输出：无。
function disposeReaderTabModels(tabs) {
  const models = new Set(tabs.map((tab) => tab?.model).filter(Boolean));
  for (const model of models) {
    if (openReaderTabs.some((tab) => tab.model === model)) continue;
    model.dispose();
  }
}

// 关闭单个标签；优先激活同窗格相邻标签，关闭窗格内最后一个标签时移除该窗格并让右侧窗格顶上。
// 输入：key 标签键；输出：无。
function closeReaderTab(key) {
  const index = openReaderTabs.findIndex((tab) => tab.key === key);
  if (index === -1) return;
  const tab = openReaderTabs[index];
  const pane = getReaderTabPane(tab);
  const paneTabs = openReaderTabs.filter((item) => getReaderTabPane(item) === pane);
  const tabIndexInPane = paneTabs.indexOf(tab);
  openReaderTabs.splice(index, 1);
  disposeReaderTabModels([tab]);
  if (readerPaneTabKeys[pane] === key) {
    const next = paneTabs[tabIndexInPane + 1] || paneTabs[tabIndexInPane - 1] || null;
    readerPaneTabKeys[pane] = next ? next.key : null;
  }
  if (paneTabs.length <= 1 && readerPaneIds.length > 1) {
    removeReaderPane(pane);
  } else if (openReaderTabs.length === 0) {
    readerPaneTabKeys[pane] = null;
    readerSplitEnabled = false;
    readerActivePane = pane;
  }
  syncActiveReaderTabKey();
  syncReaderPaneUi();
  refreshReaderActiveTabContext();
  requestAnimationFrame(() => {
    for (const paneId of readerPaneIds) readerPaneEditors[paneId]?.layout();
  });
}

// 关闭同一窗格内的其他标签，保留指定标签并激活其所在窗格。
// 输入：key 保留标签键；输出：无。
function closeOtherReaderTabs(key) {
  const keep = openReaderTabs.find((tab) => tab.key === key);
  if (!keep) return;
  const pane = getReaderTabPane(keep);
  const closing = openReaderTabs.filter((tab) => tab !== keep && getReaderTabPane(tab) === pane);
  openReaderTabs = openReaderTabs.filter((tab) => tab === keep || getReaderTabPane(tab) !== pane);
  disposeReaderTabModels(closing);
  readerPaneTabKeys[pane] = keep.key;
  activateReaderTab(keep.key);
  hideReaderTabMenu();
}

// 将阅读器收敛为单个空窗格，移除多余窗格并释放对应编辑器。
// 输入：无；输出：无。
function resetReaderPanesToSingle() {
  let keepPane = readerPaneIds.find((pane) => readerPaneViews[pane]) || null;
  if (!keepPane) {
    if (!readerPaneViews.primary) createReaderPaneView('primary');
    keepPane = 'primary';
  }
  for (const pane of [...readerPaneIds]) {
    if (pane !== keepPane) removeReaderPane(pane);
  }
  for (const pane of Object.keys(readerPaneViews)) {
    if (pane !== keepPane) removeReaderPane(pane);
  }
  readerPaneIds = [keepPane];
  readerPaneTabKeys = { [keepPane]: null };
  readerActivePane = keepPane;
  readerSplitEnabled = false;
}

// 关闭所有窗格的全部标签，移除多余窗格并回到单窗格空状态。
// 输入：无；输出：无。
function closeAllReaderTabs() {
  const closing = openReaderTabs;
  openReaderTabs = [];
  disposeReaderTabModels(closing);
  resetReaderPanesToSingle();
  syncActiveReaderTabKey();
  syncReaderPaneUi();
  refreshReaderActiveTabContext();
  hideReaderTabMenu();
}

// 参考 VS Code 向右分屏：在目标标签所在窗格右侧插入新窗格，并把该标签复制到新窗格中显示。
// 输入：key 触发分屏的阅读器标签键；输出：Promise，无返回值。
async function splitReaderTabRight(key) {
  hideReaderTabMenu();
  const tab = openReaderTabs.find((item) => item.key === key);
  if (!tab) return;
  const sourcePane = getReaderTabPane(tab);
  const sourceIndex = readerPaneIds.indexOf(sourcePane);
  if (sourceIndex === -1) return;
  const space = activeSpace;
  const requestToken = readerRequestToken;
  const newPaneId = allocateReaderPaneId();
  createReaderPaneView(newPaneId);
  readerPaneIds.splice(sourceIndex + 1, 0, newPaneId);
  readerSplitEnabled = true;
  await ensureReaderPaneEditor(newPaneId);
  if (
    activeSpace !== space
    || readerRequestToken !== requestToken
    || !openReaderTabs.includes(tab)
    || !readerPaneViews[newPaneId]
    || !readerPaneIds.includes(sourcePane)
  ) {
    if (readerPaneViews[newPaneId]) removeReaderPane(newPaneId);
    syncActiveReaderTabKey();
    syncReaderPaneUi();
    return;
  }
  storeReaderPaneScroll(sourcePane);
  const fileKey = getReaderTabFileKey(tab);
  const duplicate = {
    key: allocateReaderTabKey(fileKey),
    fileKey,
    entry: tab.entry,
    model: tab.model,
    size: tab.size,
    repositoryIndex: tab.repositoryIndex,
    repositoryName: tab.repositoryName,
    mode: tab.mode,
    pane: newPaneId,
    scrollTop: tab.scrollTop,
    scrollLeft: tab.scrollLeft,
    previewScrollTop: tab.previewScrollTop,
    previewHtml: tab.previewHtml,
  };
  openReaderTabs.push(duplicate);
  readerPaneTabKeys[newPaneId] = duplicate.key;
  readerActivePane = newPaneId;
  readerSplitEnabled = true;
  syncActiveReaderTabKey();
  syncReaderPaneUi();
  refreshReaderActiveTabContext();
  requestAnimationFrame(() => {
    for (const paneId of readerPaneIds) readerPaneEditors[paneId]?.layout();
  });
}

// 关闭阅读器全部多分屏：把所有标签合并回最左侧窗格并合并同文件重复标签，保留当前焦点窗格的激活文件。
// 输入：无；输出：无。
function disableReaderSplit() {
  if (readerPaneIds.length <= 1) {
    readerSplitEnabled = false;
    return;
  }
  for (const paneId of readerPaneIds) storeReaderPaneScroll(paneId);
  const focusPaneKey = readerPaneTabKeys[readerActivePane] || null;
  const keepPane = readerPaneIds[0];
  const keepPaneKey = readerPaneTabKeys[keepPane] || null;
  const nextKey = focusPaneKey || keepPaneKey;
  const keptByFile = new Map();
  const keptTabs = [];
  const dropping = [];
  for (const tab of openReaderTabs) {
    const fileKey = getReaderTabFileKey(tab);
    const existing = keptByFile.get(fileKey);
    if (!existing) {
      keptByFile.set(fileKey, tab);
      keptTabs.push(tab);
      continue;
    }
    if (tab.key === nextKey) {
      const index = keptTabs.indexOf(existing);
      if (index !== -1) keptTabs[index] = tab;
      keptByFile.set(fileKey, tab);
      dropping.push(existing);
    } else {
      dropping.push(tab);
    }
  }
  openReaderTabs = keptTabs;
  for (const tab of openReaderTabs) tab.pane = keepPane;
  disposeReaderTabModels(dropping);
  for (const paneId of [...readerPaneIds]) {
    if (paneId !== keepPane) removeReaderPane(paneId);
  }
  readerPaneIds = [keepPane];
  readerPaneTabKeys = {
    [keepPane]: nextKey && openReaderTabs.some((tab) => tab.key === nextKey) ? nextKey : null,
  };
  readerActivePane = keepPane;
  readerSplitEnabled = false;
  syncActiveReaderTabKey();
  syncReaderPaneUi();
  refreshReaderActiveTabContext();
  requestAnimationFrame(() => readerPaneEditors[keepPane]?.layout());
}

// 打开阅读器标签右键菜单，任意非空窗格都可通过“向右分屏”把当前标签复制到右侧新窗格。
// 输入：event contextmenu 事件，key 标签键（可为空），paneOverride 可选窗格标识；输出：无。
function openReaderTabMenu(event, key, paneOverride = null) {
  event.preventDefault();
  hideReaderTreeMenu();
  hideReaderSymbolMenu();
  const tab = key ? openReaderTabs.find((item) => item.key === key) : null;
  const pane = paneOverride || (tab ? getReaderTabPane(tab) : null);
  if (!pane || !readerPaneViews[pane]) return;
  readerTabMenuKey = tab ? tab.key : null;
  readerTabMenuPane = pane;
  const paneTabCount = openReaderTabs.filter((item) => getReaderTabPane(item) === pane).length;
  readerTabMenu.querySelector('[data-tab-action="split-right"]').disabled = !tab;
  readerTabMenu.querySelector('[data-tab-action="unsplit"]').disabled = readerPaneIds.length < 2;
  readerTabMenu.querySelector('[data-tab-action="close-others"]').disabled = !tab || paneTabCount <= 1;
  readerTabMenu.hidden = false;
  const rect = readerTabMenu.getBoundingClientRect();
  const left = Math.min(event.clientX, window.innerWidth - rect.width - 8);
  const top = Math.min(event.clientY, window.innerHeight - rect.height - 8);
  readerTabMenu.style.left = `${Math.max(8, left)}px`;
  readerTabMenu.style.top = `${Math.max(8, top)}px`;
}

// 在指定窗格的空白区域或编辑器内打开右键菜单，菜单目标为该窗格的激活标签。
// 输入：event contextmenu 事件，paneId 窗格标识；输出：无。
function openReaderPaneMenu(event, paneId) {
  if (!readerPaneViews[paneId]) return;
  const tab = getReaderPaneActiveTab(paneId);
  openReaderTabMenu(event, tab ? tab.key : null, paneId);
}

function hideReaderTabMenu() {
  readerTabMenu.hidden = true;
  readerTabMenuKey = null;
  readerTabMenuPane = null;
}

// 将仓库相对路径拼接到仓库根目录，生成当前平台格式的绝对路径。
// 输入：repositoryIndex 仓库索引与 relativePath 仓库内相对路径；输出：绝对路径或空字符串。
function getReaderAbsolutePath(repositoryIndex, relativePath) {
  const repository = activeSpace?.repositories?.[repositoryIndex];
  if (!repository || typeof repository.path !== 'string' || !repository.path) return '';
  const root = repository.path;
  if (!relativePath) return root;
  const separator = window.whyWeave?.platform === 'win32' ? '\\' : '/';
  const trimmedRoot = root.length > 1 ? root.replace(/[\\/]+$/, '') : root;
  const prefix = trimmedRoot.endsWith(separator) ? trimmedRoot : `${trimmedRoot}${separator}`;
  return `${prefix}${relativePath.split('/').join(separator)}`;
}

// 提取文件树节点的实际名称，仓库根节点使用仓库目录名。
// 输入：repositoryIndex 仓库索引与 relativePath 仓库内相对路径；输出：节点名称。
function getReaderTreeEntryName(repositoryIndex, relativePath) {
  if (relativePath) return relativePath.split('/').at(-1) || relativePath;
  const root = activeSpace?.repositories?.[repositoryIndex]?.path || '';
  return root.replace(/[\\/]+$/, '').split(/[\\/]/).at(-1) || root;
}

// 在右键位置打开文件树菜单，并隐藏其他阅读器菜单。
// 输入：event 右键事件与 target { repositoryIndex, relativePath, absolutePath, name }；输出：无。
function openReaderTreeMenu(event, target) {
  event.preventDefault();
  hideReaderTabMenu();
  hideReaderSymbolMenu();
  readerTreeMenuTarget = target;
  readerTreeMenu.hidden = false;
  const rect = readerTreeMenu.getBoundingClientRect();
  const left = Math.min(event.clientX, window.innerWidth - rect.width - 8);
  const top = Math.min(event.clientY, window.innerHeight - rect.height - 8);
  readerTreeMenu.style.left = `${Math.max(8, left)}px`;
  readerTreeMenu.style.top = `${Math.max(8, top)}px`;
}

function hideReaderTreeMenu() {
  readerTreeMenu.hidden = true;
  readerTreeMenuTarget = null;
}

// 根据菜单动作拷贝名称或绝对路径，或请求主进程在文件管理器中打开目标文件夹。
// 输入：action 菜单动作标识；输出：Promise。
async function handleReaderTreeMenuAction(action) {
  const target = readerTreeMenuTarget;
  if (!target) return;
  hideReaderTreeMenu();
  if (action === 'open-folder') {
    let result;
    try {
      result = await window.whyWeave.openReaderInFolder({
        spaceDirectoryName: activeSpace?.directoryName,
        repositoryIndex: target.repositoryIndex,
        relativePath: target.relativePath,
      });
    } catch {
      result = { ok: false, message: '无法打开文件夹。' };
    }
    if (!result?.ok) showReaderTreeStatus(result?.message || '无法打开文件夹。');
    else showReaderTreeStatus('');
    return;
  }
  const text = action === 'copy-path' ? target.absolutePath : target.name;
  const successMessage = action === 'copy-path' ? '已复制文件路径。' : '已复制文件名。';
  try {
    const result = await window.whyWeave.copyText(text);
    if (!result?.ok) throw new Error(result?.message || '');
    showReaderTreeStatus(successMessage, { success: true });
    readerTreeStatusTimer = setTimeout(() => showReaderTreeStatus(''), 2000);
  } catch (error) {
    showReaderTreeStatus(error?.message || '复制失败，请重试。');
  }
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

  const fileKey = getReaderTabFileKey(tab);
  const fileRow = expanded && [...readerTree.querySelectorAll('.reader-tree-file')]
    .find((item) => item.dataset.readerKey === fileKey);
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

// 重置阅读器：释放全部标签模型、清空全部窗格并收起分屏，用于切换项目空间。
// 输入：无；输出：无。
function resetReader() {
  readerRequestToken += 1;
  clearReaderTreeRefreshQueue();
  hideReaderTabMenu();
  hideReaderSymbolMenu();
  hideReaderTreeMenu();
  const closing = openReaderTabs;
  openReaderTabs = [];
  disposeReaderTabModels(closing);
  resetReaderPanesToSingle();
  syncActiveReaderTabKey();
  syncReaderPaneUi();
  updateReaderRevealButton();
  readerTree.replaceChildren();
  showReaderTreeStatus('');
  resetReaderIndexPanel();
}

// 读取文件并作为新标签在当前焦点窗格打开；已打开文件直接激活其窗格，可选定位到指定行列。
// 输入：repositoryIndex 仓库索引、entry 文件项、location 可选 { startRow, startColumn }；输出：标签对象或 null。
async function openReaderFile(repositoryIndex, entry, location = null) {
  const space = activeSpace;
  if (!space) return null;
  const key = getReaderTabKey(repositoryIndex, entry.path);
  const targetPane = readerPaneIds.includes(readerActivePane)
    ? readerActivePane
    : (readerPaneIds[0] || 'primary');
  const existing = openReaderTabs.find(
    (tab) => getReaderTabFileKey(tab) === key && getReaderTabPane(tab) === targetPane,
  ) || openReaderTabs.find((tab) => tab.key === key);
  if (existing) {
    activateReaderTab(existing.key);
    revealReaderPosition(location);
    return existing;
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
    return null;
  }
  if (token !== readerRequestToken || activeSpace !== space) return null;
  if (!result?.ok) {
    showReaderTreeStatus(result?.message || '无法打开文件。');
    return null;
  }

  try {
    await ensureReaderPaneEditor(targetPane);
    if (token !== readerRequestToken || activeSpace !== space) return null;
    if (!readerPaneIds.includes(targetPane)) return null;
    const model = window.monaco.editor.createModel(result.content, getReaderLanguage(entry.path));
    const tab = {
      key: allocateReaderTabKey(key),
      fileKey: key,
      entry,
      model,
      size: result.size,
      repositoryIndex,
      repositoryName: getRepositoryName(space.repositories[repositoryIndex].path),
      mode: isMarkdownReaderPath(entry.path) ? 'preview' : 'source',
      pane: targetPane,
      scrollTop: 0,
      scrollLeft: 0,
      previewScrollTop: 0,
    };
    openReaderTabs.push(tab);
    activateReaderTab(tab.key);
    revealReaderPosition(location);
    return tab;
  } catch {
    showReaderTreeStatus('代码阅读器加载失败，请重试。');
    return null;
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

// 把后端返回的 Git 状态应用到文件或目录行，按当前界面语言设置悬停标题并先清除旧状态类名。
function applyReaderGitStatus(row, relativePath, gitStatus, isDirectory = false) {
  for (const status of Object.keys(READER_GIT_STATUS_LABELS)) {
    row.classList.remove(`git-status-${status}`);
  }
  delete row.dataset.gitStatusNote;
  const label = READER_GIT_STATUS_LABELS[gitStatus];
  if (!label) {
    row.title = relativePath;
    return;
  }
  const localizedLabel = tr(label);
  row.classList.add(`git-status-${gitStatus}`);
  const note = isDirectory
    ? tr('目录包含 Git 变更：{0}', [localizedLabel])
    : tr('Git 状态：{0}', [localizedLabel]);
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
  row.dataset.repositoryIndex = String(repositoryIndex);
  row.dataset.treePath = entry.path;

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
  loading.textContent = tr('正在读取…');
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
    empty.textContent = tr('空目录');
    children.replaceChildren(empty);
    return;
  }
  children.replaceChildren(...result.entries.map((entry) => (
    entry.type === 'directory'
      ? createReaderDirectoryEntry(repositoryIndex, entry)
      : createReaderFileEntry(repositoryIndex, entry)
  )));
}

// 计算文件树直接子项的稳定键，用于刷新目录时区分目录分支与文件行。
// 输入：element 行或分支元素；输出：键字符串或 null。
function getReaderEntryKey(element) {
  if (element.classList.contains('reader-tree-branch')) {
    const row = element.querySelector(':scope > .reader-tree-row');
    const pathValue = row?.dataset.chainStart || row?.dataset.treePath || '';
    return `directory:${pathValue}`;
  }
  if (element.classList.contains('reader-tree-file')) {
    return `file:${element.dataset.treePath || ''}`;
  }
  return null;
}

// 串行调度目录刷新，避免自动刷新、手动刷新与聚焦刷新并发合并同一目录产生重复节点。
// 输入：row 目录行、children 子项容器、repositoryIndex 仓库索引、relativePath 目录路径；输出：Promise<boolean> 是否成功。
function reloadReaderDirectory(row, children, repositoryIndex, relativePath) {
  const task = readerTreeReloadChain.then(
    () => performReaderDirectoryReload(row, children, repositoryIndex, relativePath),
    () => performReaderDirectoryReload(row, children, repositoryIndex, relativePath),
  );
  readerTreeReloadChain = task.catch(() => {});
  return task;
}

// 重新读取指定目录并原地合并子项：复用未变化节点以保留展开状态、选中态和事件监听。
// 输入：row 目录行、children 子项容器、repositoryIndex 仓库索引、relativePath 目录路径；输出：Promise<boolean> 是否成功。
async function performReaderDirectoryReload(row, children, repositoryIndex, relativePath) {
  const space = activeSpace;
  if (!space || !row?.isConnected || !children) return false;
  let result;
  try {
    result = await window.whyWeave.listDirectory({
      spaceDirectoryName: space.directoryName,
      repositoryIndex,
      relativePath,
    });
  } catch {
    result = { ok: false };
  }
  if (activeSpace !== space || !row.isConnected) return false;
  if (!result?.ok) return false;

  const existing = new Map();
  for (const child of [...children.children]) {
    const key = getReaderEntryKey(child);
    if (key) existing.set(key, child);
  }
  const ordered = [];
  for (const entry of result.entries) {
    const key = `${entry.type === 'directory' ? 'directory' : 'file'}:${entry.path}`;
    let element = existing.get(key);
    if (element) {
      if (entry.type === 'directory') {
        const existingRow = element.querySelector(':scope > .reader-tree-row');
        if (existingRow) {
          applyReaderGitStatus(
            existingRow,
            existingRow.dataset.treePath || entry.path,
            entry.gitStatus,
            true,
          );
        }
      } else {
        applyReaderGitStatus(element, entry.path, entry.gitStatus, false);
      }
      existing.delete(key);
    } else {
      element = entry.type === 'directory'
        ? createReaderDirectoryEntry(repositoryIndex, entry)
        : createReaderFileEntry(repositoryIndex, entry);
    }
    ordered.push(element);
  }
  for (const stale of existing.values()) stale.remove();
  for (const placeholder of [...children.children]) {
    if (placeholder.classList.contains('reader-tree-loading')) placeholder.remove();
  }
  if (ordered.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'reader-tree-loading';
    empty.textContent = tr('空目录');
    children.replaceChildren(empty);
  } else {
    ordered.forEach((element, index) => {
      if (children.children[index] !== element) {
        children.insertBefore(element, children.children[index] || null);
      }
    });
  }
  children.dataset.loaded = 'true';
  updateReaderActiveRow();
  return true;
}

// 收集指定仓库中已加载的目录行；传入 paths 时选择每条变更路径最深的已加载目录，
// 并在目录自身变化时补充其最近的已加载祖先目录，最后按层级从浅到深排序。
// 输入：repositoryIndex 仓库索引、paths 可选的变更路径集合；输出：已加载目录行数组。
function collectLoadedReaderDirectoryRows(repositoryIndex, paths = null) {
  const pathList = paths ? [...paths] : null;
  const rows = [];
  for (const row of readerTree.querySelectorAll('.reader-tree-row')) {
    if (row.dataset.repositoryIndex !== String(repositoryIndex)) continue;
    if (row.classList.contains('reader-tree-file')) continue;
    const children = row.nextElementSibling;
    if (!children?.classList?.contains('reader-tree-children')) continue;
    if (children.dataset.loaded !== 'true') continue;
    rows.push(row);
  }
  const selected = new Set();
  if (!pathList) {
    for (const row of rows) selected.add(row);
  } else {
    for (const path of pathList) {
      let deepest = null;
      let deepestLength = -1;
      for (const row of rows) {
        const treePath = row.dataset.treePath || '';
        if (treePath && path !== treePath && !path.startsWith(`${treePath}/`)) continue;
        if (treePath.length > deepestLength) {
          deepest = row;
          deepestLength = treePath.length;
        }
      }
      if (!deepest) continue;
      selected.add(deepest);
      const treePath = deepest.dataset.treePath || '';
      if (!treePath || path !== treePath) continue;
      let ancestor = null;
      let ancestorLength = -1;
      for (const row of rows) {
        if (row === deepest) continue;
        const candidate = row.dataset.treePath || '';
        if (candidate && !treePath.startsWith(`${candidate}/`)) continue;
        if (candidate.length > ancestorLength) {
          ancestor = row;
          ancestorLength = candidate.length;
        }
      }
      if (ancestor) selected.add(ancestor);
    }
  }
  return [...selected].sort((left, right) => (
    String(left.dataset.treePath || '').length - String(right.dataset.treePath || '').length
  ));
}

// 清空尚未执行的自动刷新队列与定时器，避免切换空间后刷新旧文件树。
// 输入：无；输出：无。
function clearReaderTreeRefreshQueue() {
  if (readerTreeRefreshTimer !== null) {
    clearTimeout(readerTreeRefreshTimer);
    readerTreeRefreshTimer = null;
  }
  pendingReaderTreeChanges.clear();
}

// 执行已排队的文件变化刷新，逐个重载受影响的已加载目录。
// 输入：无；输出：Promise。
async function flushReaderTreeRefresh() {
  if (pendingReaderTreeChanges.size === 0) return;
  const groups = [...pendingReaderTreeChanges.entries()];
  pendingReaderTreeChanges.clear();
  const space = activeSpace;
  if (!space || spaceView.hidden) return;
  for (const [repositoryIndex, paths] of groups) {
    const rows = collectLoadedReaderDirectoryRows(repositoryIndex, paths);
    for (const row of rows) {
      const children = row.nextElementSibling;
      await reloadReaderDirectory(row, children, repositoryIndex, row.dataset.treePath || '');
    }
  }
}

// 把主进程推送的文件变化按仓库与路径聚合后安排一次延迟刷新。
// 输入：changes 数组，元素为 { repositoryIndex, path }；输出：无。
function scheduleReaderTreeRefresh(changes) {
  if (!Array.isArray(changes)) return;
  for (const change of changes) {
    const repositoryIndex = Number(change?.repositoryIndex);
    const relativePath = typeof change?.path === 'string' ? change.path : '';
    if (!Number.isInteger(repositoryIndex) || repositoryIndex < 0 || !relativePath) continue;
    if (!pendingReaderTreeChanges.has(repositoryIndex)) {
      pendingReaderTreeChanges.set(repositoryIndex, new Set());
    }
    pendingReaderTreeChanges.get(repositoryIndex).add(relativePath);
  }
  if (pendingReaderTreeChanges.size === 0) return;
  if (readerTreeRefreshTimer !== null) clearTimeout(readerTreeRefreshTimer);
  readerTreeRefreshTimer = setTimeout(() => {
    readerTreeRefreshTimer = null;
    void flushReaderTreeRefresh();
  }, READER_TREE_REFRESH_DELAY_MS);
}

// 手动刷新文件树：重载所有已加载目录，可选显示成功提示。
// 输入：options.notify 是否显示“文件树已刷新。”；输出：Promise。
async function refreshAllLoadedReaderDirectories(options = {}) {
  const space = activeSpace;
  if (!space || spaceView.hidden) return;
  const repositories = Array.isArray(space.repositories) ? space.repositories : [];
  for (let repositoryIndex = 0; repositoryIndex < repositories.length; repositoryIndex += 1) {
    const rows = collectLoadedReaderDirectoryRows(repositoryIndex);
    for (const row of rows) {
      const children = row.nextElementSibling;
      await reloadReaderDirectory(row, children, repositoryIndex, row.dataset.treePath || '');
    }
  }
  if (options.notify && activeSpace === space) {
    showReaderTreeStatus('文件树已刷新。', { success: true });
    readerTreeStatusTimer = setTimeout(() => showReaderTreeStatus(''), 2000);
  }
}

// 窗口重新获得焦点或从隐藏恢复时兜底刷新已加载目录，弥补后台监听遗漏。
// 输入：无；输出：无。
function refreshReaderTreeOnFocus() {
  if (!activeSpace || spaceView.hidden || document.visibilityState === 'hidden') return;
  const now = Date.now();
  if (now - readerTreeFocusRefreshAt < READER_TREE_FOCUS_REFRESH_INTERVAL_MS) return;
  readerTreeFocusRefreshAt = now;
  void refreshAllLoadedReaderDirectories();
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

// 显示或清除终端状态提示，用于展示启动失败或进程退出信息。
// 输入：message 提示文本；输出：无。
function setTerminalStatus(message) {
  workspaceTerminalStatus.textContent = message || '';
  workspaceTerminalStatus.hidden = !message;
}

// 将当前记录的终端高度应用到面板，全屏时清除内联高度交由样式铺满工作区。
// 输入：无；输出：无。
function applyTerminalHeight() {
  workspaceTerminal.style.height = terminalMaximized ? '' : `${terminalHeight}px`;
}

// 同步终端全屏样式、按钮状态与高度设置，使面板在普通高度和覆盖工作区之间切换。
// 输入：无；输出：无。
function applyTerminalMaximizedState() {
  workspaceTerminal.classList.toggle('is-maximized', terminalMaximized);
  workspaceTerminalMaximize.setAttribute('aria-pressed', String(terminalMaximized));
  const label = terminalMaximized ? '还原终端' : '终端全屏';
  const text = terminalMaximized ? '还原' : '全屏';
  workspaceTerminalMaximize.title = label;
  workspaceTerminalMaximize.setAttribute('aria-label', label);
  workspaceTerminalMaximize.textContent = text;
  applyTerminalHeight();
}

// 切换终端全屏显示，切换后重新计算终端尺寸并保持当前会话焦点。
// 输入：无；输出：无。
function toggleWorkspaceTerminalMaximized() {
  if (workspaceTerminal.hidden) return;
  terminalMaximized = !terminalMaximized;
  applyTerminalMaximizedState();
  scheduleTerminalFit();
  getActiveTerminalSession()?.terminal.focus();
}

// 获取当前激活的终端会话，不存在时返回 null。
// 输入：无；输出：会话对象或 null。
function getActiveTerminalSession() {
  return terminalSessions.find((session) => session.id === activeTerminalId) || null;
}

// 获取指定分屏窗格当前显示的终端会话，窗格序号越界或为空时返回 null。
// 输入：paneIndex 窗格从左到右的索引；输出：会话对象或 null。
function getTerminalPaneSession(paneIndex) {
  const id = terminalPaneSessionIds[paneIndex];
  return terminalSessions.find((session) => session.id === id) || null;
}

// 校正分屏状态与当前激活会话，确保多窗格只保留存在的、互不重复的会话并按顺序排列。
// 输入：无；输出：无，直接更新分屏窗格数组、激活窗格索引与激活会话。
function normalizeTerminalPanes() {
  const validIds = new Set(terminalSessions.map((session) => session.id));
  if (!terminalSplitEnabled) {
    terminalActivePaneIndex = 0;
    const activeId = validIds.has(activeTerminalId) ? activeTerminalId : null;
    terminalPaneSessionIds = activeId ? [activeId] : [];
    activeTerminalId = activeId;
    return;
  }
  const panes = [];
  const seen = new Set();
  for (const id of terminalPaneSessionIds) {
    if (!validIds.has(id) || seen.has(id)) continue;
    seen.add(id);
    panes.push(id);
  }
  if (validIds.has(activeTerminalId) && !seen.has(activeTerminalId)) {
    const insertIndex = Math.min(Math.max(0, terminalActivePaneIndex), panes.length);
    if (insertIndex < panes.length) panes[insertIndex] = activeTerminalId;
    else panes.push(activeTerminalId);
    seen.add(activeTerminalId);
  }
  if (panes.length === 0) {
    terminalPaneSessionIds = [];
    terminalActivePaneIndex = 0;
    activeTerminalId = null;
    return;
  }
  let activeIndex = Number.isInteger(terminalActivePaneIndex) ? terminalActivePaneIndex : 0;
  if (activeIndex < 0 || activeIndex >= panes.length) activeIndex = 0;
  const activeInPanes = validIds.has(activeTerminalId) ? panes.indexOf(activeTerminalId) : -1;
  if (activeInPanes >= 0) activeIndex = activeInPanes;
  else activeTerminalId = panes[activeIndex] || panes[0] || null;
  terminalPaneSessionIds = panes;
  terminalActivePaneIndex = activeIndex;
}

// 按当前容器尺寸调整所有可见终端窗格的行列数，面板隐藏或会话未运行时跳过。
// 输入：无；输出：无。
function fitTerminal() {
  if (workspaceTerminal.hidden) return;
  const visibleSessions = terminalSplitEnabled
    ? terminalPaneSessionIds.map((id) => terminalSessions.find((session) => session.id === id)).filter(Boolean)
    : [getActiveTerminalSession()];
  for (const session of visibleSessions) {
    if (!session || session.exited) continue;
    try {
      session.fitAddon.fit();
    } catch {
      // 面板处于布局过渡阶段时忽略尺寸计算错误。
    }
  }
}

// 在下一帧统一调整终端尺寸，合并连续尺寸变化事件。
// 输入：无；输出：无。
function scheduleTerminalFit() {
  if (terminalFitFrame !== null) return;
  terminalFitFrame = requestAnimationFrame(() => {
    terminalFitFrame = null;
    fitTerminal();
  });
}

// 生成 xterm 在 Windows 下所需的 PTY 兼容配置，避免尺寸变化时 ConPTY 重绘造成历史内容重复。
// 输入：无，读取 whyWeave 暴露的平台与构建号；输出：{ backend, buildNumber } 或 null。
function getTerminalWindowsPtyOptions() {
  if (window.whyWeave?.platform !== 'win32') return null;
  const buildNumber = Number(window.whyWeave?.windowsBuildNumber);
  if (!Number.isInteger(buildNumber) || buildNumber <= 0) return null;
  return {
    backend: buildNumber >= 18309 ? 'conpty' : 'winpty',
    buildNumber,
  };
}

// 优先启用 WebGL 渲染器以消除高频重绘时的 DOM 闪烁，初始化失败或上下文丢失时回退 DOM 渲染。
// 输入：terminal xterm 实例、session 终端会话对象；输出：无。
function attachTerminalWebglRenderer(terminal, session) {
  if (typeof window.WebglAddon?.WebglAddon !== 'function') return;
  let addon = null;
  try {
    addon = new window.WebglAddon.WebglAddon();
    terminal.loadAddon(addon);
  } catch {
    try {
      addon?.dispose();
    } catch {
      // 加载失败时忽略释放错误，保留默认 DOM 渲染器。
    }
    session.webglAddon = null;
    return;
  }
  session.webglAddon = addon;
  addon.onContextLoss(() => {
    if (session.webglAddon !== addon) return;
    session.webglAddon = null;
    try {
      addon.dispose();
    } catch {
      // 上下文已丢失时忽略释放错误。
    }
  });
}

// 生成终端会话标识，优先使用 Web Crypto UUID，缺失时回退到时间戳随机串。
// 输入：无；输出：符合主进程校验规则的字符串。
function createTerminalSessionId() {
  if (globalThis.crypto && typeof globalThis.crypto.randomUUID === 'function') {
    return globalThis.crypto.randomUUID();
  }
  return `term-${Date.now()}-${Math.random().toString(16).slice(2, 10)}`;
}

// 返回分屏各窗格会话的展示顺序：分屏时按窗格从左到右优先排列可见会话，再排列其余隐藏标签。
// 输入：无；输出：终端会话数组，未分屏时保持原有创建顺序。
function getWorkspaceTerminalTabSessions() {
  if (!terminalSplitEnabled || terminalPaneSessionIds.length <= 1) return terminalSessions;
  const visibleSessions = [];
  const visibleIds = new Set();
  for (const id of terminalPaneSessionIds) {
    if (visibleIds.has(id)) continue;
    const session = terminalSessions.find((item) => item.id === id);
    if (!session) continue;
    visibleIds.add(id);
    visibleSessions.push(session);
  }
  const hiddenSessions = terminalSessions.filter((session) => !visibleIds.has(session.id));
  return [...visibleSessions, ...hiddenSessions];
}

// 创建单个终端标签元素，包含名称、关闭按钮与右键菜单，并绑定自定义激活回调。
// 输入：session 终端会话对象、options { active, onActivate }；输出：标签 DOM 元素。
function createWorkspaceTerminalTabElement(session, options = {}) {
  const tabActive = Boolean(options.active);
  const tabLabel = session.repositoryName || tr('终端');
  const tab = document.createElement('div');
  tab.className = 'workspace-terminal-tab';
  tab.classList.toggle('active', tabActive);
  tab.classList.toggle('is-exited', Boolean(session.exited));
  const label = document.createElement('button');
  label.type = 'button';
  label.className = 'workspace-terminal-tab-label';
  label.setAttribute('role', 'tab');
  label.setAttribute('aria-selected', tabActive ? 'true' : 'false');
  label.textContent = tabLabel;
  label.title = [tabLabel, session.cwd, session.shell]
    .filter(Boolean)
    .join(' · ') || label.textContent;
  label.addEventListener('click', () => {
    if (typeof options.onActivate === 'function') options.onActivate();
    else activateTerminalSession(session.id);
  });
  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'workspace-terminal-tab-close';
  close.textContent = '×';
  close.title = tr('关闭终端');
  close.setAttribute('aria-label', session.repositoryName
    ? tr('关闭终端 {0}', [tabLabel])
    : tr('关闭终端'));
  close.addEventListener('click', (event) => {
    event.stopPropagation();
    void requestCloseTerminalSession(session.id);
  });
  tab.append(label, close);
  tab.addEventListener('contextmenu', (event) => openTerminalTabMenu(event, session.id));
  return tab;
}

// 重新渲染终端标签栏，每个会话显示为独立标签；分屏时顶部标签改由按窗格分列的窗格标签栏显示。
// 输入：无，读取 terminalSessions 与 activeTerminalId；输出：无。
function renderWorkspaceTerminalTabs() {
  workspaceTerminalTabs.replaceChildren();
  if (terminalSplitEnabled && terminalPaneSessionIds.length > 1) return;
  for (const session of getWorkspaceTerminalTabSessions()) {
    if (!session) continue;
    workspaceTerminalTabs.append(createWorkspaceTerminalTabElement(session, {
      active: session.id === activeTerminalId,
    }));
  }
}

// 在分屏顶部按窗格列渲染标签，各列与下方窗格等宽并由竖线分隔，其余未显示会话追加在末列保持可切换。
// 输入：无，读取 terminalPaneSessionIds、terminalSessions 与 terminalActivePaneIndex；输出：无。
function renderWorkspaceTerminalPaneTabs() {
  workspaceTerminalPaneTabs.replaceChildren();
  const splitLayout = terminalSplitEnabled && terminalPaneSessionIds.length > 1;
  workspaceTerminalPaneTabs.hidden = !splitLayout;
  if (!splitLayout) {
    workspaceTerminalPaneTabs.style.gridTemplateColumns = '';
    return;
  }
  workspaceTerminalPaneTabs.style.gridTemplateColumns = `repeat(${terminalPaneSessionIds.length}, minmax(0, 1fr))`;
  const visibleIds = new Set(terminalPaneSessionIds);
  const hiddenSessions = terminalSessions.filter((session) => !visibleIds.has(session.id));
  terminalPaneSessionIds.forEach((sessionId, paneIndex) => {
    const column = document.createElement('div');
    column.className = 'workspace-terminal-pane-tabs-column';
    const session = terminalSessions.find((item) => item.id === sessionId);
    if (session) {
      const tab = createWorkspaceTerminalTabElement(session, {
        active: paneIndex === terminalActivePaneIndex,
        onActivate: () => {
          focusTerminalPane(paneIndex);
          session.terminal.focus();
        },
      });
      tab.classList.add('workspace-terminal-pane-tab');
      column.append(tab);
    }
    if (paneIndex === terminalPaneSessionIds.length - 1 && hiddenSessions.length > 0) {
      const extraTabs = document.createElement('div');
      extraTabs.className = 'workspace-terminal-pane-extra-tabs';
      for (const hiddenSession of hiddenSessions) {
        extraTabs.append(createWorkspaceTerminalTabElement(hiddenSession, { active: false }));
      }
      column.append(extraTabs);
    }
    workspaceTerminalPaneTabs.append(column);
  });
}

// 在右键位置打开终端菜单并隐藏其他菜单；从窗格内容右键时显示复制/粘贴/全选并禁用无选区复制。
// 输入：event 右键事件、sessionId 终端会话标识、options.fromPane 是否来自终端内容；输出：无。
function openTerminalTabMenu(event, sessionId, options = {}) {
  event.preventDefault();
  closeTerminalProjectMenu();
  hideReaderTabMenu();
  hideReaderSymbolMenu();
  hideReaderTreeMenu();
  terminalTabMenuSessionId = sessionId;
  const fromPane = Boolean(options.fromPane);
  for (const element of workspaceTerminalTabMenu.querySelectorAll('[data-terminal-menu-source="pane"]')) {
    element.hidden = !fromPane;
  }
  const session = terminalSessions.find((item) => item.id === sessionId);
  terminalTabMenuSelection = fromPane ? (session?.terminal?.getSelection?.() || '') : '';
  const copyButton = workspaceTerminalTabMenu.querySelector('[data-terminal-tab-action="copy"]');
  if (copyButton) {
    copyButton.disabled = !terminalTabMenuSelection;
  }
  const inPane = terminalPaneSessionIds.includes(sessionId);
  workspaceTerminalTabMenu.querySelector('[data-terminal-tab-action="split-right"]').disabled = !inPane;
  workspaceTerminalTabMenu.querySelector('[data-terminal-tab-action="unsplit"]').disabled = !terminalSplitEnabled
    || terminalPaneSessionIds.length < 2;
  workspaceTerminalTabMenu.hidden = false;
  const rect = workspaceTerminalTabMenu.getBoundingClientRect();
  const left = Math.min(event.clientX, window.innerWidth - rect.width - 8);
  const top = Math.min(event.clientY, window.innerHeight - rect.height - 8);
  workspaceTerminalTabMenu.style.left = `${Math.max(8, left)}px`;
  workspaceTerminalTabMenu.style.top = `${Math.max(8, top)}px`;
}

// 拷贝当前终端选区文本到系统剪贴板，优先使用打开菜单时的选区快照并在失败时提示。
// 输入：session 终端会话、selectionSnapshot 可选选区快照；输出：Promise。
async function copyTerminalSelection(session, selectionSnapshot = '') {
  if (!session || !terminalSessions.includes(session)) return;
  const selection = selectionSnapshot || session.terminal.getSelection();
  if (!selection) {
    setTerminalStatus('请先选中要复制的内容。');
    return;
  }
  try {
    const result = await window.whyWeave.copyText(selection);
    if (!result?.ok) throw new Error(result?.message || '');
    setTerminalStatus('');
    if (workspaceTerminal.hidden) return;
    if (terminalSessions.includes(session)) session.terminal.focus();
  } catch (error) {
    setTerminalStatus(error?.message || '复制失败，请重试。');
  }
}

// 读取系统剪贴板文本并粘贴到当前终端，失败或会话已结束时通过状态栏提示。
// 输入：session 终端会话；输出：Promise。
async function pasteIntoTerminal(session) {
  if (!session || !terminalSessions.includes(session)) return;
  let result;
  try {
    result = await window.whyWeave.readClipboardText();
  } catch {
    result = { ok: false, message: '读取剪贴板失败，请重试。' };
  }
  if (!terminalSessions.includes(session)) return;
  if (!result?.ok) {
    setTerminalStatus(result?.message || '读取剪贴板失败，请重试。');
    return;
  }
  if (!result.text) return;
  if (session.exited) {
    setTerminalStatus('终端进程已退出，点击“重启”可重新打开。');
    return;
  }
  try {
    session.terminal.paste(result.text);
  } catch {
    setTerminalStatus('粘贴失败，请重试。');
    return;
  }
  if (!workspaceTerminal.hidden) session.terminal.focus();
}

// 判断键盘事件是否为终端粘贴快捷键，Windows/Linux 使用 Ctrl+V，macOS 使用 Cmd+V，忽略 Alt 组合键。
// 输入：event 键盘事件；输出：是否为粘贴快捷键。
function isTerminalPasteShortcut(event) {
  if (!event || event.altKey || event.key?.toLowerCase() !== 'v') return false;
  const isMac = window.whyWeave?.platform === 'darwin';
  if (isMac) return event.metaKey && !event.ctrlKey;
  return event.ctrlKey && !event.metaKey;
}

// 判断拖拽事件数据中是否包含文件，用于过滤普通文本或应用内拖拽。
// 输入：event 拖拽事件；输出：是否包含文件。
function dragEventHasFiles(event) {
  return Array.from(event?.dataTransfer?.types || []).includes('Files');
}

// 将 file:// URI 转换为当前平台的本地文件路径，非文件 URI 或无法解码时返回空字符串。
// 输入：uri 原始 URI；输出：本地路径字符串或空字符串。
function fileUriToLocalPath(uri) {
  if (typeof uri !== 'string' || !uri.trim()) return '';
  let url;
  try {
    url = new URL(uri.trim());
  } catch {
    return '';
  }
  if (url.protocol !== 'file:') return '';
  let pathname;
  try {
    pathname = decodeURIComponent(url.pathname || '');
  } catch {
    return '';
  }
  if (window.whyWeave?.platform !== 'win32') return pathname;
  if (url.hostname && url.hostname !== 'localhost') {
    return `\\\\${url.hostname}${pathname.replace(/\//g, '\\')}`;
  }
  return pathname.replace(/^\/([A-Za-z]:)/, '$1').replace(/\//g, '\\');
}

// 从拖拽数据中解析本地文件路径，优先使用 webUtils，缺失时回退到 File.path 与 text/uri-list。
// 输入：dataTransfer 拖拽数据传输对象；输出：去重后的本地路径数组。
function getDroppedFilePaths(dataTransfer) {
  const paths = [];
  const seen = new Set();
  const resolver = window.whyWeave?.getPathForFile;
  const appendPath = (value) => {
    if (!value || seen.has(value)) return;
    seen.add(value);
    paths.push(value);
  };
  for (const file of Array.from(dataTransfer?.files || [])) {
    let filePath = '';
    if (typeof resolver === 'function') {
      try {
        filePath = resolver(file) || '';
      } catch {
        filePath = '';
      }
    }
    if (!filePath && typeof file?.path === 'string') filePath = file.path;
    appendPath(filePath);
  }
  if (paths.length === 0 && typeof dataTransfer?.getData === 'function') {
    let uriList = '';
    try {
      uriList = dataTransfer.getData('text/uri-list') || '';
    } catch {
      uriList = '';
    }
    for (const line of uriList.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      appendPath(fileUriToLocalPath(trimmed));
    }
  }
  return paths;
}

// 按命令行习惯格式化单个拖入路径，包含空白或 shell 特殊字符时用双引号包裹。
// 输入：filePath 本地文件路径；输出：格式化后的路径片段。
function formatDroppedPathForTerminal(filePath) {
  if (typeof filePath !== 'string' || !filePath) return '';
  if (!/[\s"'`$&|<>^(){}%!;,=]/.test(filePath)) return filePath;
  return `"${filePath.replace(/"/g, '\\"')}"`;
}

// 将多个拖入路径拼接为终端输入文本，路径之间以空格分隔并在末尾保留一个空格。
// 输入：paths 本地路径数组；输出：可插入终端输入行的文本。
function formatDroppedFilesInput(paths) {
  const parts = paths.map(formatDroppedPathForTerminal).filter(Boolean);
  if (parts.length === 0) return '';
  return `${parts.join(' ')} `;
}

// 清除所有终端窗格上的文件拖入高亮状态。
// 输入：无；输出：无。
function clearTerminalFileDropTargets() {
  document.querySelectorAll('.workspace-terminal-pane.is-file-drop-target').forEach((pane) => {
    pane.classList.remove('is-file-drop-target');
  });
}

// 将拖入的本地文件路径插入指定终端会话的输入行且不自动回车，失败时通过状态栏提示。
// 输入：session 终端会话、dataTransfer 拖拽数据传输对象；输出：无。
function insertDroppedFilesIntoTerminal(session, dataTransfer) {
  if (!session || !terminalSessions.includes(session)) return;
  const paths = getDroppedFilePaths(dataTransfer);
  activateTerminalSession(session.id);
  if (!terminalSessions.includes(session)) return;
  if (session.exited) {
    setTerminalStatus('终端进程已退出，点击“重启”可重新打开。');
    return;
  }
  const input = formatDroppedFilesInput(paths);
  if (!input) {
    setTerminalStatus('无法读取拖入文件的路径，请重试。');
    return;
  }
  try {
    session.terminal.paste(input);
  } catch {
    setTerminalStatus('粘贴失败，请重试。');
    return;
  }
  if (!workspaceTerminal.hidden) session.terminal.focus();
}

// 为终端窗格绑定文件拖拽事件，提供高亮反馈并在落下时将文件路径写入对应会话输入行。
// 输入：pane 窗格元素、session 终端会话；输出：无。
function bindTerminalPaneFileDrop(pane, session) {
  let dragDepth = 0;
  const resetHighlight = () => {
    dragDepth = 0;
    pane.classList.remove('is-file-drop-target');
  };
  pane.addEventListener('dragenter', (event) => {
    if (!dragEventHasFiles(event)) return;
    event.preventDefault();
    event.stopPropagation();
    dragDepth += 1;
    pane.classList.add('is-file-drop-target');
  }, true);
  pane.addEventListener('dragover', (event) => {
    if (!dragEventHasFiles(event)) return;
    event.preventDefault();
    event.stopPropagation();
    if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy';
  }, true);
  pane.addEventListener('dragleave', (event) => {
    if (!dragEventHasFiles(event)) return;
    dragDepth = Math.max(0, dragDepth - 1);
    if (dragDepth === 0) pane.classList.remove('is-file-drop-target');
  }, true);
  pane.addEventListener('drop', (event) => {
    if (!dragEventHasFiles(event)) return;
    event.preventDefault();
    event.stopPropagation();
    resetHighlight();
    insertDroppedFilesIntoTerminal(session, event.dataTransfer);
  }, true);
}

// 选中当前终端缓冲区的全部内容并恢复终端焦点。
// 输入：session 终端会话；输出：无。
function selectAllTerminalContent(session) {
  if (!session || !terminalSessions.includes(session)) return;
  session.terminal.selectAll();
  if (!workspaceTerminal.hidden) session.terminal.focus();
}

// 收起终端窗格右键菜单并清除目标会话。
// 输入：无；输出：无。
function hideTerminalTabMenu() {
  workspaceTerminalTabMenu.hidden = true;
  terminalTabMenuSessionId = null;
  terminalTabMenuSelection = '';
}

// 根据当前会话列表同步标签栏、分屏顶部窗格标签列、多窗格显隐与顺序、窗格标题栏、焦点状态以及命令与路径信息。
// 输入：无；输出：无。
function syncWorkspaceTerminalUi() {
  normalizeTerminalPanes();
  renderWorkspaceTerminalTabs();
  renderWorkspaceTerminalPaneTabs();
  const active = getActiveTerminalSession();
  const hasSessions = terminalSessions.length > 0;
  const splitLayout = terminalSplitEnabled && terminalPaneSessionIds.length > 1;
  workspaceTerminalHost.hidden = !hasSessions;
  workspaceTerminalEmpty.hidden = hasSessions;
  workspaceTerminalHost.classList.toggle('is-split', splitLayout);
  for (const session of terminalSessions) {
    let paneIndex = -1;
    if (terminalSplitEnabled) paneIndex = terminalPaneSessionIds.indexOf(session.id);
    else if (session.id === active?.id) paneIndex = 0;
    const visible = paneIndex >= 0;
    session.pane.hidden = !visible;
    const focused = Boolean(visible && splitLayout && paneIndex === terminalActivePaneIndex);
    session.pane.classList.toggle('is-focused', focused);
    session.pane.classList.toggle('is-first-pane', visible && paneIndex === 0);
    if (visible) {
      session.pane.dataset.paneIndex = String(paneIndex);
      session.pane.style.order = String(paneIndex + 1);
    } else {
      delete session.pane.dataset.paneIndex;
      session.pane.style.order = '';
    }
    syncTerminalPaneHeader(session);
  }
  workspaceTerminalMeta.hidden = !active || splitLayout;
  if (!active) {
    workspaceTerminalShell.textContent = '';
    workspaceTerminalCwd.textContent = '';
    workspaceTerminalCwd.removeAttribute('title');
    return;
  }
  workspaceTerminalShell.textContent = active.shell || '';
  workspaceTerminalCwd.textContent = active.ready ? active.cwd : (active.cwd || '正在打开终端…');
  workspaceTerminalCwd.title = active.cwd || '';
}

// 同步终端窗格内部标题栏，显示该窗格名称、shell 与工作目录。
// 输入：session 终端会话对象；输出：无，直接更新窗格标题栏文本与提示。
function syncTerminalPaneHeader(session) {
  const title = session.repositoryName || tr('终端');
  session.paneTitle.textContent = title;
  session.paneTitle.title = [session.repositoryName, session.cwd, session.shell]
    .filter(Boolean)
    .join(' · ') || title;
  session.paneShell.textContent = session.shell || '';
  session.paneCwd.textContent = session.ready ? session.cwd : (session.cwd || '正在打开终端…');
  session.paneCwd.title = session.cwd || '';
}

// 向主进程终端日志写入界面侧诊断事件，发送失败时忽略。
// 输入：event 事件名与 details 附加信息；输出：无。
function logTerminalUiEvent(event, details = {}) {
  try {
    window.whyWeave?.logTerminalEvent?.(event, details);
  } catch {
    // 日志发送失败不影响界面。
  }
}

// 启动渲染进程心跳，检测主线程卡顿并记录焦点与可见性变化，便于与窗口切换时间线对照。
// 输入：无；输出：无。
function startRendererHeartbeatMonitor() {
  const intervalMs = 1000;
  const lagThresholdMs = 150;
  const summaryIntervalMs = 30000;
  let lastBeatAt = performance.now();
  let summaryStartedAt = Date.now();
  let maxDriftMs = 0;
  let lagEvents = 0;
  const readFocused = () => {
    try {
      return document.hasFocus();
    } catch {
      return null;
    }
  };
  setInterval(() => {
    const now = performance.now();
    const elapsedMs = now - lastBeatAt;
    lastBeatAt = now;
    const driftMs = Math.round(Math.max(0, elapsedMs - intervalMs));
    if (driftMs > maxDriftMs) maxDriftMs = driftMs;
    if (document.visibilityState === 'visible' && driftMs >= lagThresholdMs) {
      lagEvents += 1;
      logTerminalUiEvent('ui-renderer-heartbeat-lag', {
        driftMs,
        elapsedMs: Math.round(elapsedMs),
        intervalMs,
        thresholdMs: lagThresholdMs,
        visibility: document.visibilityState,
        focused: readFocused(),
      });
    }
    const nowMs = Date.now();
    if (nowMs - summaryStartedAt >= summaryIntervalMs) {
      logTerminalUiEvent('ui-renderer-heartbeat', {
        intervalMs,
        maxDriftMs,
        lagEvents,
        visibility: document.visibilityState,
        focused: readFocused(),
      });
      summaryStartedAt = nowMs;
      maxDriftMs = 0;
      lagEvents = 0;
    }
  }, intervalMs);
  document.addEventListener('visibilitychange', () => {
    lastBeatAt = performance.now();
    logTerminalUiEvent('ui-visibility-change', {
      visibility: document.visibilityState,
      focused: readFocused(),
    });
  });
  window.addEventListener('focus', () => {
    logTerminalUiEvent('ui-window-focus', {
      visibility: document.visibilityState,
      focused: readFocused(),
    });
  });
  window.addEventListener('blur', () => {
    logTerminalUiEvent('ui-window-blur', {
      visibility: document.visibilityState,
      focused: readFocused(),
    });
  });
  logTerminalUiEvent('ui-renderer-heartbeat-start', {
    intervalMs,
    lagThresholdMs,
    summaryIntervalMs,
  });
}

// 判断当前平台是否支持终端快捷命令，支持 macOS、Linux 与 Windows。
// 输入：无；输出：布尔值。
function isTerminalLaunchersSupported() {
  const platform = window.whyWeave?.platform;
  return platform === 'darwin' || platform === 'linux' || platform === 'win32';
}

// 从主进程读取指定作用域的终端快捷命令列表，失败时返回空列表与错误提示。
// 输入：scope 作用域 'global' 或 'space'；输出：{ ok, launchers, message }。
async function fetchTerminalLaunchers(scope) {
  const spaceDirectoryName = scope === 'space' ? activeSpace?.directoryName : undefined;
  if (scope === 'space' && !spaceDirectoryName) return { ok: true, launchers: [] };
  if (typeof window.whyWeave?.listTerminalLaunchers !== 'function') {
    return { ok: false, launchers: [], message: '当前环境不支持终端快捷命令。' };
  }
  try {
    const result = await window.whyWeave.listTerminalLaunchers({ scope, spaceDirectoryName });
    if (!result?.ok) {
      return { ok: false, launchers: [], message: result?.message || '读取快捷命令失败，请重试。' };
    }
    return { ok: true, launchers: Array.isArray(result.launchers) ? result.launchers : [] };
  } catch {
    return { ok: false, launchers: [], message: '读取快捷命令失败，请重试。' };
  }
}

// 收起终端启动菜单并恢复按钮的展开状态。
// 输入：无；输出：无。
function closeTerminalProjectMenu() {
  workspaceTerminalMenu.hidden = true;
  workspaceTerminalNew.setAttribute('aria-expanded', 'false');
}

// 向终端启动菜单插入分组标题。
// 输入：label 标题文案；输出：无。
function appendTerminalMenuHeading(label) {
  const heading = document.createElement('div');
  heading.className = 'workspace-terminal-menu-heading';
  heading.textContent = label;
  workspaceTerminalMenu.append(heading);
}

// 根据项目仓库与快捷命令生成终端启动菜单，点击仓库打开根目录终端，点击快捷命令执行脚本，并提供快捷命令的编辑与删除入口。
// 输入：menuState { global, space, quickCommandsSupported }；输出：无。
function renderTerminalProjectMenu(menuState = {}) {
  workspaceTerminalMenu.replaceChildren();
  const repositories = Array.isArray(activeSpace?.repositories) ? activeSpace.repositories : [];
  if (repositories.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'workspace-terminal-menu-empty';
    empty.textContent = '当前项目空间没有可用的项目仓库。';
    workspaceTerminalMenu.append(empty);
  } else {
    appendTerminalMenuHeading('项目根目录');
    repositories.forEach((repository, index) => {
      const item = document.createElement('button');
      item.type = 'button';
      item.className = 'workspace-terminal-menu-item';
      item.setAttribute('role', 'menuitem');
      const name = typeof repository?.name === 'string' && repository.name.trim()
        ? repository.name.trim()
        : `项目 ${index + 1}`;
      const nameEl = document.createElement('span');
      nameEl.className = 'workspace-terminal-menu-name';
      nameEl.textContent = name;
      const pathEl = document.createElement('span');
      pathEl.className = 'workspace-terminal-menu-path';
      pathEl.textContent = typeof repository?.path === 'string' ? repository.path : '';
      item.append(nameEl, pathEl);
      item.addEventListener('click', () => {
        closeTerminalProjectMenu();
        void openTerminalForProject(index);
      });
      workspaceTerminalMenu.append(item);
    });
  }

  const divider = document.createElement('div');
  divider.className = 'workspace-terminal-menu-divider';
  workspaceTerminalMenu.append(divider);

  if (!menuState.quickCommandsSupported) {
    const note = document.createElement('div');
    note.className = 'workspace-terminal-menu-note';
    note.textContent = '当前平台不支持终端快捷命令。';
    workspaceTerminalMenu.append(note);
    return;
  }

  appendTerminalMenuHeading('快捷命令');
  const quickItems = [
    ...(Array.isArray(menuState.global) ? menuState.global : []).map((launcher) => ({
      launcher,
      scope: 'global',
      scopeLabel: '全局',
    })),
    ...(Array.isArray(menuState.space) ? menuState.space : []).map((launcher) => ({
      launcher,
      scope: 'space',
      scopeLabel: '当前空间',
    })),
  ];
  if (quickItems.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'workspace-terminal-menu-empty';
    empty.textContent = '暂无快捷命令。';
    workspaceTerminalMenu.append(empty);
  } else {
    quickItems.forEach(({ launcher, scope, scopeLabel }) => {
      const row = document.createElement('div');
      row.className = 'workspace-terminal-quick-row';
      row.setAttribute('role', 'none');
      const item = document.createElement('button');
      item.type = 'button';
      item.className = 'workspace-terminal-menu-item workspace-terminal-quick-item';
      item.setAttribute('role', 'menuitem');
      item.title = launcher.script || '';
      const nameRow = document.createElement('span');
      nameRow.className = 'workspace-terminal-menu-name-row';
      const nameEl = document.createElement('span');
      nameEl.className = 'workspace-terminal-menu-name';
      nameEl.textContent = launcher.name;
      const scopeEl = document.createElement('span');
      scopeEl.className = 'workspace-terminal-menu-scope';
      scopeEl.textContent = scopeLabel;
      nameRow.append(nameEl, scopeEl);
      const scriptEl = document.createElement('span');
      scriptEl.className = 'workspace-terminal-menu-script';
      scriptEl.textContent = String(launcher.script || '').split('\n')[0];
      item.append(nameRow, scriptEl);
      item.addEventListener('click', () => {
        closeTerminalProjectMenu();
        void openTerminalForQuickCommand(launcher);
      });
      const actions = document.createElement('div');
      actions.className = 'workspace-terminal-quick-actions';
      const edit = document.createElement('button');
      edit.type = 'button';
      edit.className = 'workspace-terminal-quick-action';
      edit.setAttribute('role', 'menuitem');
      edit.textContent = '编辑';
      edit.title = '编辑快捷命令 ' + launcher.name;
      edit.setAttribute('aria-label', '编辑快捷命令 ' + launcher.name);
      edit.addEventListener('click', () => {
        closeTerminalProjectMenu();
        void openTerminalLaunchersModal({ scope, editingId: launcher.id });
      });
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'workspace-terminal-quick-action is-danger';
      remove.setAttribute('role', 'menuitem');
      remove.textContent = '删除';
      remove.title = '删除快捷命令 ' + launcher.name;
      remove.setAttribute('aria-label', '删除快捷命令 ' + launcher.name);
      remove.addEventListener('click', () => {
        void deleteTerminalLauncherFromMenu(scope, launcher);
      });
      actions.append(edit, remove);
      row.append(item, actions);
      workspaceTerminalMenu.append(row);
    });
  }
  const manage = document.createElement('button');
  manage.type = 'button';
  manage.className = 'workspace-terminal-menu-manage';
  manage.setAttribute('role', 'menuitem');
  manage.textContent = '管理快捷命令…';
  manage.addEventListener('click', () => {
    closeTerminalProjectMenu();
    void openTerminalLaunchersModal();
  });
  workspaceTerminalMenu.append(manage);
}

// 展开或收起终端启动菜单，展开前按当前空间加载全局与空间级快捷命令。
// 输入：无；输出：无。
async function toggleTerminalProjectMenu() {
  if (!workspaceTerminalMenu.hidden) {
    closeTerminalProjectMenu();
    return;
  }
  const spaceDirectoryName = activeSpace?.directoryName || null;
  const quickCommandsSupported = isTerminalLaunchersSupported();
  let global = [];
  let space = [];
  if (quickCommandsSupported) {
    const [globalResult, spaceResult] = await Promise.all([
      fetchTerminalLaunchers('global'),
      fetchTerminalLaunchers('space'),
    ]);
    if (!activeSpace || activeSpace.directoryName !== spaceDirectoryName) return;
    global = globalResult.launchers;
    space = spaceResult.launchers;
    if (!globalResult.ok && !spaceResult.ok) setTerminalStatus(globalResult.message);
  }
  renderTerminalProjectMenu({ global, space, quickCommandsSupported });
  workspaceTerminalMenu.hidden = false;
  workspaceTerminalNew.setAttribute('aria-expanded', 'true');
  workspaceTerminalMenu.querySelector('button')?.focus();
}

// 从终端启动菜单直接删除指定作用域的快捷命令，成功后重新读取并刷新菜单。
// 输入：scope 作用域 'global' 或 'space'、launcher 快捷命令条目；输出：删除完成后的 Promise。
async function deleteTerminalLauncherFromMenu(scope, launcher) {
  if (terminalMenuBusy || typeof launcher?.id !== 'string' || !launcher.id) return;
  const spaceDirectoryName = scope === 'space' ? activeSpace?.directoryName : undefined;
  const spaceSnapshot = activeSpace?.directoryName || null;
  terminalMenuBusy = true;
  try {
    const result = await window.whyWeave?.deleteTerminalLauncher?.({
      scope,
      spaceDirectoryName,
      id: launcher.id,
    });
    if (!result?.ok) {
      setTerminalStatus(result?.message || '删除快捷命令失败，请重试。');
      return;
    }
    const [globalResult, spaceResult] = await Promise.all([
      fetchTerminalLaunchers('global'),
      fetchTerminalLaunchers('space'),
    ]);
    if (!activeSpace || (activeSpace.directoryName || null) !== spaceSnapshot) return;
    if (!globalResult.ok && !spaceResult.ok) {
      setTerminalStatus(globalResult.message);
      return;
    }
    renderTerminalProjectMenu({
      global: globalResult.launchers,
      space: spaceResult.launchers,
      quickCommandsSupported: isTerminalLaunchersSupported(),
    });
  } catch {
    setTerminalStatus('删除快捷命令失败，请重试。');
  } finally {
    terminalMenuBusy = false;
  }
}

// 聚焦分屏中的指定窗格，并同步当前会话、状态提示与终端焦点。
// 输入：paneIndex 窗格从左到右索引；输出：无。
function focusTerminalPane(paneIndex) {
  if (!terminalSplitEnabled || !Number.isInteger(paneIndex) || paneIndex === terminalActivePaneIndex) return;
  const session = getTerminalPaneSession(paneIndex);
  if (!session) return;
  terminalActivePaneIndex = paneIndex;
  activeTerminalId = session.id;
  syncWorkspaceTerminalUi();
  setTerminalStatus(session.exited ? '终端进程已退出，点击“重启”可重新打开。' : '');
  scheduleTerminalFit();
}

// 激活指定终端会话；分屏时切换到会话所在窗格，未显示时放入当前焦点窗格。
// 输入：id 会话标识；输出：无。
function activateTerminalSession(id) {
  const session = terminalSessions.find((item) => item.id === id);
  if (!session) return;
  if (terminalSplitEnabled) {
    const paneIndex = terminalPaneSessionIds.indexOf(id);
    if (paneIndex >= 0) {
      terminalActivePaneIndex = paneIndex;
    } else if (terminalPaneSessionIds.length > 0) {
      const targetIndex = Math.min(
        Math.max(0, terminalActivePaneIndex),
        terminalPaneSessionIds.length - 1,
      );
      terminalPaneSessionIds[targetIndex] = id;
      terminalActivePaneIndex = targetIndex;
    }
  }
  activeTerminalId = id;
  syncWorkspaceTerminalUi();
  setTerminalStatus(session.exited ? '终端进程已退出，点击“重启”可重新打开。' : '');
  scheduleTerminalFit();
  if (!workspaceTerminal.hidden) session.terminal.focus();
}

// 打开关闭运行中终端的确认弹层并等待用户选择；确认关闭时解析为 true，取消或关闭弹层时解析为 false。
// 输入：session 将被关闭的终端会话；输出：Promise<boolean>。
function openTerminalCloseConfirm(session) {
  if (!terminalCloseConfirm.hidden) closeTerminalCloseConfirm(false);
  terminalCloseConfirmTrigger = document.activeElement;
  terminalCloseConfirmSessionId = session.id;
  const name = session.repositoryName || tr('终端');
  terminalCloseConfirmCopy.textContent = tr('“{0}”中仍有进程正在运行，关闭终端后这些进程将终止。', [name]);
  terminalCloseConfirm.hidden = false;
  terminalCloseConfirmCancel.focus();
  return new Promise((resolve) => {
    terminalCloseConfirmResolver = resolve;
  });
}

// 关闭运行中终端的确认弹层，隐藏界面、恢复焦点并按用户选择解析等待中的关闭请求。
// 输入：confirmed 是否确认关闭；输出：无。
function closeTerminalCloseConfirm(confirmed) {
  if (terminalCloseConfirm.hidden) return;
  terminalCloseConfirm.hidden = true;
  terminalCloseConfirmSessionId = null;
  const resolver = terminalCloseConfirmResolver;
  terminalCloseConfirmResolver = null;
  if (terminalCloseConfirmTrigger?.isConnected) {
    terminalCloseConfirmTrigger.focus({ preventScroll: true });
  }
  terminalCloseConfirmTrigger = null;
  resolver?.(Boolean(confirmed));
}

// 关闭终端标签前检测是否有运行中进程：已退出或没有子进程时直接关闭，否则弹确认框，取消则保留终端。
// 输入：sessionId 终端会话标识；输出：Promise<boolean> 是否已关闭会话。
async function requestCloseTerminalSession(sessionId) {
  const session = terminalSessions.find((item) => item.id === sessionId);
  if (!session || closingTerminalSessionIds.has(sessionId)) return false;
  closingTerminalSessionIds.add(sessionId);
  try {
    if (session.exited) return disposeTerminalSession(sessionId);
    let running = true;
    try {
      const result = await window.whyWeave?.isTerminalRunning?.({ id: sessionId });
      if (result?.ok) running = result.running !== false;
    } catch {
      running = true;
    }
    if (!terminalSessions.includes(session)) return false;
    if (running) {
      const confirmed = await openTerminalCloseConfirm(session);
      if (!confirmed || !terminalSessions.includes(session)) return false;
    }
    return disposeTerminalSession(sessionId);
  } finally {
    closingTerminalSessionIds.delete(sessionId);
  }
}

// 关闭并移除单个终端会话，清理待写入输出并同步清理分屏窗格；关闭左侧窗格后其右侧窗格顺序左移，仅剩一个窗格时收起分屏。
// 输入：id 会话标识、options.silent 为 true 时跳过焦点与状态恢复；输出：是否找到并关闭会话。
function disposeTerminalSession(id, options = {}) {
  const index = terminalSessions.findIndex((session) => session.id === id);
  if (index === -1) return false;
  if (terminalTabMenuSessionId === id) hideTerminalTabMenu();
  const [session] = terminalSessions.splice(index, 1);
  if (session.resizeTimer !== null) {
    clearTimeout(session.resizeTimer);
    session.resizeTimer = null;
  }
  if (session.outputFlushTimer !== null) {
    clearTimeout(session.outputFlushTimer);
    session.outputFlushTimer = null;
  }
  session.pendingOutput = '';
  try {
    window.whyWeave?.disposeTerminal?.({ id: session.id });
  } catch {
    // 渲染进程即将退出时忽略 IPC 发送错误。
  }
  try {
    session.webglAddon?.dispose();
  } catch {
    // WebGL 渲染器已释放时忽略重复释放错误。
  }
  session.webglAddon = null;
  try {
    session.terminal.dispose();
  } catch {
    // xterm 已释放时忽略重复释放错误。
  }
  session.pane.remove();
  const wasActive = activeTerminalId === id;
  let splitCollapsed = false;
  if (terminalSplitEnabled) {
    const paneIndex = terminalPaneSessionIds.indexOf(id);
    if (paneIndex >= 0) {
      terminalPaneSessionIds.splice(paneIndex, 1);
      if (terminalPaneSessionIds.length <= 1) {
        terminalSplitEnabled = false;
        terminalActivePaneIndex = 0;
        activeTerminalId = terminalPaneSessionIds[0] || null;
        splitCollapsed = true;
      } else if (wasActive || terminalActivePaneIndex === paneIndex) {
        terminalActivePaneIndex = Math.min(paneIndex, terminalPaneSessionIds.length - 1);
        activeTerminalId = terminalPaneSessionIds[terminalActivePaneIndex] || null;
      } else if (terminalActivePaneIndex > paneIndex) {
        terminalActivePaneIndex -= 1;
      }
    } else if (wasActive) {
      const fallback = terminalSessions[index] || terminalSessions[index - 1] || null;
      activeTerminalId = fallback ? fallback.id : null;
    }
  } else if (wasActive) {
    const fallback = terminalSessions[Math.min(index, terminalSessions.length - 1)] || null;
    activeTerminalId = fallback ? fallback.id : null;
  }
  syncWorkspaceTerminalUi();
  if ((wasActive || splitCollapsed) && !options.silent) {
    const active = getActiveTerminalSession();
    setTerminalStatus(active?.exited ? '终端进程已退出，点击“重启”可重新打开。' : '');
    if (active && !workspaceTerminal.hidden) {
      scheduleTerminalFit();
      active.terminal.focus();
    }
  }
  return true;
}

// 销毁当前空间的全部终端会话，清空多窗格状态与界面，用于切换空间或回到欢迎页。
// 输入：无；输出：无。
function disposeAllWorkspaceTerminalSessions() {
  if (!terminalCloseConfirm.hidden) closeTerminalCloseConfirm(false);
  for (const session of [...terminalSessions]) {
    disposeTerminalSession(session.id, { silent: true });
  }
  terminalSessions = [];
  activeTerminalId = null;
  terminalSplitEnabled = false;
  terminalActivePaneIndex = 0;
  terminalPaneSessionIds = [];
  workspaceTerminalHost.replaceChildren();
  syncWorkspaceTerminalUi();
  setTerminalStatus('');
}

// 为当前项目空间的指定仓库创建独立终端会话，可选执行快捷命令、指定显示名称，并插入或替换指定窗格；分屏时未指定窗格默认替换最左侧窗格；终端内支持 Ctrl+V/Cmd+V 粘贴。
// 输入：repositoryIndex 项目仓库索引，options.quickCommand 快捷命令 { name, script }，options.displayName 显示名称，options.insertPaneIndex 插入窗格索引，options.paneIndex 替换窗格索引；输出：会话对象，失败时返回 null。
async function createWorkspaceTerminal(repositoryIndex = 0, options = {}) {
  const space = activeSpace;
  if (!space) return null;
  if (!Number.isInteger(repositoryIndex) || repositoryIndex < 0) return null;
  if (typeof window.Terminal !== 'function' || !window.FitAddon?.FitAddon) {
    setTerminalStatus('终端组件未加载，请重启应用后重试。');
    return null;
  }
  if (typeof window.whyWeave?.createTerminal !== 'function') {
    setTerminalStatus('当前环境不支持集成终端。');
    return null;
  }
  const quickCommandName = typeof options?.quickCommand?.name === 'string'
    ? options.quickCommand.name.trim()
    : '';
  const quickCommandScript = typeof options?.quickCommand?.script === 'string'
    ? options.quickCommand.script.trim()
    : '';
  const quickCommand = quickCommandName && quickCommandScript
    ? { name: quickCommandName, script: quickCommandScript }
    : null;
  const displayNameHint = typeof options?.displayName === 'string'
    ? options.displayName.trim()
    : '';
  const repositories = Array.isArray(space.repositories) ? space.repositories : [];
  const repository = repositories[repositoryIndex];
  const initialName = displayNameHint
    || quickCommand?.name
    || (typeof repository?.name === 'string' && repository.name.trim()
      ? repository.name.trim()
      : tr('终端 {0}', [terminalSessions.length + 1]));
  const initialCwd = typeof repository?.path === 'string' ? repository.path : '';
  const sessionId = createTerminalSessionId();
  const pane = document.createElement('div');
  pane.className = 'workspace-terminal-pane';
  pane.hidden = true;
  const paneHead = document.createElement('div');
  paneHead.className = 'workspace-terminal-pane-head';
  const paneTitle = document.createElement('span');
  paneTitle.className = 'workspace-terminal-pane-title';
  const paneShell = document.createElement('span');
  paneShell.className = 'workspace-terminal-shell';
  const paneCwd = document.createElement('span');
  paneCwd.className = 'workspace-terminal-cwd';
  paneHead.append(paneTitle, paneShell, paneCwd);
  const paneBody = document.createElement('div');
  paneBody.className = 'workspace-terminal-pane-body';
  pane.append(paneHead, paneBody);
  workspaceTerminalHost.append(pane);
  const windowsPty = getTerminalWindowsPtyOptions();
  const terminal = new window.Terminal({
    cursorBlink: true,
    fontFamily: '"SFMono-Regular", Menlo, Monaco, Consolas, "Liberation Mono", monospace',
    fontSize: 13,
    lineHeight: 1.35,
    scrollback: 5000,
    minimumContrastRatio: 4.5,
    theme: getTerminalTheme(),
    ...(windowsPty ? { windowsPty } : {}),
  });
  const fitAddon = new window.FitAddon.FitAddon();
  terminal.loadAddon(fitAddon);
  const session = {
    id: sessionId,
    terminal,
    fitAddon,
    pane,
    paneTitle,
    paneShell,
    paneCwd,
    spaceDirectoryName: space.directoryName,
    repositoryIndex,
    repositoryName: initialName,
    cwd: initialCwd,
    shell: '',
    ready: false,
    pending: true,
    exited: false,
    firstDataLogged: false,
    quickCommand,
    resizeTimer: null,
    pendingOutput: '',
    outputFlushTimer: null,
    webglAddon: null,
  };
  terminalSessions.push(session);
  if (Number.isInteger(options.insertPaneIndex)) {
    const insertIndex = Math.min(
      Math.max(0, options.insertPaneIndex),
      terminalPaneSessionIds.length,
    );
    terminalSplitEnabled = true;
    terminalPaneSessionIds.splice(insertIndex, 0, sessionId);
    terminalActivePaneIndex = insertIndex;
    activeTerminalId = sessionId;
  } else if (terminalSplitEnabled && terminalPaneSessionIds.length > 0) {
    const requestedIndex = Number.isInteger(options.paneIndex) ? options.paneIndex : 0;
    const targetIndex = Math.min(
      Math.max(0, requestedIndex),
      terminalPaneSessionIds.length - 1,
    );
    terminalPaneSessionIds[targetIndex] = sessionId;
    terminalActivePaneIndex = targetIndex;
    activeTerminalId = sessionId;
  } else {
    activeTerminalId = sessionId;
  }
  syncWorkspaceTerminalUi();
  setTerminalStatus('');
  terminal.open(paneBody);
  attachTerminalWebglRenderer(terminal, session);
  terminal.attachCustomKeyEventHandler((event) => {
    if (!isTerminalPasteShortcut(event)) return true;
    event.preventDefault();
    if (event.type === 'keydown' && !event.repeat) void pasteIntoTerminal(session);
    return false;
  });
  const focusPaneFromSession = () => {
    if (!terminalSplitEnabled) return;
    const paneIndex = terminalPaneSessionIds.indexOf(sessionId);
    if (paneIndex >= 0) focusTerminalPane(paneIndex);
  };
  pane.addEventListener(
    'contextmenu',
    (event) => openTerminalTabMenu(event, sessionId, { fromPane: true }),
    true,
  );
  pane.addEventListener('pointerdown', focusPaneFromSession);
  pane.addEventListener('focusin', focusPaneFromSession);
  bindTerminalPaneFileDrop(pane, session);
  try {
    fitAddon.fit();
  } catch {
    // 面板尚未完成布局时忽略首次尺寸计算错误。
  }
  terminal.onData((data) => {
    if (!terminalSessions.includes(session) || session.exited) return;
    window.whyWeave.writeTerminal({ id: sessionId, data });
  });
  terminal.onResize(() => {
    if (!terminalSessions.includes(session) || !session.ready || session.exited) return;
    if (session.resizeTimer !== null) clearTimeout(session.resizeTimer);
    session.resizeTimer = setTimeout(() => {
      session.resizeTimer = null;
      if (!terminalSessions.includes(session) || !session.ready || session.exited) return;
      window.whyWeave.resizeTerminal({ id: sessionId, cols: terminal.cols, rows: terminal.rows });
    }, 80);
  });
  let result;
  logTerminalUiEvent('ui-terminal-create-request', {
    sessionId,
    repositoryIndex,
    quickCommandName: quickCommand?.name || null,
    cols: terminal.cols,
    rows: terminal.rows,
  });
  try {
    result = await window.whyWeave.createTerminal({
      sessionId,
      spaceDirectoryName: space.directoryName,
      repositoryIndex,
      cols: terminal.cols,
      rows: terminal.rows,
      ...(quickCommand ? { quickCommand } : {}),
    });
  } catch (error) {
    result = { ok: false, message: '启动终端失败，请重试。' };
    logTerminalUiEvent('ui-terminal-create-error', {
      sessionId,
      message: String(error?.message || error || ''),
    });
  }
  logTerminalUiEvent('ui-terminal-create-response', {
    sessionId,
    ok: Boolean(result?.ok),
    message: result?.message || null,
  });
  if (!terminalSessions.includes(session)) {
    if (result?.ok) {
      try {
        window.whyWeave?.disposeTerminal?.({ id: sessionId });
      } catch {
        // 会话已移除时忽略主进程清理发送错误。
      }
    }
    return null;
  }
  session.pending = false;
  if (!result?.ok) {
    disposeTerminalSession(sessionId, { silent: true });
    const fallback = getActiveTerminalSession();
    if (fallback && !workspaceTerminal.hidden) {
      scheduleTerminalFit();
      fallback.terminal.focus();
    }
    setTerminalStatus(result?.message || '启动终端失败，请重试。');
    return null;
  }
  session.ready = true;
  session.repositoryName = displayNameHint
    || quickCommand?.name
    || (typeof result.repositoryName === 'string' && result.repositoryName.trim()
      ? result.repositoryName.trim()
      : initialName);
  session.cwd = typeof result.cwd === 'string' && result.cwd ? result.cwd : initialCwd;
  session.shell = typeof result.shell === 'string' ? result.shell : '';
  if (Number.isInteger(result.repositoryIndex) && result.repositoryIndex >= 0) {
    session.repositoryIndex = result.repositoryIndex;
  }
  logTerminalUiEvent('ui-terminal-ready', {
    sessionId,
    shell: session.shell,
    cwd: session.cwd,
  });
  syncWorkspaceTerminalUi();
  try {
    window.whyWeave.resizeTerminal({ id: sessionId, cols: terminal.cols, rows: terminal.rows });
  } catch {
    // 启动瞬间窗口关闭时忽略尺寸同步错误。
  }
  scheduleTerminalFit();
  if (activeTerminalId === sessionId && !workspaceTerminal.hidden) terminal.focus();
  return session;
}

// 展开终端面板并打开指定项目仓库根目录对应的新终端会话。
// 输入：repositoryIndex 项目仓库索引；输出：无。
async function openTerminalForProject(repositoryIndex) {
  if (!activeSpace) return;
  workspaceTerminal.hidden = false;
  workspaceTerminalToggle.classList.add('active');
  workspaceTerminalToggle.setAttribute('aria-pressed', 'true');
  applyTerminalHeight();
  await createWorkspaceTerminal(repositoryIndex);
  scheduleTerminalFit();
  getActiveTerminalSession()?.terminal.focus();
}

// 展开终端面板，在第一个项目仓库根目录创建终端并执行快捷命令脚本。
// 输入：launcher 快捷命令 { name, script }；输出：无。
async function openTerminalForQuickCommand(launcher) {
  if (!activeSpace || !launcher || typeof launcher.script !== 'string') return;
  if (!isTerminalLaunchersSupported()) {
    setTerminalStatus('当前平台不支持终端快捷命令。');
    return;
  }
  logTerminalUiEvent('ui-quick-command-open', {
    name: launcher.name,
    scriptLength: launcher.script.length,
    platform: window.whyWeave?.platform || null,
  });
  workspaceTerminal.hidden = false;
  workspaceTerminalToggle.classList.add('active');
  workspaceTerminalToggle.setAttribute('aria-pressed', 'true');
  applyTerminalHeight();
  await createWorkspaceTerminal(0, {
    quickCommand: { name: launcher.name, script: launcher.script },
  });
  scheduleTerminalFit();
  getActiveTerminalSession()?.terminal.focus();
}

// 显示或清除快捷命令弹窗内的状态提示，并区分成功与错误样式。
// 输入：message 提示文本、options.success 是否为成功提示；输出：无。
function setTerminalLauncherStatus(message, options = {}) {
  terminalLaunchersStatus.textContent = message || '';
  terminalLaunchersStatus.hidden = !message;
  terminalLaunchersStatus.classList.toggle('is-success', Boolean(options.success));
}

// 重置快捷命令编辑表单，回到新建状态并清空输入与提示。
// 输入：无；输出：无。
function resetTerminalLauncherEditor() {
  terminalLauncherEditingId = null;
  terminalLauncherNameInput.value = '';
  terminalLauncherScriptInput.value = '';
  terminalLaunchersEditorTitle.textContent = '新建快捷命令';
  terminalLauncherResetButton.textContent = '取消编辑';
  setTerminalLauncherStatus('');
}

// 获取当前作用域已加载的快捷命令列表。
// 输入：无；输出：快捷命令数组。
function getTerminalLauncherEntries() {
  return terminalLauncherEntries[terminalLauncherScope] || [];
}

// 根据当前作用域的快捷命令渲染弹窗左侧列表，并标记正在编辑的条目。
// 输入：无；输出：无。
function renderTerminalLaunchersList() {
  terminalLaunchersList.replaceChildren();
  const entries = getTerminalLauncherEntries();
  terminalLaunchersEmpty.hidden = entries.length > 0;
  for (const launcher of entries) {
    const item = document.createElement('div');
    item.className = 'terminal-launcher-item';
    item.classList.toggle('active', launcher.id === terminalLauncherEditingId);
    const main = document.createElement('button');
    main.type = 'button';
    main.className = 'terminal-launcher-item-main';
    const name = document.createElement('span');
    name.className = 'terminal-launcher-item-name';
    name.textContent = launcher.name;
    const script = document.createElement('span');
    script.className = 'terminal-launcher-item-script';
    script.textContent = String(launcher.script || '').split('\n')[0];
    main.append(name, script);
    main.addEventListener('click', () => selectTerminalLauncherForEdit(launcher.id));
    const actions = document.createElement('div');
    actions.className = 'terminal-launcher-item-actions';
    const edit = document.createElement('button');
    edit.type = 'button';
    edit.className = 'terminal-launcher-item-edit';
    edit.textContent = '编辑';
    edit.title = `编辑快捷命令 ${launcher.name}`;
    edit.setAttribute('aria-label', `编辑快捷命令 ${launcher.name}`);
    edit.addEventListener('click', () => selectTerminalLauncherForEdit(launcher.id));
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'terminal-launcher-item-delete';
    remove.textContent = '删除';
    remove.title = `删除快捷命令 ${launcher.name}`;
    remove.setAttribute('aria-label', `删除快捷命令 ${launcher.name}`);
    remove.addEventListener('click', () => {
      void deleteTerminalLauncherById(launcher.id);
    });
    actions.append(edit, remove);
    item.append(main, actions);
    terminalLaunchersList.append(item);
  }
}

// 选中一条快捷命令并填充到编辑表单。
// 输入：id 快捷命令标识；输出：无。
function selectTerminalLauncherForEdit(id) {
  const launcher = getTerminalLauncherEntries().find((item) => item.id === id);
  if (!launcher) return;
  terminalLauncherEditingId = id;
  terminalLauncherNameInput.value = launcher.name;
  terminalLauncherScriptInput.value = launcher.script;
  terminalLaunchersEditorTitle.textContent = '编辑快捷命令';
  terminalLauncherResetButton.textContent = '取消编辑';
  setTerminalLauncherStatus('');
  renderTerminalLaunchersList();
  terminalLauncherNameInput.focus();
}

// 切换快捷命令弹窗的作用域标签并刷新列表与编辑状态。
// 输入：scope 'global' 或 'space'；输出：无。
function setTerminalLauncherScope(scope) {
  if (scope === 'space' && !activeSpace) return;
  if (scope !== 'global' && scope !== 'space') return;
  terminalLauncherScope = scope;
  terminalLaunchersScopeButtons.forEach((button) => {
    const active = button.dataset.launcherScope === scope;
    button.classList.toggle('active', active);
    button.setAttribute('aria-selected', active ? 'true' : 'false');
  });
  resetTerminalLauncherEditor();
  renderTerminalLaunchersList();
}

// 打开快捷命令管理弹窗，并行加载全局与当前项目空间的快捷命令列表，可选预选作用域并进入指定条目的编辑状态。
// 输入：options.scope 初始作用域 'global' 或 'space'（默认 'global'）、options.editingId 待编辑条目标识；输出：加载完成后的 Promise。
async function openTerminalLaunchersModal(options = {}) {
  if (!activeSpace) return;
  if (!isTerminalLaunchersSupported()) {
    setTerminalStatus('当前平台不支持终端快捷命令。');
    return;
  }
  const requestedScope = options?.scope === 'space' ? 'space' : 'global';
  terminalLaunchersModal.hidden = false;
  terminalLauncherEntries = { global: [], space: [] };
  terminalLauncherScope = requestedScope;
  terminalLaunchersScopeButtons.forEach((button) => {
    const active = button.dataset.launcherScope === requestedScope;
    button.classList.toggle('active', active);
    button.setAttribute('aria-selected', active ? 'true' : 'false');
  });
  resetTerminalLauncherEditor();
  renderTerminalLaunchersList();
  const [globalResult, spaceResult] = await Promise.all([
    fetchTerminalLaunchers('global'),
    fetchTerminalLaunchers('space'),
  ]);
  if (terminalLaunchersModal.hidden) return;
  terminalLauncherEntries.global = globalResult.launchers;
  terminalLauncherEntries.space = spaceResult.launchers;
  const activeResult = requestedScope === 'space' ? spaceResult : globalResult;
  if (!activeResult.ok) setTerminalLauncherStatus(activeResult.message);
  renderTerminalLaunchersList();
  const editingId = typeof options?.editingId === 'string' ? options.editingId : '';
  if (editingId && getTerminalLauncherEntries().some((item) => item.id === editingId)) {
    selectTerminalLauncherForEdit(editingId);
  } else {
    terminalLauncherNameInput.focus();
  }
}

// 关闭快捷命令管理弹窗并清理临时编辑状态。
// 输入：无；输出：无。
function closeTerminalLaunchersModal() {
  terminalLaunchersModal.hidden = true;
  terminalLauncherBusy = false;
  terminalLauncherSaveButton.disabled = false;
  resetTerminalLauncherEditor();
}

// 保存快捷命令编辑表单，成功后刷新列表并清空编辑区。
// 输入：submit 事件；输出：无。
async function saveTerminalLauncherFromForm(event) {
  event.preventDefault();
  if (terminalLauncherBusy) return;
  const name = terminalLauncherNameInput.value.trim();
  const script = terminalLauncherScriptInput.value;
  if (!name) {
    setTerminalLauncherStatus('请输入终端名称。');
    terminalLauncherNameInput.focus();
    return;
  }
  if (!script.trim()) {
    setTerminalLauncherStatus('请输入脚本。');
    terminalLauncherScriptInput.focus();
    return;
  }
  const scope = terminalLauncherScope;
  const spaceDirectoryName = scope === 'space' ? activeSpace?.directoryName : undefined;
  terminalLauncherBusy = true;
  terminalLauncherSaveButton.disabled = true;
  try {
    const result = await window.whyWeave?.saveTerminalLauncher?.({
      scope,
      spaceDirectoryName,
      launcher: {
        ...(terminalLauncherEditingId ? { id: terminalLauncherEditingId } : {}),
        name,
        script,
      },
    });
    if (!result?.ok) {
      setTerminalLauncherStatus(result?.message || '保存快捷命令失败，请重试。');
      return;
    }
    terminalLauncherEntries[scope] = Array.isArray(result.launchers) ? result.launchers : [];
    resetTerminalLauncherEditor();
    renderTerminalLaunchersList();
    setTerminalLauncherStatus('快捷命令已保存。', { success: true });
  } catch {
    setTerminalLauncherStatus('保存快捷命令失败，请重试。');
  } finally {
    terminalLauncherBusy = false;
    terminalLauncherSaveButton.disabled = false;
  }
}

// 删除指定快捷命令，成功后从当前作用域列表移除对应条目。
// 输入：id 快捷命令标识；输出：无。
async function deleteTerminalLauncherById(id) {
  if (terminalLauncherBusy) return;
  const scope = terminalLauncherScope;
  const spaceDirectoryName = scope === 'space' ? activeSpace?.directoryName : undefined;
  terminalLauncherBusy = true;
  try {
    const result = await window.whyWeave?.deleteTerminalLauncher?.({
      scope,
      spaceDirectoryName,
      id,
    });
    if (!result?.ok) {
      setTerminalLauncherStatus(result?.message || '删除快捷命令失败，请重试。');
      return;
    }
    terminalLauncherEntries[scope] = Array.isArray(result.launchers) ? result.launchers : [];
    if (terminalLauncherEditingId === id) resetTerminalLauncherEditor();
    renderTerminalLaunchersList();
    setTerminalLauncherStatus('快捷命令已删除。', { success: true });
  } catch {
    setTerminalLauncherStatus('删除快捷命令失败，请重试。');
  } finally {
    terminalLauncherBusy = false;
  }
}

// 退出终端多窗格分屏：仅改变布局，保留所有终端会话继续运行并恢复为独立顶部标签，焦点落在当前焦点窗格会话。
// 输入：无；输出：无。
function disableTerminalSplit() {
  if (!terminalSplitEnabled) return;
  const focusedId = terminalPaneSessionIds[terminalActivePaneIndex]
    || terminalPaneSessionIds[0]
    || activeTerminalId;
  terminalSplitEnabled = false;
  terminalActivePaneIndex = 0;
  terminalPaneSessionIds = focusedId ? [focusedId] : [];
  activeTerminalId = focusedId || null;
  syncWorkspaceTerminalUi();
  const active = getActiveTerminalSession();
  setTerminalStatus(active?.exited ? '终端进程已退出，点击“重启”可重新打开。' : '');
  scheduleTerminalFit();
  if (active && !workspaceTerminal.hidden) active.terminal.focus();
}

// 参考 VS Code 向右分屏：在目标终端所在窗格右侧插入新窗格并新建独立终端会话，使用新终端默认名称。
// 输入：sessionId 可见窗格中的终端会话标识；输出：无。
async function splitTerminalTabRight(sessionId) {
  hideTerminalTabMenu();
  const clicked = terminalSessions.find((session) => session.id === sessionId);
  if (!clicked || !activeSpace) return;
  const sourcePaneIndex = terminalPaneSessionIds.indexOf(sessionId);
  if (sourcePaneIndex === -1) return;
  const space = activeSpace;
  workspaceTerminal.hidden = false;
  workspaceTerminalToggle.classList.add('active');
  workspaceTerminalToggle.setAttribute('aria-pressed', 'true');
  applyTerminalHeight();
  const insertPaneIndex = sourcePaneIndex + 1;
  await createWorkspaceTerminal(clicked.repositoryIndex, { insertPaneIndex });
  if (activeSpace !== space || !terminalSplitEnabled) return;
  scheduleTerminalFit();
  getActiveTerminalSession()?.terminal.focus();
}

// 展开终端面板：没有会话时默认打开第一个项目根目录，已有会话时聚焦当前激活标签。
// 输入：无；输出：无。
async function openWorkspaceTerminal() {
  if (!activeSpace) return;
  workspaceTerminal.hidden = false;
  workspaceTerminalToggle.classList.add('active');
  workspaceTerminalToggle.setAttribute('aria-pressed', 'true');
  applyTerminalHeight();
  if (terminalSessions.length === 0) {
    await createWorkspaceTerminal(0);
  } else {
    const active = getActiveTerminalSession() || terminalSessions[0];
    activateTerminalSession(active.id);
  }
  scheduleTerminalFit();
  getActiveTerminalSession()?.terminal.focus();
}

// 重启当前激活终端：关闭旧会话后按相同项目根目录、显示名称在相同窗格位置重新创建终端。
// 输入：无；输出：无。
async function restartWorkspaceTerminal() {
  const current = getActiveTerminalSession();
  if (!current || !activeSpace) return;
  const { repositoryIndex, spaceDirectoryName, quickCommand } = current;
  const displayName = current.repositoryName;
  const wasSplit = terminalSplitEnabled;
  const paneIndex = terminalPaneSessionIds.indexOf(current.id);
  const otherPaneIds = terminalPaneSessionIds.filter((id) => id !== current.id);
  disposeTerminalSession(current.id, { silent: true });
  if (!activeSpace || activeSpace.directoryName !== spaceDirectoryName) return;
  setTerminalStatus('');
  const remainingPaneIds = otherPaneIds.filter(
    (id) => terminalSessions.some((session) => session.id === id),
  );
  if (wasSplit && paneIndex >= 0 && remainingPaneIds.length > 0) {
    const insertPaneIndex = Math.min(paneIndex, remainingPaneIds.length);
    terminalSplitEnabled = true;
    terminalPaneSessionIds = remainingPaneIds;
    terminalActivePaneIndex = insertPaneIndex;
    activeTerminalId = null;
    await createWorkspaceTerminal(repositoryIndex, {
      quickCommand,
      displayName,
      insertPaneIndex,
    });
  } else {
    terminalSplitEnabled = false;
    terminalPaneSessionIds = [];
    terminalActivePaneIndex = 0;
    activeTerminalId = null;
    await createWorkspaceTerminal(repositoryIndex, { quickCommand, displayName });
  }
  scheduleTerminalFit();
  getActiveTerminalSession()?.terminal.focus();
}

// 收起终端面板但保留后台会话，便于再次展开继续使用；收起时退出全屏并恢复记录高度。
// 输入：无；输出：无。
function hideWorkspaceTerminal() {
  closeTerminalProjectMenu();
  workspaceTerminal.hidden = true;
  workspaceTerminalToggle.classList.remove('active');
  workspaceTerminalToggle.setAttribute('aria-pressed', 'false');
  if (terminalMaximized) {
    terminalMaximized = false;
    applyTerminalMaximizedState();
  }
}

// 在切换项目空间或返回欢迎页时销毁全部终端会话并收起面板。
// 输入：无；输出：无。
function resetWorkspaceTerminal() {
  hideTerminalTabMenu();
  if (!terminalLaunchersModal.hidden) closeTerminalLaunchersModal();
  disposeAllWorkspaceTerminalSessions();
  hideWorkspaceTerminal();
}

// 将一次终端输出追加到会话缓冲区，并在短暂延迟后统一写入 xterm，以合并拆分发送的 CR/LF。
// 输入：session 终端会话、data 输出的字符串；输出：无。
function queueTerminalOutput(session, data) {
  session.pendingOutput += data;
  if (session.outputFlushTimer !== null) return;
  session.outputFlushTimer = setTimeout(() => {
    session.outputFlushTimer = null;
    flushTerminalOutput(session);
  }, TERMINAL_OUTPUT_BATCH_MS);
}

// 清空会话当前缓冲的终端输出并一次性写入 xterm。
// 输入：session 终端会话；输出：无。
function flushTerminalOutput(session) {
  const data = session.pendingOutput;
  session.pendingOutput = '';
  if (!data) return;
  if (session.outputFlushTimer !== null) {
    clearTimeout(session.outputFlushTimer);
    session.outputFlushTimer = null;
  }
  session.terminal.write(data);
}

// 接收主进程转发的终端输出，按会话暂存后合并写入对应 xterm。
// 输入：payload { id, data }；输出：无。
function handleTerminalData(payload) {
  const session = terminalSessions.find((item) => item.id === payload?.id);
  if (!session || typeof payload?.data !== 'string') return;
  if (!session.firstDataLogged) {
    session.firstDataLogged = true;
    logTerminalUiEvent('ui-terminal-first-data', {
      sessionId: session.id,
      bytes: payload.data.length,
      pending: session.pending,
    });
  }
  queueTerminalOutput(session, payload.data);
}

// 终端进程退出后标记对应会话不可用，先写入待处理输出再按当前界面语言写入退出提示并按需更新标签状态。
// 输入：payload { id, exitCode, signal }；输出：无。
function handleTerminalExit(payload) {
  const session = terminalSessions.find((item) => item.id === payload?.id);
  if (!session) return;
  logTerminalUiEvent('ui-terminal-exit', {
    sessionId: session.id,
    exitCode: payload?.exitCode ?? null,
    signal: payload?.signal ?? null,
  });
  session.exited = true;
  session.ready = false;
  session.pending = false;
  if (!terminalCloseConfirm.hidden && terminalCloseConfirmSessionId === session.id) {
    closeTerminalCloseConfirm(true);
  }
  const code = Number.isInteger(payload?.exitCode) ? payload.exitCode : null;
  const suffix = code === null ? '' : tr('，退出码 {0}', [code]);
  const notice = tr('[终端进程已退出{0}，点击“重启”可重新打开]', [suffix]);
  flushTerminalOutput(session);
  session.terminal.write(`\r\n\x1b[2m${notice}\x1b[0m\r\n`);
  renderWorkspaceTerminalTabs();
  if (session.id === activeTerminalId) {
    setTerminalStatus('终端进程已退出，点击“重启”可重新打开。');
  }
}

// 开始拖动终端顶部手柄调整高度。
// 输入：pointerdown 事件；输出：无。
function startTerminalResize(event) {
  if (event.button !== 0) return;
  const rect = workspaceTerminal.getBoundingClientRect();
  terminalDragState = {
    pointerId: event.pointerId,
    startY: event.clientY,
    startHeight: rect.height,
  };
  workspaceTerminalResizer.setPointerCapture?.(event.pointerId);
  event.preventDefault();
}

// 拖动终端顶部手柄时更新面板高度并限制在可视范围内。
// 输入：pointermove 事件；输出：无。
function moveTerminalResize(event) {
  if (!terminalDragState || event.pointerId !== terminalDragState.pointerId) return;
  const mainHeight = workspaceTerminal.parentElement?.clientHeight || window.innerHeight;
  const maxHeight = Math.max(140, Math.min(window.innerHeight * 0.7, mainHeight - 140));
  const nextHeight = terminalDragState.startHeight + (terminalDragState.startY - event.clientY);
  terminalHeight = Math.round(Math.min(maxHeight, Math.max(140, nextHeight)));
  applyTerminalHeight();
  scheduleTerminalFit();
}

// 结束终端高度拖动并释放指针捕获。
// 输入：pointerup 或 pointercancel 事件；输出：无。
function endTerminalResize(event) {
  if (!terminalDragState) return;
  if (event && workspaceTerminalResizer.hasPointerCapture?.(event.pointerId)) {
    workspaceTerminalResizer.releasePointerCapture(event.pointerId);
  }
  terminalDragState = null;
  scheduleTerminalFit();
}

// 把指定阅读器窗格激活标签的滚动偏移记录到标签自身，便于切换标签与导航恢复。
// 输入：pane 窗格标识；输出：无。
function storeReaderPaneScroll(pane) {
  const tab = getReaderPaneActiveTab(pane);
  if (!tab) return;
  const view = readerPaneViews[pane];
  if (isMarkdownReaderTab(tab) && tab.mode === 'preview') {
    tab.previewScrollTop = Math.max(0, Math.round(Number(view.preview.scrollTop) || 0));
    return;
  }
  const editor = readerPaneEditors[pane] || null;
  if (!editor || editor.getModel() !== tab.model) return;
  const scroll = getReaderScrollState(pane);
  tab.scrollTop = scroll.scrollTop;
  tab.scrollLeft = scroll.scrollLeft;
}

// 把当前焦点窗格激活标签的滚动偏移记录到标签自身。
// 输入：无；输出：无。
function storeActiveReaderScroll() {
  storeReaderPaneScroll(readerActivePane);
}

// 读取指定窗格激活标签的滚动位置，兼容 getScrollTop/getScrollLeft 与 getScrollPosition。
// 输入：pane 窗格标识；输出：{ scrollTop, scrollLeft }。
function getReaderScrollState(pane = readerActivePane) {
  const tab = getReaderPaneActiveTab(pane);
  const editor = readerPaneEditors[pane] || null;
  if (!tab || !editor || editor.getModel() !== tab.model) {
    return { scrollTop: 0, scrollLeft: 0 };
  }
  try {
    if (typeof editor.getScrollTop === 'function' && typeof editor.getScrollLeft === 'function') {
      return {
        scrollTop: Math.max(0, Math.round(Number(editor.getScrollTop()) || 0)),
        scrollLeft: Math.max(0, Math.round(Number(editor.getScrollLeft()) || 0)),
      };
    }
    const position = typeof editor.getScrollPosition === 'function'
      ? editor.getScrollPosition()
      : null;
    return {
      scrollTop: Math.max(0, Math.round(Number(position?.scrollTop) || 0)),
      scrollLeft: Math.max(0, Math.round(Number(position?.scrollLeft) || 0)),
    };
  } catch {
    return { scrollTop: 0, scrollLeft: 0 };
  }
}

// 将保存的滚动偏移应用到指定窗格激活标签，并在下一帧布局完成后再次校正。
// 输入：position { scrollTop, scrollLeft }，pane 窗格标识；输出：无。
function applyReaderScrollPosition(position, pane = readerActivePane) {
  const tab = getReaderPaneActiveTab(pane);
  if (!tab) return;
  const view = readerPaneViews[pane];
  const scrollTop = Math.max(0, Number(position?.scrollTop) || 0);
  const scrollLeft = Math.max(0, Number(position?.scrollLeft) || 0);
  if (isMarkdownReaderTab(tab) && tab.mode === 'preview') {
    tab.previewScrollTop = Math.round(scrollTop);
    const applyPreview = () => {
      if (readerPaneTabKeys[pane] !== tab.key || tab.mode !== 'preview') return;
      view.preview.scrollTop = scrollTop;
    };
    applyPreview();
    requestAnimationFrame(applyPreview);
    return;
  }
  const editor = readerPaneEditors[pane] || null;
  if (!editor || editor.getModel() !== tab.model) return;
  tab.scrollTop = Math.round(scrollTop);
  tab.scrollLeft = Math.round(scrollLeft);
  const apply = () => {
    if (readerPaneEditors[pane] !== editor || editor.getModel() !== tab.model) return;
    if (readerPaneTabKeys[pane] !== tab.key) return;
    try {
      editor.layout();
      editor.setScrollPosition({ scrollTop, scrollLeft });
    } catch {
      // 编辑器已切换或释放时忽略滚动恢复错误。
    }
  };
  apply();
  requestAnimationFrame(apply);
}

// 生成标签当前显示模式下的滚动快照：预览模式只保存纵向位置，源码模式保留横纵偏移。
// 输入：tab 阅读器标签；输出：{ scrollTop, scrollLeft }。
function getReaderTabScrollSnapshot(tab) {
  if (isMarkdownReaderTab(tab) && tab.mode === 'preview') {
    return {
      scrollTop: Math.max(0, Math.round(Number(tab.previewScrollTop) || 0)),
      scrollLeft: 0,
    };
  }
  return {
    scrollTop: Math.max(0, Math.round(Number(tab.scrollTop) || 0)),
    scrollLeft: Math.max(0, Math.round(Number(tab.scrollLeft) || 0)),
  };
}

// 根据当前空间、工作区页面、变更详情与阅读器标签状态生成待持久化的页面位置快照。
// 输入：无；输出：符合 navigation-state 结构的对象。
function buildNavigationStateSnapshot() {
  const spaces = { ...(navigationState.spaces || {}) };
  const showSpace = Boolean(activeSpace) && !spaceView.hidden;
  if (showSpace) {
    const directoryName = activeSpace.directoryName;
    const previous = spaces[directoryName] || { view: 'reader', changeRecordId: null, reader: null };
    const activeTab = getActiveReaderTab();
    let reader = previous.reader || null;
    if (activeTab) {
      storeActiveReaderScroll();
      const tabs = openReaderTabs.map((tab) => {
        const scroll = getReaderTabScrollSnapshot(tab);
        return {
          repositoryIndex: tab.repositoryIndex,
          relativePath: tab.entry.path,
          scrollTop: scroll.scrollTop,
          scrollLeft: scroll.scrollLeft,
        };
      });
      const activeScroll = getReaderTabScrollSnapshot(activeTab);
      reader = {
        repositoryIndex: activeTab.repositoryIndex,
        relativePath: activeTab.entry.path,
        scrollTop: activeScroll.scrollTop,
        scrollLeft: activeScroll.scrollLeft,
        tabs,
      };
    } else if (activeWorkspaceView === 'reader') {
      reader = null;
    }
    spaces[directoryName] = {
      view: activeWorkspaceView || 'reader',
      changeRecordId: activeWorkspaceView === 'change-detail'
        ? (activeChangeRecord?.id || null)
        : null,
      reader,
    };
  }
  return {
    version: 1,
    lastSpaceDirectoryName: showSpace ? activeSpace.directoryName : null,
    spaces,
  };
}

// 立即生成并发送页面位置快照，同时取消尚未执行的防抖保存任务。
// 输入：无；输出：无。
function flushNavigationStateSave() {
  if (navigationSaveTimer !== null) {
    clearTimeout(navigationSaveTimer);
    navigationSaveTimer = null;
  }
  if (!navigationStateLoaded) return;
  const snapshot = buildNavigationStateSnapshot();
  navigationState = snapshot;
  try {
    window.whyWeave?.saveNavigationState?.(snapshot);
  } catch {
    // 页面位置持久化失败不应影响正常导航。
  }
}

// 防抖保存页面位置；恢复状态期间跳过，避免中间态覆盖已保存的页面位置。
// 输入：options.immediate 为 true 时立即保存；输出：无。
function scheduleNavigationStateSave(options = {}) {
  if (!navigationStateLoaded || (isRestoringNavigation && !options.force)) return;
  if (options.immediate) {
    flushNavigationStateSave();
    return;
  }
  if (navigationSaveTimer !== null) clearTimeout(navigationSaveTimer);
  navigationSaveTimer = setTimeout(() => {
    navigationSaveTimer = null;
    flushNavigationStateSave();
  }, 250);
}

// 等待记录加载完成后重新打开之前停留的变更详情，记录不存在时保留在列表页。
// 输入：space 当前项目空间、recordId 记录标识与 restoreToken 恢复令牌；输出：Promise。
async function restoreChangeDetailLocation(space, recordId, restoreToken) {
  if (typeof recordId !== 'string' || !recordId) return;
  await loadChangeRecords();
  if (restoreToken !== navigationRestoreToken || activeSpace !== space) return;
  const record = changeRecords.find((item) => item.id === recordId);
  if (record) openChangeDetail(record, null);
}

// 按保存的页面位置恢复工作区视图，并在阅读器视图中重新打开所有标签、激活原标签与滚动位置。
// 输入：space 当前项目空间与 restoreToken 恢复令牌；输出：Promise。
async function restoreSpaceViewLocation(space, restoreToken) {
  const saved = navigationState.spaces?.[space.directoryName] || null;
  const savedView = saved?.view || 'reader';
  if (savedView === 'search') {
    setWorkspaceView('search');
    void loadChangeRecords();
    return;
  }
  if (savedView === 'change') {
    setWorkspaceView('change');
    return;
  }
  if (savedView === 'change-detail') {
    setWorkspaceView('change');
    await restoreChangeDetailLocation(space, saved.changeRecordId, restoreToken);
    return;
  }
  if (savedView === 'project-diff') {
    setWorkspaceView('project-diff');
    void loadChangeRecords();
    return;
  }
  if (savedView === 'project-materials') {
    setWorkspaceView('project-materials');
    void loadChangeRecords();
    return;
  }
  setWorkspaceView('reader');
  void loadChangeRecords();
  const reader = saved?.reader;
  if (!reader) return;
  if (
    !Number.isInteger(reader.repositoryIndex)
    || reader.repositoryIndex < 0
    || reader.repositoryIndex >= space.repositories.length
  ) {
    return;
  }
  if (typeof reader.relativePath !== 'string' || !reader.relativePath) return;
  const savedTabs = Array.isArray(reader.tabs) && reader.tabs.length > 0 ? reader.tabs : [reader];
  for (const savedTab of savedTabs) {
    if (
      !savedTab
      || !Number.isInteger(savedTab.repositoryIndex)
      || savedTab.repositoryIndex < 0
      || savedTab.repositoryIndex >= space.repositories.length
    ) {
      continue;
    }
    if (typeof savedTab.relativePath !== 'string' || !savedTab.relativePath) continue;
    const entry = {
      path: savedTab.relativePath,
      name: savedTab.relativePath.split('/').at(-1),
    };
    const opened = await openReaderFile(savedTab.repositoryIndex, entry);
    if (restoreToken !== navigationRestoreToken || activeSpace !== space) return;
    if (!opened) continue;
    const savedScrollTop = Math.max(0, Math.round(Number(savedTab.scrollTop) || 0));
    const savedScrollLeft = Math.max(0, Math.round(Number(savedTab.scrollLeft) || 0));
    if (isMarkdownReaderTab(opened) && opened.mode === 'preview') {
      opened.previewScrollTop = savedScrollTop;
    } else {
      opened.scrollTop = savedScrollTop;
      opened.scrollLeft = savedScrollLeft;
    }
    if (activeReaderTabKey === opened.key) {
      applyReaderScrollPosition({ scrollTop: savedScrollTop, scrollLeft: savedScrollLeft });
    }
  }
  const activeKey = getReaderTabKey(reader.repositoryIndex, reader.relativePath);
  const activeTab = openReaderTabs.find((tab) => tab.key === activeKey);
  if (!activeTab) return;
  const restoredScrollTop = Math.max(0, Math.round(Number(reader.scrollTop) || 0));
  const restoredScrollLeft = Math.max(0, Math.round(Number(reader.scrollLeft) || 0));
  if (isMarkdownReaderTab(activeTab) && activeTab.mode === 'preview') {
    activeTab.previewScrollTop = restoredScrollTop;
  } else {
    activeTab.scrollTop = restoredScrollTop;
    activeTab.scrollLeft = restoredScrollLeft;
  }
  activateReaderTab(activeKey);
  applyReaderScrollPosition(reader);
}

// 读取本地保存的页面位置并自动打开最近空间，失败或状态缺失时停留在欢迎页。
// 输入：无；输出：Promise。
async function initializeNavigationState() {
  if (typeof window.whyWeave?.getNavigationState === 'function') {
    try {
      const result = await window.whyWeave.getNavigationState();
      if (result?.ok && result.state && typeof result.state === 'object') {
        navigationState = result.state;
      }
    } catch {
      // 读取失败时使用默认空状态启动。
    }
  }
  navigationStateLoaded = true;
  await refreshSpaces();
  if (openWelcomeOnStartup) {
    document.title = 'WhyWeave';
    return;
  }
  const lastSpaceDirectoryName = navigationState?.lastSpaceDirectoryName;
  if (typeof lastSpaceDirectoryName !== 'string' || !lastSpaceDirectoryName) return;
  const opened = await openSpace(lastSpaceDirectoryName);
  if (!opened) {
    navigationState = { ...navigationState, lastSpaceDirectoryName: null };
    flushNavigationStateSave();
  }
}

// 展示空间工作台；按保存的页面位置恢复工作区视图、阅读器文件与滚动状态。
async function renderSpaceView(space) {
  const restoreToken = ++navigationRestoreToken;
  isRestoringNavigation = true;
  hasEnteredSpaceInWindow = true;
  document.title = `${space.name} - WhyWeave`;
  try {
    window.location.hash = '';
    readerExplorerName.textContent = space.name;
    readerExplorerName.title = space.name;
    workspaceChangeSpaceName.textContent = space.name;
    projectDiffSpaceName.textContent = space.name;
    workspaceMaterialsSpaceName.textContent = space.name;
    workspaceSearchSpaceName.textContent = space.name;
    activeSpace = space;
    activeWorkspaceView = 'reader';
    resetReader();
    clearWorkspaceSearch();
    resetChangeView();
    resetProjectDiffView();
    resetWorkspaceTerminal();
    renderProjectDiffRepoOptions(space);
    renderReaderRepositories(space);
    if (typeof window.whyWeave?.watchReaderSpace === 'function') {
      void window.whyWeave.watchReaderSpace({ spaceDirectoryName: space.directoryName })
        .catch(() => {});
    }
    welcomeView.hidden = true;
    spaceView.hidden = false;
    await restoreSpaceViewLocation(space, restoreToken);
    window.scrollTo(0, 0);
  } finally {
    if (restoreToken === navigationRestoreToken) isRestoringNavigation = false;
  }
  if (restoreToken === navigationRestoreToken) {
    scheduleNavigationStateSave({ immediate: true });
  }
}

function showWelcomeView() {
  flushNavigationStateSave();
  clearReaderTreeRefreshQueue();
  if (typeof window.whyWeave?.unwatchReaderSpace === 'function') {
    void window.whyWeave.unwatchReaderSpace().catch(() => {});
  }
  spaceView.hidden = true;
  welcomeView.hidden = false;
  document.title = 'WhyWeave';
  resetWorkspaceTerminal();
  window.location.hash = '';
  window.scrollTo(0, 0);
  flushNavigationStateSave();
  refreshSpaces();
}

// 关闭“全部项目空间”弹窗，与新建空间弹层共用 hash 路由。
function closeAllSpacesView() {
  window.location.hash = '';
}

function joinToolNames(names) {
  if (names.length <= 1) return names[0] || '';
  if (activeLanguage === 'en') {
    if (names.length === 2) return `${names[0]} and ${names[1]}`;
    return `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;
  }
  if (names.length === 2) return `${names[0]} 和 ${names[1]}`;
  return `${names.slice(0, -1).join('、')} 和 ${names.at(-1)}`;
}

function getToolKindLabel(tool) {
  const labels = [];
  if (tool.kinds.includes('ide')) labels.push('IDE');
  if (tool.kinds.includes('cli')) labels.push(tr('命令行'));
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
  meta.textContent = tr('{0} · 全局配置 {1}', [getToolKindLabel(tool), tool.configDisplayPath]);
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

function getProjectInstructionStatusLabel(status) {
  if (status === 'configured') return tr('已包含指令');
  if (status === 'missing-file') return tr('未找到 AGENTS.md');
  if (status === 'missing-instruction') return tr('AGENTS.md 缺少指令');
  if (status === 'claude-import-only') return tr('CLAUDE.md 未导入');
  if (status === 'error') return tr('检查失败');
  return tr('待检测');
}

function getProjectInstructionActionLabel(action) {
  if (action === 'create') return tr('创建文件');
  if (action === 'append') return tr('追加指令区块');
  if (action === 'append-import') return tr('追加 @AGENTS.md 导入');
  return tr('写入');
}

function getProjectInstructionFileHint(action) {
  if (action === 'create') return tr('将创建该文件并写入以下内容：');
  if (action === 'append') return tr('将在现有文件末尾追加以下内容，不会覆盖原有内容：');
  return tr('将在现有 CLAUDE.md 末尾追加以下导入，不会覆盖原有内容：');
}

// 汇总仓库的检测结果或待写入动作，用来在列表中解释当前状态。
// 输入：repository 仓库检测结果；输出：面向用户的状态说明文本。
function getProjectInstructionPlanSummary(repository) {
  if (!repository.ok) return repository.message || tr('检查项目指令失败。');
  if (repository.status === 'configured') return tr('AGENTS.md 已包含作者说明指令。');
  const files = Array.isArray(repository.files) ? repository.files : [];
  if (files.length === 0) return tr('无需处理。');
  const separator = activeLanguage === 'en' ? '; ' : '；';
  return files.map((file) => {
    if (file.action === 'create') return tr('创建 {0}', [file.relativePath]);
    if (file.action === 'append') return tr('向 {0} 追加指令区块', [file.relativePath]);
    if (file.action === 'append-import') return tr('向 {0} 追加 @AGENTS.md 导入', [file.relativePath]);
    return tr('更新 {0}', [file.relativePath]);
  }).join(separator);
}

function showProjectInstructionStatus(message, isError = false) {
  projectInstructionStatus.textContent = message;
  projectInstructionStatus.classList.toggle('is-error', isError);
  projectInstructionStatus.hidden = !message;
}

function showProjectInstructionModalStatus(message, isError = false) {
  projectInstructionModalStatus.textContent = message;
  projectInstructionModalStatus.classList.toggle('is-error', isError);
  projectInstructionModalStatus.hidden = !message;
}

// 创建单个项目仓库的指令检测行，展示路径、状态说明和按需出现的初始化按钮。
// 输入：repository 仓库检测结果、options.showAction 是否显示行内操作按钮；输出：列表行元素。
function createProjectInstructionRow(repository, options = {}) {
  const { showAction = true } = options;
  const row = document.createElement('div');
  row.className = `project-instruction-row${repository.ok ? '' : ' is-error'}`;

  const copy = document.createElement('div');
  copy.className = 'project-instruction-copy';
  const title = document.createElement('div');
  title.className = 'project-instruction-title';
  const name = document.createElement('strong');
  name.textContent = repository.name || tr('未命名仓库');
  const state = document.createElement('span');
  state.className = `project-instruction-state ${repository.status || 'error'}`;
  state.textContent = getProjectInstructionStatusLabel(repository.status);
  title.append(name, state);

  const repoPath = document.createElement('span');
  repoPath.className = 'project-instruction-path';
  repoPath.textContent = repository.path || '';
  const detail = document.createElement('span');
  detail.className = 'project-instruction-detail';
  detail.textContent = getProjectInstructionPlanSummary(repository);
  copy.append(title, repoPath, detail);
  row.append(copy);

  if (
    showAction
    && repository.ok
    && Array.isArray(repository.files)
    && repository.files.length > 0
  ) {
    const actionButton = document.createElement('button');
    actionButton.type = 'button';
    actionButton.className = 'hook-setup-reinstall project-instruction-action';
    actionButton.textContent = tr(
      repository.status === 'claude-import-only' ? '同步 CLAUDE.md' : '初始化指令',
    );
    actionButton.addEventListener('click', () => openProjectInstructionModal(repository));
    row.append(actionButton);
  }
  return row;
}

function renderProjectInstructionList() {
  projectInstructionList.replaceChildren(
    ...projectInstructionRepositories.map((repository) => createProjectInstructionRow(repository)),
  );
  projectInstructionEmpty.hidden = projectInstructionRepositories.length > 0;
}

function setProjectInstructionModalBusy(busy) {
  projectInstructionModalConfirm.disabled = busy;
  projectInstructionModalConfirm.textContent = busy ? tr('正在写入…') : tr('确认写入');
  projectInstructionModalClose.disabled = busy;
  projectInstructionModalCancel.disabled = busy;
}

// 打开写入前确认弹窗，逐文件展示目标路径、动作和将要追加的完整内容。
// 输入：repository 待初始化的仓库检测结果；输出：无。
function openProjectInstructionModal(repository) {
  if (!repository?.ok || !Array.isArray(repository.files) || repository.files.length === 0) return;
  pendingProjectInstruction = repository;
  showProjectInstructionModalStatus('');
  projectInstructionModalSummary.textContent = tr('将为仓库“{0}”写入以下文件：', [
    repository.name || repository.path,
  ]);

  const pathLine = document.createElement('p');
  pathLine.className = 'project-instruction-modal-path';
  pathLine.textContent = repository.path;
  const fileNodes = repository.files.map((file) => {
    const section = document.createElement('section');
    section.className = 'project-instruction-file';
    const head = document.createElement('header');
    head.className = 'project-instruction-file-head';
    const relativePath = document.createElement('strong');
    relativePath.textContent = file.relativePath;
    const action = document.createElement('span');
    action.className = 'project-instruction-file-action';
    action.textContent = getProjectInstructionActionLabel(file.action);
    head.append(relativePath, action);
    const hint = document.createElement('p');
    hint.className = 'project-instruction-file-hint';
    hint.textContent = getProjectInstructionFileHint(file.action);
    const preview = document.createElement('pre');
    preview.className = 'project-instruction-preview';
    preview.textContent = file.previewContent;
    section.append(head, hint, preview);
    return section;
  });
  projectInstructionModalBody.replaceChildren(pathLine, ...fileNodes);
  setProjectInstructionModalBusy(false);
  projectInstructionModal.hidden = false;
  projectInstructionModalConfirm.focus();
}

function closeProjectInstructionModal(force = false) {
  if (isInitializingProjectInstruction && !force) return;
  pendingProjectInstruction = null;
  projectInstructionModal.hidden = true;
  projectInstructionModalBody.replaceChildren();
  showProjectInstructionModalStatus('');
}

function showProjectInstructionOnboardingStatus(message, isError = false) {
  projectInstructionOnboardingStatus.textContent = message;
  projectInstructionOnboardingStatus.classList.toggle('is-error', isError);
  projectInstructionOnboardingStatus.hidden = !message;
}

function setProjectInstructionOnboardingBusy(busy) {
  projectInstructionOnboardingConfirm.disabled = busy;
  projectInstructionOnboardingConfirm.textContent = busy
    ? tr('正在初始化…')
    : tr('初始化 {0} 个仓库', [pendingOnboardingProjectInstructions.length]);
  projectInstructionOnboardingLater.disabled = busy;
  projectInstructionOnboardingClose.disabled = busy;
}

// 渲染新空间创建后的项目指令待初始化列表，并按需展示统一的指令内容预览。
// 输入：repositories 需要初始化的仓库检测结果；输出：无。
function renderProjectInstructionOnboardingBody(repositories) {
  const note = document.createElement('p');
  note.className = 'project-instruction-note';
  note.textContent = tr(
    '初始化只会创建或向 AGENTS.md 追加受管指令区块；已有 CLAUDE.md 时补充 @AGENTS.md 导入，不会覆盖原有内容。',
  );
  const rows = repositories.map((repository) => (
    createProjectInstructionRow(repository, { showAction: false })
  ));
  const children = [note, ...rows];
  const hasInstructionWrites = repositories.some((repository) => (
    Array.isArray(repository.files)
    && repository.files.some((file) => file.action !== 'append-import')
  ));
  if (hasInstructionWrites && projectInstructionTemplate) {
    const details = document.createElement('details');
    details.className = 'project-instruction-onboarding-preview';
    const summary = document.createElement('summary');
    summary.textContent = tr('查看将要写入的指令内容');
    const preview = document.createElement('pre');
    preview.className = 'project-instruction-preview';
    preview.textContent = projectInstructionTemplate;
    details.append(summary, preview);
    children.push(details);
  }
  projectInstructionOnboardingBody.replaceChildren(...children);
}

function openProjectInstructionOnboarding(repositories) {
  if (!Array.isArray(repositories) || repositories.length === 0) return;
  pendingOnboardingProjectInstructions = repositories;
  showProjectInstructionOnboardingStatus('');
  projectInstructionOnboardingSummary.textContent = tr(
    '检测到 {0} 个新仓库尚未配置作者说明指令。',
    [repositories.length],
  );
  renderProjectInstructionOnboardingBody(repositories);
  projectInstructionOnboardingLater.textContent = tr('稍后处理');
  projectInstructionOnboardingLater.hidden = false;
  projectInstructionOnboardingConfirm.hidden = false;
  setProjectInstructionOnboardingBusy(false);
  projectInstructionOnboardingModal.hidden = false;
  projectInstructionOnboardingConfirm.focus();
}

function closeProjectInstructionOnboarding(force = false) {
  if (isInitializingProjectInstructionOnboarding && !force) return;
  pendingOnboardingProjectInstructions = [];
  projectInstructionOnboardingModal.hidden = true;
  projectInstructionOnboardingBody.replaceChildren();
  showProjectInstructionOnboardingStatus('');
}

function showProjectInstructionOnboardingCompleted(count) {
  showProjectInstructionOnboardingStatus(
    tr('已初始化 {0} 个仓库的项目指令。', [count]),
    false,
  );
  const hint = document.createElement('p');
  hint.className = 'project-instruction-note';
  hint.textContent = tr('请在下一轮编码会话中让 AI 按 AGENTS.md 指令输出作者说明。');
  projectInstructionOnboardingBody.replaceChildren(hint);
  projectInstructionOnboardingLater.textContent = tr('关闭');
  projectInstructionOnboardingLater.hidden = false;
  projectInstructionOnboardingLater.disabled = false;
  projectInstructionOnboardingConfirm.hidden = true;
  projectInstructionOnboardingClose.disabled = false;
}

// 逐个初始化新空间创建时待处理的仓库，并反馈全部成功、部分失败或失败信息。
// 输入：无；输出：初始化完成后的 Promise。
async function confirmProjectInstructionOnboarding() {
  if (
    isInitializingProjectInstructionOnboarding
    || pendingOnboardingProjectInstructions.length === 0
  ) {
    return;
  }
  const targets = [...pendingOnboardingProjectInstructions];
  isInitializingProjectInstructionOnboarding = true;
  showProjectInstructionOnboardingStatus('');
  setProjectInstructionOnboardingBusy(true);
  const succeeded = [];
  const failed = [];
  for (const repository of targets) {
    try {
      const result = await window.whyWeave.initializeProjectInstruction(repository.path);
      if (result?.ok) succeeded.push(repository);
      else failed.push({ repository, message: result?.message || tr('写入项目指令失败，请重试。') });
    } catch (error) {
      failed.push({ repository, message: error?.message || tr('写入项目指令失败，请重试。') });
    }
  }
  isInitializingProjectInstructionOnboarding = false;
  if (failed.length === 0) {
    pendingOnboardingProjectInstructions = [];
    showProjectInstructionOnboardingCompleted(succeeded.length);
    return;
  }
  pendingOnboardingProjectInstructions = failed.map((item) => item.repository);
  projectInstructionOnboardingSummary.textContent = tr('以下新仓库初始化失败，请重试：');
  renderProjectInstructionOnboardingBody(pendingOnboardingProjectInstructions);
  const separator = activeLanguage === 'en' ? ', ' : '、';
  const details = failed
    .map((item) => `${item.repository.name}: ${item.message}`)
    .join(separator);
  const message = succeeded.length > 0
    ? tr('已初始化 {0} 个仓库，以下仓库初始化失败：{1}', [succeeded.length, details])
    : tr('以下仓库初始化失败：{0}', [details]);
  showProjectInstructionOnboardingStatus(message, true);
  setProjectInstructionOnboardingBusy(false);
}

// 项目空间创建完成后检测新加入仓库的 AGENTS.md / CLAUDE.md，缺失作者说明指令时弹出引导。
// 输入：space 新建项目空间对象；输出：检测完成后的 Promise。
async function maybeShowProjectInstructionOnboarding(space) {
  const repositories = Array.isArray(space?.repositories) ? space.repositories : [];
  if (repositories.length === 0) return;
  try {
    const result = await window.whyWeave.scanProjectInstructions();
    if (!result?.ok) return;
    if (typeof result.template === 'string') projectInstructionTemplate = result.template;
    const keys = new Set(
      repositories
        .filter((repository) => typeof repository?.path === 'string')
        .map((repository) => getRepositoryKey(repository.path)),
    );
    const pending = (Array.isArray(result.repositories) ? result.repositories : []).filter((repository) => (
      typeof repository?.path === 'string'
      && keys.has(getRepositoryKey(repository.path))
      && repository.ok
      && Array.isArray(repository.files)
      && repository.files.length > 0
    ));
    if (pending.length > 0) openProjectInstructionOnboarding(pending);
  } catch {
    // 初始化引导失败不阻塞项目空间创建和打开。
  }
}

// 重新扫描项目空间仓库，刷新指令检测列表并保存可供复制的指令模板。
// 输入：无；输出：扫描完成后的 Promise。
async function loadProjectInstructions() {
  if (isLoadingProjectInstructions) return;
  isLoadingProjectInstructions = true;
  projectInstructionRefresh.disabled = true;
  projectInstructionCopy.disabled = true;
  showProjectInstructionStatus('');
  try {
    const result = await window.whyWeave.scanProjectInstructions();
    if (!result?.ok) {
      projectInstructionRepositories = [];
      projectInstructionTemplate = '';
      renderProjectInstructionList();
      showProjectInstructionStatus(result?.message || tr('无法扫描项目空间。'), true);
      return;
    }
    projectInstructionRepositories = Array.isArray(result.repositories) ? result.repositories : [];
    projectInstructionTemplate = typeof result.template === 'string' ? result.template : '';
    renderProjectInstructionList();
  } catch {
    showProjectInstructionStatus(tr('检测项目指令时发生错误，请重试。'), true);
  } finally {
    isLoadingProjectInstructions = false;
    projectInstructionRefresh.disabled = false;
    projectInstructionCopy.disabled = !projectInstructionTemplate;
  }
}

async function copyProjectInstructionTemplate() {
  if (!projectInstructionTemplate) {
    showProjectInstructionStatus(tr('尚未获取项目指令模板，请先刷新检测。'), true);
    return;
  }
  try {
    const result = await window.whyWeave.copyText(projectInstructionTemplate);
    if (!result?.ok) throw new Error(result?.message || '');
    showProjectInstructionStatus(tr('已复制作者说明指令模板。'), false);
  } catch {
    showProjectInstructionStatus(tr('复制失败，请重试。'), true);
  }
}

// 在用户确认后写入缺失的指令区块或 CLAUDE.md 导入，完成后刷新检测状态。
// 输入：无；输出：写入完成后的 Promise。
async function confirmProjectInstructionInitialization() {
  if (isInitializingProjectInstruction || !pendingProjectInstruction) return;
  const target = pendingProjectInstruction;
  isInitializingProjectInstruction = true;
  showProjectInstructionModalStatus('');
  setProjectInstructionModalBusy(true);
  try {
    const result = await window.whyWeave.initializeProjectInstruction(target.path);
    if (!result?.ok) throw new Error(result?.message || tr('写入项目指令失败，请重试。'));
    const written = Array.isArray(result.files) ? result.files : [];
    const message = written.length > 0
      ? tr('已初始化项目指令：{0} 个文件。', [written.length])
      : tr('项目指令已是最新，无需写入。');
    isInitializingProjectInstruction = false;
    setProjectInstructionModalBusy(false);
    closeProjectInstructionModal(true);
    await loadProjectInstructions();
    showProjectInstructionStatus(message, false);
  } catch (error) {
    showProjectInstructionModalStatus(
      error?.message || tr('写入项目指令失败，请重试。'),
      true,
    );
  } finally {
    if (isInitializingProjectInstruction) {
      isInitializingProjectInstruction = false;
      setProjectInstructionModalBusy(false);
    }
  }
}

// 加载 Hook 配置面板：重置选择与状态，读取本机工具列表后渲染可安装项。
async function loadHookSettingsPanel() {
  resetHookToolSelection();
  renderHookToolList();
  showHookSetupStatus('');
  await Promise.all([fetchHookTools(), loadProjectInstructions()]);
  resetHookToolSelection();
  renderHookToolList();
}

function getLanguageDisplayName(language) {
  return language === 'zh' ? tr('简体中文') : 'English';
}

function showLanguageSettingsStatus(message, isError = false) {
  languageSettingsStatus.textContent = message;
  languageSettingsStatus.classList.toggle('is-error', isError);
  languageSettingsStatus.hidden = !message;
}

// 同步语言设置面板的单选状态、系统语言提示和重启按钮可用性。
// 输入：result 主进程返回的语言设置状态；输出：无。
function applyLanguageSettingsSelection(result) {
  const preference = ['system', 'zh', 'en'].includes(result?.preference)
    ? result.preference
    : 'system';
  languagePreferenceInputs.forEach((input) => {
    input.checked = input.value === preference;
  });
  const systemLanguage = result?.systemLanguage === 'zh' ? 'zh' : 'en';
  const currentLanguage = result?.currentLanguage === 'zh' ? 'zh' : 'en';
  languageSystemHint.textContent = `${tr('当前界面语言：{0}', [getLanguageDisplayName(currentLanguage)])} · ${tr('当前系统语言：{0}', [getLanguageDisplayName(systemLanguage)])}`;
  languageSettingsState = result || null;
}

// 加载语言设置面板并显示当前偏好、系统语言和运行时语言。
// 输入：无；输出：加载完成后的 Promise。
async function loadLanguageSettingsPanel() {
  languageSettingsSaving = false;
  showLanguageSettingsStatus('');
  languagePreferenceInputs.forEach((input) => { input.disabled = true; });
  languageSettingsRestart.disabled = true;
  try {
    const result = await window.whyWeave.getLanguageSettings();
    if (!result?.ok) {
      showLanguageSettingsStatus(result?.message || '读取语言设置失败，请重试。', true);
      return;
    }
    applyLanguageSettingsSelection(result);
    languageSettingsRestart.disabled = true;
  } catch {
    showLanguageSettingsStatus('读取语言设置失败，请重试。', true);
  } finally {
    languagePreferenceInputs.forEach((input) => { input.disabled = false; });
  }
}

// 保存语言偏好并提示是否需要重启；保存成功后按结果启用重启按钮。
// 输入：preference 'system'、'zh' 或 'en'；输出：保存完成后的 Promise。
async function saveLanguagePreference(preference) {
  if (languageSettingsSaving) return;
  languageSettingsSaving = true;
  languagePreferenceInputs.forEach((input) => { input.disabled = true; });
  languageSettingsRestart.disabled = true;
  showLanguageSettingsStatus('正在保存语言设置…');
  try {
    const result = await window.whyWeave.saveLanguagePreference(preference);
    if (!result?.ok) {
      if (languageSettingsState) applyLanguageSettingsSelection(languageSettingsState);
      showLanguageSettingsStatus(result?.message || '保存语言设置失败，请重试。', true);
      return;
    }
    applyLanguageSettingsSelection(result);
    languageSettingsRestart.disabled = !result.restartRequired;
    showLanguageSettingsStatus(
      result.restartRequired ? '已保存，重启 WhyWeave 后生效。' : '已保存，无需重启。',
    );
  } catch {
    if (languageSettingsState) applyLanguageSettingsSelection(languageSettingsState);
    showLanguageSettingsStatus('保存语言设置失败，请重试。', true);
  } finally {
    languageSettingsSaving = false;
    languagePreferenceInputs.forEach((input) => { input.disabled = false; });
  }
}

function restartApplicationForLanguage() {
  languageSettingsRestart.disabled = true;
  showLanguageSettingsStatus('正在重启…');
  window.whyWeave.relaunchApp();
}

// 校验主题偏好，返回 light、dark 或 system，非法值回退跟随系统。
// 输入：value 待校验偏好；输出：规范化后的主题偏好。
function normalizeThemePreferenceValue(value) {
  return ['light', 'dark', 'system'].includes(value) ? value : 'system';
}

// 返回当前系统外观对应的浅色或深色主题。
// 输入：无；输出：'light' 或 'dark'。
function resolveSystemTheme() {
  return systemThemeQuery?.matches ? 'dark' : 'light';
}

// 返回与当前生效主题匹配的 Monaco 编辑器主题名称。
// 输入：无；输出：'vs-dark' 或 'vs'。
function getMonacoTheme() {
  return effectiveTheme === 'dark' ? 'vs-dark' : 'vs';
}

// 返回与当前生效主题匹配的 xterm 终端配色。
// 输入：无；输出：xterm 终端主题对象。
function getTerminalTheme() {
  if (effectiveTheme === 'dark') {
    return {
      background: '#161c24',
      foreground: '#e6ecf4',
      cursor: '#6397eb',
      cursorAccent: '#161c24',
      selectionBackground: 'rgba(99, 151, 235, 0.28)',
      black: '#222d3b',
      red: '#f0928b',
      green: '#7fc79d',
      yellow: '#d9b36c',
      blue: '#7caff5',
      magenta: '#c0a9e8',
      cyan: '#86c7d5',
      white: '#b4c2d3',
      brightBlack: '#6f7d8e',
      brightRed: '#f5aaa4',
      brightGreen: '#9ed7b5',
      brightYellow: '#e5c584',
      brightBlue: '#92bdf8',
      brightMagenta: '#d3c0f2',
      brightCyan: '#a1d4de',
      brightWhite: '#e6ecf4',
    };
  }
  return {
    background: '#fbfcfe',
    foreground: '#263242',
    cursor: '#3977d5',
    cursorAccent: '#fbfcfe',
    selectionBackground: 'rgba(57, 119, 213, 0.18)',
    black: '#222d3b',
    red: '#bf5a54',
    green: '#3b855b',
    yellow: '#98762c',
    blue: '#3977d5',
    magenta: '#8653a0',
    cyan: '#2f7b8a',
    white: '#5d6a79',
    brightBlack: '#5f6b7a',
    brightRed: '#d06b65',
    brightGreen: '#4b9b6d',
    brightYellow: '#b08c3f',
    brightBlue: '#5a92e0',
    brightMagenta: '#9c69b5',
    brightCyan: '#4593a3',
    brightWhite: '#4d5b6b',
  };
}

// 同步 Monaco 编辑器、xterm 终端和界面主题设置的单选状态。
// 输入：syncInputs 是否同步设置面板单选；输出：无。
function syncThemeDependentSurfaces(syncInputs = false) {
  if (window.monaco?.editor?.setTheme) {
    window.monaco.editor.setTheme(getMonacoTheme());
  }
  for (const session of terminalSessions) {
    if (session?.terminal?.options) {
      session.terminal.options.theme = getTerminalTheme();
    }
  }
  if (syncInputs) {
    themePreferenceInputs.forEach((input) => {
      input.checked = input.value === themePreference;
    });
  }
}

// 将主题偏好与生效主题应用到根节点，并同步依赖主题的编辑器与终端。
// 输入：preference 主题偏好、effectiveOverride 主进程解析的生效主题；输出：无。
function applyThemePreference(preference, effectiveOverride) {
  themePreference = normalizeThemePreferenceValue(preference);
  const resolved = effectiveOverride === 'light' || effectiveOverride === 'dark'
    ? effectiveOverride
    : themePreference === 'system'
      ? resolveSystemTheme()
      : themePreference;
  effectiveTheme = resolved;
  const root = document.documentElement;
  root.dataset.themePreference = themePreference;
  root.dataset.theme = effectiveTheme;
  root.style.colorScheme = effectiveTheme;
  syncThemeDependentSurfaces(true);
}

function showThemeSettingsStatus(message, isError = false) {
  themeSettingsStatus.textContent = message;
  themeSettingsStatus.classList.toggle('is-error', isError);
  themeSettingsStatus.hidden = !message;
}

function renderThemeSettingsSelection() {
  themePreferenceInputs.forEach((input) => {
    input.checked = input.value === themePreference;
  });
}

// 加载主题设置面板；读取失败时保留当前界面主题并显示错误提示。
// 输入：无；输出：加载完成后的 Promise。
async function loadThemeSettingsPanel() {
  themeSettingsSaving = false;
  showThemeSettingsStatus('');
  themePreferenceInputs.forEach((input) => { input.disabled = true; });
  try {
    const result = await window.whyWeave.getThemeSettings();
    if (!result?.ok) {
      renderThemeSettingsSelection();
      showThemeSettingsStatus(result?.message || '读取主题设置失败，请重试。', true);
      return;
    }
    applyThemePreference(result.preference, result.effectiveTheme);
  } catch {
    renderThemeSettingsSelection();
    showThemeSettingsStatus('读取主题设置失败，请重试。', true);
  } finally {
    themePreferenceInputs.forEach((input) => { input.disabled = false; });
  }
}

// 保存主题偏好并立即应用；失败时恢复原选择并显示错误提示。
// 输入：preference 'light'、'dark' 或 'system'；输出：保存完成后的 Promise。
async function saveThemePreference(preference) {
  if (themeSettingsSaving) return;
  themeSettingsSaving = true;
  themePreferenceInputs.forEach((input) => { input.disabled = true; });
  showThemeSettingsStatus('正在保存主题设置…');
  try {
    const result = await window.whyWeave.saveThemePreference(preference);
    if (!result?.ok) {
      renderThemeSettingsSelection();
      showThemeSettingsStatus(result?.message || '保存主题设置失败，请重试。', true);
      return;
    }
    applyThemePreference(result.preference, result.effectiveTheme);
    showThemeSettingsStatus('主题设置已保存。');
  } catch {
    renderThemeSettingsSelection();
    showThemeSettingsStatus('保存主题设置失败，请重试。', true);
  } finally {
    themeSettingsSaving = false;
    themePreferenceInputs.forEach((input) => { input.disabled = false; });
  }
}

function showLlmSettingsStatus(message, isError = false) {
  llmSettingsStatus.textContent = message;
  llmSettingsStatus.classList.toggle('is-error', isError);
  llmSettingsStatus.hidden = !message;
}

// 根据配置来源更新 API Key 输入提示，已保存的密钥始终不回显到界面。
function updateLlmApiKeyHint(config) {
  const source = config?.apiKeySource || 'none';
  if (source === 'environment' || llmSettingsConfig?.apiKeySource === 'environment') {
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

function getLlmEditingProfile() {
  if (llmSettingsCreatingProfile || !llmSettingsEditingProfileId) return null;
  return llmSettingsProfiles.find((profile) => profile.id === llmSettingsEditingProfileId) || null;
}

// 用选中配置填充设置表单；缺失字段回退到推荐默认值，密钥输入始终清空。
function fillLlmSettingsForm(config, defaults) {
  const merged = { ...(defaults || {}), ...(config || {}) };
  llmProfileNameInput.value = merged.name || '';
  llmBaseUrlInput.value = merged.baseUrl || '';
  llmModelInput.value = merged.model || '';
  llmTemperatureInput.value = String(merged.temperature ?? 0.2);
  llmMaxTokensInput.value = String(merged.maxTokens ?? 4096);
  llmTimeoutInput.value = String(merged.timeoutMs ?? 300000);
  llmResponseFormatInput.checked = merged.responseFormat !== false;
  llmDisableThinkingInput.checked = merged.disableThinking === true;
  llmApiKeyInput.value = '';
  llmClearKeyInput.checked = false;
  llmApiKeyInput.disabled = false;
  updateLlmApiKeyHint(config);
}

// 渲染配置下拉框与新增选项，并同步切换、删除按钮的可用状态。
function renderLlmProfileSelect() {
  llmProfileSelect.textContent = '';
  for (const profile of llmSettingsProfiles) {
    const option = document.createElement('option');
    option.value = profile.id;
    option.textContent = `${profile.name} · ${profile.model}`;
    llmProfileSelect.append(option);
  }
  if (llmSettingsCreatingProfile || llmSettingsProfiles.length === 0) {
    const option = document.createElement('option');
    option.value = '__new__';
    option.textContent = llmSettingsProfiles.length === 0 ? '尚未配置（新建配置）' : '新建配置（未保存）';
    llmProfileSelect.append(option);
    llmProfileSelect.value = '__new__';
  } else if (llmSettingsEditingProfileId) {
    llmProfileSelect.value = llmSettingsEditingProfileId;
  }
  updateLlmSettingsBusyState();
}

// 应用主进程返回的模型配置状态，更新当前生效项、配置列表与提示数据。
function applyLlmSettingsState(result) {
  llmSettingsConfig = result.config || {};
  if (result.defaults) llmSettingsDefaults = result.defaults;
  llmSettingsProfiles = Array.isArray(result.profiles) ? result.profiles : [];
  llmSettingsActiveProfileId = result.activeProfileId || result.config?.profileId || null;
}

// 加载 AI 模型配置面板：读取当前生效配置与全部配置，填充表单并重置旧的连通性测试结果。
async function loadLlmSettingsPanel() {
  llmSettingsTestToken += 1;
  showLlmSettingsStatus('');
  updateLlmSettingsBusyState();
  try {
    const result = await window.whyWeave.getInferenceConfig();
    if (!result?.ok) {
      showLlmSettingsStatus(result?.message || '读取模型设置失败。', true);
      return;
    }
    applyLlmSettingsState(result);
    const active = llmSettingsProfiles.find((profile) => profile.id === llmSettingsActiveProfileId) || null;
    if (active) {
      llmSettingsCreatingProfile = false;
      llmSettingsEditingProfileId = active.id;
      fillLlmSettingsForm(active, llmSettingsDefaults);
    } else {
      llmSettingsCreatingProfile = true;
      llmSettingsEditingProfileId = null;
      fillLlmSettingsForm({ name: '' }, llmSettingsDefaults);
    }
    renderLlmProfileSelect();
  } catch {
    showLlmSettingsStatus('读取模型设置失败，请重试。', true);
  }
}

// 刷新变更详情可见时的推断状态，使切换或修改生效配置后界面及时更新。
function refreshVisibleInference() {
  if (activeChangeRecord && !workspaceChangeDetail.hidden) {
    void loadInferenceForRecord(activeChangeRecord);
  }
}

// 切换当前生效的模型配置：保存选中配置 ID，加载其表单并失效旧的测试结果。
async function switchLlmProfile() {
  const profileId = llmProfileSelect.value;
  if (!profileId || profileId === '__new__' || profileId === llmSettingsEditingProfileId) return;
  if (llmSettingsSaving || llmSettingsTesting) {
    renderLlmProfileSelect();
    return;
  }
  llmSettingsSaving = true;
  llmSettingsTestToken += 1;
  updateLlmSettingsBusyState();
  showLlmSettingsStatus('正在切换配置…');
  try {
    const result = await window.whyWeave.selectInferenceProfile({ profileId });
    if (!result?.ok) {
      renderLlmProfileSelect();
      showLlmSettingsStatus(result?.message || '切换配置失败。', true);
      return;
    }
    applyLlmSettingsState(result);
    const active = llmSettingsProfiles.find((profile) => profile.id === llmSettingsActiveProfileId) || null;
    llmSettingsCreatingProfile = false;
    llmSettingsEditingProfileId = active?.id || null;
    fillLlmSettingsForm(active || { name: '' }, llmSettingsDefaults);
    renderLlmProfileSelect();
    showLlmSettingsStatus(`已切换到配置“${active?.name || ''}”，后续推断将使用该配置。`);
    refreshVisibleInference();
  } catch {
    renderLlmProfileSelect();
    showLlmSettingsStatus('切换配置失败，请重试。', true);
  } finally {
    llmSettingsSaving = false;
    updateLlmSettingsBusyState();
  }
}

// 进入新增配置模式：清空名称与密钥，其余字段预填推荐默认值，保存后自动生效。
function startNewLlmProfile() {
  if (llmSettingsSaving || llmSettingsTesting) return;
  llmSettingsTestToken += 1;
  llmSettingsCreatingProfile = true;
  llmSettingsEditingProfileId = null;
  fillLlmSettingsForm({ name: '' }, llmSettingsDefaults);
  renderLlmProfileSelect();
  showLlmSettingsStatus('正在新增配置，填写完成后点击“保存设置”。');
  llmProfileNameInput.focus();
}

// 删除当前正在编辑的配置；确认后若仍有剩余配置则切换到生效配置，否则进入新建模式。
async function deleteCurrentLlmProfile() {
  if (llmSettingsSaving || llmSettingsTesting || llmSettingsCreatingProfile || !llmSettingsEditingProfileId) return;
  const profile = getLlmEditingProfile();
  if (!profile) return;
  if (typeof window.confirm === 'function' && !window.confirm(`确定删除模型配置“${profile.name}”吗？`)) return;
  llmSettingsSaving = true;
  llmSettingsTestToken += 1;
  updateLlmSettingsBusyState();
  showLlmSettingsStatus('正在删除配置…');
  try {
    const result = await window.whyWeave.deleteInferenceProfile({ profileId: profile.id });
    if (!result?.ok) {
      showLlmSettingsStatus(result?.message || '删除配置失败。', true);
      return;
    }
    applyLlmSettingsState(result);
    const active = llmSettingsProfiles.find((item) => item.id === llmSettingsActiveProfileId) || null;
    if (active) {
      llmSettingsCreatingProfile = false;
      llmSettingsEditingProfileId = active.id;
      fillLlmSettingsForm(active, llmSettingsDefaults);
    } else {
      llmSettingsCreatingProfile = true;
      llmSettingsEditingProfileId = null;
      fillLlmSettingsForm({ name: '' }, llmSettingsDefaults);
    }
    renderLlmProfileSelect();
    showLlmSettingsStatus(`已删除配置“${profile.name}”。`);
    refreshVisibleInference();
  } catch {
    showLlmSettingsStatus('删除配置失败，请重试。', true);
  } finally {
    llmSettingsSaving = false;
    updateLlmSettingsBusyState();
  }
}

// 切换设置弹窗内的分类标签与面板、重置内容滚动位置并加载对应配置数据。
// 输入：分类标识 'ai'、'hook'、'appearance'、'language' 或 'shortcuts'；输出：加载完成后的 Promise。
async function activateSettingsSection(section) {
  const next = ['ai', 'hook', 'appearance', 'language', 'shortcuts'].includes(section) ? section : 'ai';
  settingsNavItems.forEach((item) => {
    const active = item.dataset.settingsSection === next;
    item.classList.toggle('active', active);
    item.setAttribute('aria-selected', String(active));
  });
  settingsPanelAi.hidden = next !== 'ai';
  settingsPanelHook.hidden = next !== 'hook';
  settingsPanelAppearance.hidden = next !== 'appearance';
  settingsPanelLanguage.hidden = next !== 'language';
  settingsPanelShortcuts.hidden = next !== 'shortcuts';
  if (settingsContent) {
    settingsContent.scrollTop = 0;
  }
  if (next === 'ai') {
    await loadLlmSettingsPanel();
  } else if (next === 'hook') {
    await loadHookSettingsPanel();
  } else if (next === 'appearance') {
    await loadThemeSettingsPanel();
  } else if (next === 'language') {
    await loadLanguageSettingsPanel();
  } else {
    await loadShortcutSettingsPanel();
  }
}

// 打开设置弹窗并定位到指定分类。
// 输入：可选分类标识 'ai'、'hook'、'appearance'、'language' 或 'shortcuts'，默认 'ai'；输出：完整加载后的 Promise。
async function openSettingsModal(section = 'ai') {
  const next = ['ai', 'hook', 'appearance', 'language', 'shortcuts'].includes(section) ? section : 'ai';
  settingsModal.hidden = false;
  settingsNavItems.find((item) => item.dataset.settingsSection === next)?.focus();
  await activateSettingsSection(next);
}

// 关闭设置弹窗，丢弃未保存的 API Key 输入并使进行中的连通性测试结果失效。
function closeSettingsModal() {
  llmSettingsTestToken += 1;
  llmApiKeyInput.value = '';
  llmClearKeyInput.checked = false;
  llmApiKeyInput.disabled = false;
  shortcutRecording = false;
  renderShortcutSettingsUi();
  settingsModal.hidden = true;
}

let appVersionPromise = null;

// 打开应用内 About 弹窗，读取根 package.json 版本并按当前界面语言显示。
// 输入：无；输出：无。
function openAboutModal() {
  aboutModal.hidden = false;
  aboutModalClose.focus();
  if (!appVersionPromise) {
    appVersionPromise = Promise.resolve(window.whyWeave.getAppInfo()).catch(() => null);
  }
  void appVersionPromise.then((info) => {
    const version = typeof info?.version === 'string' ? info.version : '';
    aboutVersion.textContent = tr('版本 {0}', [version]);
  });
}

// 关闭应用内 About 弹窗。
// 输入：无；输出：无。
function closeAboutModal() {
  aboutModal.hidden = true;
}

// 根据保存、切换或测试状态统一禁用设置页相关控件，避免并发操作。
function updateLlmSettingsBusyState() {
  const busy = llmSettingsSaving || llmSettingsTesting;
  llmSettingsSave.disabled = busy;
  llmSettingsTest.disabled = busy;
  llmSettingsReset.disabled = busy;
  llmProfileNewButton.disabled = busy || llmSettingsCreatingProfile;
  llmProfileDeleteButton.disabled = busy || llmSettingsCreatingProfile || !llmSettingsEditingProfileId;
  llmProfileSelect.disabled = busy || llmSettingsCreatingProfile;
}

// 只重置生成参数为推荐默认值，不影响接口地址、模型和已保存密钥。
function resetLlmRecommendedParams() {
  const defaults = llmSettingsDefaults || {};
  llmTemperatureInput.value = String(defaults.temperature ?? 0.2);
  llmMaxTokensInput.value = String(defaults.maxTokens ?? 4096);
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
  const existingProfile = getLlmEditingProfile();
  const hasEnvKey = llmSettingsConfig?.apiKeySource === 'environment';
  const hasExistingKey = llmSettingsCreatingProfile
    ? hasEnvKey
    : (existingProfile?.configured || hasEnvKey);
  if (!clearApiKey && !apiKey && !hasExistingKey) {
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
      ...(llmSettingsCreatingProfile
        ? { isNewProfile: true }
        : { profileId: llmSettingsEditingProfileId }),
      name: llmProfileNameInput.value.trim(),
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

// 保存当前模型配置到主进程；新增配置保存后自动成为生效配置，成功后刷新列表并在需要时重读推断。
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
    applyLlmSettingsState(result);
    const active = llmSettingsProfiles.find((profile) => profile.id === llmSettingsActiveProfileId) || null;
    llmSettingsCreatingProfile = false;
    llmSettingsEditingProfileId = active?.id || null;
    renderLlmProfileSelect();
    llmApiKeyInput.value = '';
    llmClearKeyInput.checked = false;
    llmApiKeyInput.disabled = false;
    if (active?.name) llmProfileNameInput.value = active.name;
    updateLlmApiKeyHint(active || llmSettingsConfig);
    showLlmSettingsStatus('设置已保存。');
    refreshVisibleInference();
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
    const english = activeLanguage === 'en';
    const nameList = (items) => items.map((item) => item.name).join(english ? ', ' : '、');
    const failedList = failed.map((item) => (
      english
        ? `${item.name} (${tr(item.message)})`
        : `${item.name}（${tr(item.message)}）`
    )).join(english ? '; ' : '；');
    const messages = [];
    if (succeeded.length > 0) {
      if (reinstall) {
        messages.push(tr('已重新安装：{0}。', [nameList(succeeded)]));
      } else {
        const added = succeeded.filter((item) => !item.previouslyConfigured);
        const updated = succeeded.filter((item) => item.previouslyConfigured);
        if (added.length > 0) messages.push(tr('已配置：{0}。', [nameList(added)]));
        if (updated.length > 0) messages.push(tr('已更新现有配置：{0}。', [nameList(updated)]));
      }
      messages.push(tr('如需生成作者说明，请在下方初始化项目指令。'));
    }
    if (failed.length > 0) {
      messages.push(tr('未完成：{0}', [failedList]));
    }
    if (messages.length === 0 && result?.message) messages.push(tr(result.message));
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
      tr(reinstall ? '重新安装 Hook 时发生错误，请重试。' : '安装 Hook 时发生错误，请重试。'),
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

// 同步新建/编辑表单的提交按钮文案与禁用状态，并更新移除空间按钮的忙碌状态。
// 输入：无；输出：无。
function updateSpaceSubmitButton() {
  const isEditing = Boolean(editingSpaceDirectoryName);
  createSpaceButton.textContent = tr(
    isCreatingSpace
      ? (isEditing ? '正在保存…' : '正在创建…')
      : (isEditing ? '保存更改' : '创建并打开'),
  );
  createSpaceButton.disabled = isCreatingSpace
    || !nameInput.value.trim()
    || repositories.length === 0;
  editSpaceDeleteButton.disabled = isCreatingSpace || isRemovingEditedSpace;
}

// 按当前模式刷新新建/编辑表单的标题、说明、无障碍标签与操作按钮。
// 输入：无；输出：无。
function updateSpaceFormMode() {
  const isEditing = Boolean(editingSpaceDirectoryName);
  newSpaceKickerLabel.textContent = tr(isEditing ? '编辑项目空间' : '新建项目空间');
  newSpaceTitle.textContent = tr(isEditing ? '修改项目空间信息' : '给这个项目空间起个名字');
  newSpaceSubtitle.textContent = tr(
    isEditing
      ? '修改空间名称、项目仓库与项目说明。仓库仍保存在原位置。'
      : '选择同一产品关联的代码仓库。仓库仍保存在原位置。',
  );
  spaceNameHint.textContent = tr(
    isEditing
      ? '修改后会更新显示名称，内部目录名保持不变。'
      : '创建后可在启动页点击“编辑”修改名称、仓库与项目说明。',
  );
  spaceFormCard.setAttribute('aria-label', tr(isEditing ? '编辑项目空间' : '新建项目空间'));
  editSpaceDeleteButton.hidden = !isEditing;
  updateSpaceSubmitButton();
}

// 从启动页或全部空间弹窗进入编辑模式，在当前表单中填入空间名称、仓库与项目说明。
// 输入：space 空间对象；输出：无。
function openSpaceEditor(space) {
  if (!space || typeof space.directoryName !== 'string') return;
  editingSpaceDirectoryName = space.directoryName;
  editingSpaceOriginalName = typeof space.name === 'string' && space.name.trim()
    ? space.name.trim()
    : space.directoryName;
  nameInput.value = typeof space.name === 'string' ? space.name : '';
  const spaceRepositories = Array.isArray(space.repositories) ? space.repositories : [];
  repositories.splice(
    0,
    repositories.length,
    ...spaceRepositories
      .filter((repository) => repository && typeof repository.path === 'string')
      .map((repository) => ({
        ...repository,
        description: typeof repository.description === 'string' ? repository.description : '',
      })),
  );
  showSpaceError('');
  showOperationStatus('');
  showAllSpacesStatus('');
  updateSpaceFormMode();
  renderRepositories();
  window.location.hash = '#new-space';
}

// 渲染表单中的仓库列表与项目说明输入框，并同步仓库计数和提交按钮状态。
// 输入：无；输出：无。
function renderRepositories() {
  repositoryList.replaceChildren();
  repositoryEmpty.hidden = repositories.length > 0;
  repositoryList.append(repositoryEmpty);

  repositoryCount.textContent = repositories.length === 0
    ? tr('尚未添加仓库')
    : tr('已添加 {0} 个仓库', [repositories.length]);

  repositories.forEach((repository, index) => {
    const item = document.createElement('article');
    item.className = 'repository-item';

    const header = document.createElement('div');
    header.className = 'repository-item-header';

    const details = buildRepositoryDetails(repository);

    const removeButton = document.createElement('button');
    removeButton.className = 'remove-repository-button';
    removeButton.type = 'button';
    removeButton.textContent = tr('移除');
    removeButton.setAttribute('aria-label', tr('移除仓库 {0}', [getRepositoryName(repository.path)]));
    removeButton.addEventListener('click', () => {
      repositories.splice(index, 1);
      showSpaceError('');
      renderRepositories();
    });
    header.append(details, removeButton);

    const descriptionField = document.createElement('label');
    descriptionField.className = 'repository-description-field';

    const descriptionLabel = document.createElement('span');
    descriptionLabel.className = 'repository-description-label';
    descriptionLabel.textContent = tr('项目说明（可选）');

    const descriptionInput = document.createElement('textarea');
    descriptionInput.className = 'repository-description-input';
    descriptionInput.rows = 2;
    descriptionInput.maxLength = 500;
    descriptionInput.placeholder = tr('说明这个仓库在项目中的作用，例如：前端管理台');
    descriptionInput.value = typeof repository.description === 'string' ? repository.description : '';
    descriptionInput.setAttribute(
      'aria-label',
      tr('仓库 {0} 的项目说明', [getRepositoryName(repository.path)]),
    );
    descriptionInput.addEventListener('input', () => {
      repository.description = descriptionInput.value;
    });
    descriptionField.append(descriptionLabel, descriptionInput);

    item.append(header, descriptionField);
    repositoryList.append(item);
  });

  updateSpaceSubmitButton();
}

// 重置新建/编辑表单，清空名称、仓库草稿与错误信息并恢复新建模式。
// 输入：无；输出：无。
function resetSpaceForm() {
  editingSpaceDirectoryName = null;
  editingSpaceOriginalName = '';
  isRemovingEditedSpace = false;
  nameInput.value = '';
  repositories.splice(0, repositories.length);
  showSpaceError('');
  updateSpaceFormMode();
  renderRepositories();
}

nameInput.addEventListener('input', () => {
  showSpaceError('');
  updateSpaceSubmitButton();
});

// 选择本地仓库并追加到当前表单草稿，同时阻止重复仓库与反馈错误。
// 输入：无；输出：无。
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

    repositories.push({ ...repository, description: '' });
    renderRepositories();
  } catch {
    showSpaceError('选择仓库时发生错误，请重试。');
  } finally {
    addRepositoryButton.disabled = false;
  }
});

// 提交新建或编辑表单：创建成功后打开空间；编辑成功后留在启动页并刷新列表。
// 输入：无；输出：无。
createSpaceButton.addEventListener('click', async () => {
  if (createSpaceButton.disabled) return;

  const editingDirectoryName = editingSpaceDirectoryName;
  const isEditing = Boolean(editingDirectoryName);
  isCreatingSpace = true;
  showSpaceError('');
  updateSpaceSubmitButton();

  try {
    const payload = {
      name: nameInput.value,
      repositories,
    };
    if (isEditing) payload.directoryName = editingDirectoryName;
    const result = isEditing
      ? await window.whyWeave.updateSpace(payload)
      : await window.whyWeave.createSpace(payload);

    if (!result.ok) {
      showSpaceError(result.message);
      return;
    }

    if (isEditing) {
      const updatedName = result.space.name;
      resetSpaceForm();
      window.location.hash = '';
      showOperationStatus(`项目空间“${updatedName}”已更新。`);
      await refreshSpaces();
      return;
    }

    showOperationStatus(`项目空间“${result.space.name}”已创建。元数据保存在：${result.space.metadataPath}`);
    resetSpaceForm();
    window.location.hash = '';
    await refreshSpaces();
    const opened = await openSpace(result.space.directoryName);
    if (opened) await maybeShowProjectInstructionOnboarding(result.space);
  } catch {
    showSpaceError(
      isEditing ? '保存项目空间时发生错误，请重试。' : '创建项目空间时发生错误，请重试。',
    );
  } finally {
    isCreatingSpace = false;
    updateSpaceFormMode();
  }
});

// 在编辑表单中确认并移除当前空间，成功后关闭表单、恢复启动页并刷新列表。
// 输入：无；输出：无。
editSpaceDeleteButton.addEventListener('click', async () => {
  if (!editingSpaceDirectoryName || isCreatingSpace || isRemovingEditedSpace) return;

  const directoryName = editingSpaceDirectoryName;
  const displayName = editingSpaceOriginalName || directoryName;
  isRemovingEditedSpace = true;
  showSpaceError('');
  updateSpaceSubmitButton();

  try {
    const result = await window.whyWeave.removeSpace({
      directoryName,
      name: displayName,
    });
    if (!result?.ok) {
      if (!result?.canceled) showSpaceError(result?.message || '移除项目空间时发生错误。');
      return;
    }

    if (activeSpace?.directoryName === directoryName) activeSpace = null;
    resetSpaceForm();
    window.location.hash = '';
    showOperationStatus(`已移除项目空间“${displayName}”。`);
    await refreshSpaces();
  } catch {
    showSpaceError('移除项目空间时发生错误，请重试。');
  } finally {
    isRemovingEditedSpace = false;
    updateSpaceSubmitButton();
  }
});

cancelCreateSpace.addEventListener('click', resetSpaceForm);
backToWelcome.addEventListener('click', showWelcomeView);
manageSpacesButton.addEventListener('click', showWelcomeView);
spaceSearchInput.addEventListener('input', renderAllSpaces);
closeAllSpacesButton.addEventListener('click', closeAllSpacesView);
closeAllSpacesFooterButton.addEventListener('click', closeAllSpacesView);
window.whyWeave?.onOpenSpaceRequest?.((payload) => {
  const directoryName = typeof payload?.directoryName === 'string'
    ? payload.directoryName
    : '';
  if (!directoryName) return;
  void openSpace(directoryName);
});
hookToastOpen.addEventListener('click', () => {
  void openSettingsModal('hook');
});
hookToastClose.addEventListener('click', () => {
  hookToastDismissedForSession = true;
  hookToast.hidden = true;
  void window.whyWeave.dismissHookOnboarding();
});
settingsModalClose.addEventListener('click', closeSettingsModal);
settingsModal.addEventListener('click', (event) => {
  if (event.target === settingsModal) closeSettingsModal();
});
aboutModalClose.addEventListener('click', closeAboutModal);
aboutModal.addEventListener('click', (event) => {
  if (event.target === aboutModal) closeAboutModal();
});
settingsNavItems.forEach((item) => {
  item.addEventListener('click', () => {
    void activateSettingsSection(item.dataset.settingsSection);
  });
});
hookSetupLater.addEventListener('click', closeSettingsModal);
hookSetupInstall.addEventListener('click', () => applyHookSelection(false));
hookSetupReinstall.addEventListener('click', () => applyHookSelection(true));
projectInstructionRefresh.addEventListener('click', () => {
  void loadProjectInstructions();
});
projectInstructionCopy.addEventListener('click', () => {
  void copyProjectInstructionTemplate();
});
projectInstructionModalClose.addEventListener('click', () => closeProjectInstructionModal());
projectInstructionModalCancel.addEventListener('click', () => closeProjectInstructionModal());
projectInstructionModalConfirm.addEventListener('click', () => {
  void confirmProjectInstructionInitialization();
});
projectInstructionModal.addEventListener('click', (event) => {
  if (event.target === projectInstructionModal) closeProjectInstructionModal();
});
projectInstructionOnboardingClose.addEventListener('click', () => {
  closeProjectInstructionOnboarding();
});
projectInstructionOnboardingLater.addEventListener('click', () => {
  closeProjectInstructionOnboarding();
});
projectInstructionOnboardingConfirm.addEventListener('click', () => {
  void confirmProjectInstructionOnboarding();
});
projectInstructionOnboardingModal.addEventListener('click', (event) => {
  if (event.target === projectInstructionOnboardingModal) closeProjectInstructionOnboarding();
});
llmSettingsCancel.addEventListener('click', closeSettingsModal);
llmProfileSelect.addEventListener('change', () => {
  void switchLlmProfile();
});
llmProfileNewButton.addEventListener('click', startNewLlmProfile);
llmProfileDeleteButton.addEventListener('click', () => {
  void deleteCurrentLlmProfile();
});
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
themePreferenceInputs.forEach((input) => {
  input.addEventListener('change', () => {
    if (input.checked) void saveThemePreference(input.value);
  });
});
themeSettingsClose.addEventListener('click', closeSettingsModal);
languagePreferenceInputs.forEach((input) => {
  input.addEventListener('change', () => {
    if (input.checked) void saveLanguagePreference(input.value);
  });
});
languageSettingsClose.addEventListener('click', closeSettingsModal);
languageSettingsRestart.addEventListener('click', restartApplicationForLanguage);
shortcutSearchInput.addEventListener('click', () => {
  shortcutRecording = true;
  showShortcutSettingsStatus(tr('请按下新的快捷键，按 Esc 取消。'));
  renderShortcutSettingsUi();
  shortcutSearchInput.focus();
});
shortcutSearchReset.addEventListener('click', () => {
  shortcutRecording = false;
  renderShortcutSettingsUi();
  void saveSearchShortcut(shortcutDefaults.search || 'Mod+Shift+F');
});
shortcutSettingsClose.addEventListener('click', closeSettingsModal);
workspaceSearchInput.addEventListener('input', handleWorkspaceSearchInput);
workspaceSearchInput.addEventListener('keydown', (event) => {
  if (event.key === 'Enter') {
    event.preventDefault();
    if (workspaceSearchTimer) {
      clearTimeout(workspaceSearchTimer);
      workspaceSearchTimer = null;
    }
    const query = workspaceSearchInput.value.trim();
    if (query) void runWorkspaceSearch(query);
  } else if (event.key === 'Escape') {
    event.preventDefault();
    event.stopPropagation();
    clearWorkspaceSearch();
  }
});
workspaceSearchClear.addEventListener('click', () => {
  clearWorkspaceSearch();
  workspaceSearchInput.focus();
});

// 设置页录制快捷键时优先拦截键盘事件，避免触发弹窗关闭或输入快捷键本身。
document.addEventListener('keydown', (event) => {
  if (!shortcutRecording) return;
  if (event.key === 'Escape') {
    event.preventDefault();
    event.stopPropagation();
    shortcutRecording = false;
    renderShortcutSettingsUi();
    showShortcutSettingsStatus(tr('已取消快捷键修改。'));
    return;
  }
  if (['Shift', 'Control', 'Alt', 'Meta'].includes(event.key)) {
    event.preventDefault();
    event.stopPropagation();
    return;
  }
  event.preventDefault();
  event.stopPropagation();
  const accelerator = acceleratorFromKeyboardEvent(event);
  if (!accelerator) {
    showShortcutSettingsStatus(tr('请使用 Command/Ctrl 或 Alt 搭配字母、数字或功能键。'), true);
    return;
  }
  shortcutRecording = false;
  renderShortcutSettingsUi();
  void saveSearchShortcut(accelerator);
}, true);

// 全局监听搜索快捷键：仅在项目空间内生效，设置弹窗打开时跳过。
document.addEventListener('keydown', (event) => {
  if (shortcutRecording || !settingsModal.hidden || event.defaultPrevented || event.isComposing) return;
  if (spaceView.hidden) return;
  if (!matchesShortcut(event, shortcutSettings.search)) return;
  event.preventDefault();
  focusWorkspaceSearch();
});
// 打开弹窗时重置搜索或 Hook 选择，并聚焦主要操作区域；离开新建/编辑弹层时清理表单。
window.addEventListener('hashchange', () => {
  if (window.location.hash !== '#new-space') resetSpaceForm();
  if (window.location.hash === '#all-spaces') {
    spaceSearchInput.value = '';
    showAllSpacesStatus('');
    renderAllSpaces();
    spaceSearchInput.focus();
  }
});

document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return;
  if (!aboutModal.hidden) {
    closeAboutModal();
    return;
  }
  if (!settingsModal.hidden) {
    closeSettingsModal();
    return;
  }
  if (!inferenceConfirm.hidden) {
    closeInferenceConfirm();
    return;
  }
  if (!terminalCloseConfirm.hidden) {
    closeTerminalCloseConfirm(false);
    return;
  }
  if (!readerTabMenu.hidden) hideReaderTabMenu();
  if (!workspaceTerminalTabMenu.hidden) hideTerminalTabMenu();
  if (window.location.hash === '#all-spaces') closeAllSpacesView();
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
terminalCloseConfirmCancel.addEventListener('click', () => closeTerminalCloseConfirm(false));
terminalCloseConfirmBackdrop.addEventListener('click', () => closeTerminalCloseConfirm(false));
terminalCloseConfirmSubmit.addEventListener('click', () => closeTerminalCloseConfirm(true));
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

changeSectionTabs.forEach((button) => {
  button.addEventListener('click', () => {
    setChangeTab(button.dataset.changeSectionTab);
  });
  button.addEventListener('keydown', (event) => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const index = changeSectionTabs.indexOf(button);
    let nextIndex = index;
    if (event.key === 'ArrowLeft') nextIndex = (index - 1 + changeSectionTabs.length) % changeSectionTabs.length;
    else if (event.key === 'ArrowRight') nextIndex = (index + 1) % changeSectionTabs.length;
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = changeSectionTabs.length - 1;
    const nextButton = changeSectionTabs[nextIndex];
    nextButton.focus();
    setChangeTab(nextButton.dataset.changeSectionTab);
  });
});

changeFilterTabs.forEach((button) => {
  button.addEventListener('click', () => {
    changeFilter = button.dataset.changeFilter;
    changeFilterTabs.forEach((tab) => {
      const active = tab === button;
      tab.classList.toggle('active', active);
      tab.setAttribute('aria-selected', String(active));
    });
    resetChangeRecordPage();
  });
});

changeRepoSelect.addEventListener('change', () => {
  changeRepoFilter = changeRepoSelect.value;
  resetChangeRecordPage();
});

changeStatusSelect.addEventListener('change', () => {
  changeStatusFilter = changeStatusSelect.value;
  resetChangeRecordPage();
});

changeSearchInput.addEventListener('input', () => {
  changeQuery = changeSearchInput.value;
  resetChangeRecordPage();
});

changeLoadMoreButton.addEventListener('click', () => {
  changeVisibleLimit += CHANGE_PAGE_SIZE;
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

workspaceTerminalTabMenu.addEventListener('click', (event) => {
  const button = event.target.closest('[data-terminal-tab-action]');
  if (!button || button.disabled) return;
  const action = button.dataset.terminalTabAction;
  const sessionId = terminalTabMenuSessionId;
  if (action === 'copy' || action === 'paste' || action === 'select-all') {
    const session = terminalSessions.find((session) => session.id === sessionId);
    const selection = terminalTabMenuSelection;
    hideTerminalTabMenu();
    if (!session) return;
    if (action === 'copy') void copyTerminalSelection(session, selection);
    else if (action === 'paste') void pasteIntoTerminal(session);
    else selectAllTerminalContent(session);
    return;
  }
  if (action === 'split-right' && sessionId) {
    void splitTerminalTabRight(sessionId);
  } else if (action === 'unsplit') {
    hideTerminalTabMenu();
    if (sessionId) activateTerminalSession(sessionId);
    disableTerminalSplit();
  }
});

readerTabMenu.addEventListener('click', (event) => {
  const button = event.target.closest('[data-tab-action]');
  if (!button || button.disabled) return;
  const key = readerTabMenuKey;
  const pane = readerTabMenuPane;
  if (button.dataset.tabAction === 'split-right') {
    if (key) void splitReaderTabRight(key);
    else hideReaderTabMenu();
  } else if (button.dataset.tabAction === 'unsplit') {
    hideReaderTabMenu();
    if (key) activateReaderTab(key);
    else if (pane) focusReaderPane(pane);
    disableReaderSplit();
  } else if (button.dataset.tabAction === 'close-others' && key) {
    closeOtherReaderTabs(key);
  } else if (button.dataset.tabAction === 'close-all') {
    closeAllReaderTabs();
  }
});

readerSymbolMenu.addEventListener('click', (event) => {
  const button = event.target.closest('[data-symbol-action]');
  if (!button || button.disabled) return;
  const declaration = readerSymbolMenuDeclaration;
  if (button.dataset.symbolAction === 'find-references' && declaration) {
    void openReaderReferencesForDeclaration(declaration);
  }
});

readerTreeMenu.addEventListener('click', (event) => {
  const button = event.target.closest('[data-tree-action]');
  if (!button || button.disabled) return;
  void handleReaderTreeMenuAction(button.dataset.treeAction);
});

readerTree.addEventListener('contextmenu', (event) => {
  const row = event.target instanceof Element ? event.target.closest('.reader-tree-row') : null;
  if (!row || !readerTree.contains(row)) {
    hideReaderTreeMenu();
    return;
  }
  const repositoryIndex = Number(row.dataset.repositoryIndex);
  const relativePath = row.dataset.treePath || '';
  if (!Number.isInteger(repositoryIndex) || repositoryIndex < 0) return;
  const absolutePath = getReaderAbsolutePath(repositoryIndex, relativePath);
  if (!absolutePath) return;
  openReaderTreeMenu(event, {
    repositoryIndex,
    relativePath,
    absolutePath,
    name: getReaderTreeEntryName(repositoryIndex, relativePath),
  });
});

readerIndexCancel.addEventListener('click', () => {
  void cancelReaderIndexForActiveTab();
});

readerReferencesBack.addEventListener('click', resetReaderReferencesPanel);
readerReferencesClose.addEventListener('click', resetReaderReferencesPanel);

// 点击声明行末尾的引用数时打开对应符号的引用列表。
readerPanesContainer.addEventListener('click', (event) => {
  const target = event.target instanceof Element ? event.target.closest('.reader-editor-ref-count') : null;
  if (!target) return;
  const marker = [...target.classList].find((name) => name.startsWith('reader-editor-ref-symbol-'));
  if (!marker) return;
  const symbolId = Number(marker.slice('reader-editor-ref-symbol-'.length));
  const declaration = readerIndexDeclarations.find((item) => Number(item.symbolId) === symbolId);
  if (!declaration) return;
  event.preventDefault();
  event.stopPropagation();
  void openReaderReferencesForDeclaration(declaration);
});

// 编辑器内右键优先展示声明“查找引用”菜单，其余窗格区域展示当前窗格的标签操作菜单。
readerPanesContainer.addEventListener('contextmenu', (event) => {
  if (!(event.target instanceof Element)) return;
  if (event.target.closest('.reader-tab')) return;
  const paneRoot = event.target.closest('.reader-editor');
  if (!paneRoot) return;
  const paneId = paneRoot.dataset.readerPane;
  if (!readerPaneViews[paneId]) return;
  if (event.target.closest('.reader-editor-host') && paneId === readerActivePane) {
    if (activeReaderTabKey && readerIndexDeclarations.length > 0) {
      const declaration = findReaderDeclarationAtEditorEvent(event);
      if (declaration) {
        openReaderSymbolMenu(event, declaration);
        return;
      }
    }
  }
  hideReaderSymbolMenu();
  openReaderPaneMenu(event, paneId);
});

document.addEventListener('click', (event) => {
  if (!readerTabMenu.hidden && !readerTabMenu.contains(event.target)) hideReaderTabMenu();
  if (!workspaceTerminalTabMenu.hidden && !workspaceTerminalTabMenu.contains(event.target)) {
    hideTerminalTabMenu();
  }
  if (!readerSymbolMenu.hidden && !readerSymbolMenu.contains(event.target)) hideReaderSymbolMenu();
  if (!readerTreeMenu.hidden && !readerTreeMenu.contains(event.target)) hideReaderTreeMenu();
  if (
    !readerIndexPanel.hidden
    && !readerIndexPanel.contains(event.target)
    && !event.target.closest('.reader-editor-ref-count')
  ) {
    resetReaderReferencesPanel();
  }
});

document.addEventListener('contextmenu', (event) => {
  if (
    !readerTabMenu.hidden
    && !readerTabMenu.contains(event.target)
    && !event.target.closest('.reader-tab')
    && !event.target.closest('.reader-editor')
  ) {
    hideReaderTabMenu();
  }
  if (
    !workspaceTerminalTabMenu.hidden
    && !workspaceTerminalTabMenu.contains(event.target)
    && !event.target.closest('.workspace-terminal-tab')
    && !event.target.closest('.workspace-terminal-pane')
  ) {
    hideTerminalTabMenu();
  }
  if (
    !readerSymbolMenu.hidden
    && !readerSymbolMenu.contains(event.target)
    && !event.target.closest('.reader-declaration-item')
    && !readerPanesContainer.contains(event.target)
  ) {
    hideReaderSymbolMenu();
  }
  if (
    !readerTreeMenu.hidden
    && !readerTreeMenu.contains(event.target)
    && !event.target.closest('.reader-tree-row')
  ) {
    hideReaderTreeMenu();
  }
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    hideReaderTabMenu();
    hideTerminalTabMenu();
    hideReaderSymbolMenu();
    hideReaderTreeMenu();
    if (!readerIndexPanel.hidden) resetReaderReferencesPanel();
  }
});

readerTree.addEventListener('scroll', hideReaderTreeMenu);
readerRefreshButton.addEventListener('click', () => {
  void refreshAllLoadedReaderDirectories({ notify: true });
});
if (typeof window.whyWeave.onReaderFilesChanged === 'function') {
  window.whyWeave.onReaderFilesChanged((payload) => {
    if (!activeSpace || spaceView.hidden) return;
    if (!payload || payload.spaceDirectoryName !== activeSpace.directoryName) return;
    scheduleReaderTreeRefresh(payload.changes);
  });
}
window.addEventListener('focus', refreshReaderTreeOnFocus);
document.addEventListener('dragover', (event) => {
  if (dragEventHasFiles(event)) event.preventDefault();
});
document.addEventListener('drop', (event) => {
  if (!dragEventHasFiles(event)) return;
  event.preventDefault();
  clearTerminalFileDropTargets();
});
window.addEventListener('dragend', clearTerminalFileDropTargets);
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') refreshReaderTreeOnFocus();
});
window.addEventListener('resize', () => {
  hideReaderTabMenu();
  hideTerminalTabMenu();
  hideReaderSymbolMenu();
  hideReaderTreeMenu();
});
readerRevealButton.addEventListener('click', () => {
  void revealActiveReaderFile();
});

bindReaderPaneView('primary', readerPaneViews.primary);
syncReaderPaneUi();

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

if (typeof window.whyWeave.onOpenSettings === 'function') {
  window.whyWeave.onOpenSettings((payload) => {
    void openSettingsModal(payload?.section || 'ai');
  });
}
if (typeof window.whyWeave.onOpenAbout === 'function') {
  window.whyWeave.onOpenAbout(() => {
    openAboutModal();
  });
}

workspaceTerminalToggle.addEventListener('click', () => {
  if (workspaceTerminal.hidden) void openWorkspaceTerminal();
  else hideWorkspaceTerminal();
});
workspaceTerminalClose.addEventListener('click', hideWorkspaceTerminal);
workspaceTerminalRestart.addEventListener('click', () => {
  void restartWorkspaceTerminal();
});
workspaceTerminalMaximize.addEventListener('click', toggleWorkspaceTerminalMaximized);
workspaceTerminalNew.addEventListener('click', () => {
  void toggleTerminalProjectMenu();
});
terminalLaunchersClose.addEventListener('click', closeTerminalLaunchersModal);
terminalLaunchersModal.addEventListener('click', (event) => {
  if (event.target === terminalLaunchersModal) closeTerminalLaunchersModal();
});
terminalLaunchersScopeButtons.forEach((button) => {
  button.addEventListener('click', () => {
    setTerminalLauncherScope(button.dataset.launcherScope);
  });
});
terminalLaunchersNew.addEventListener('click', () => {
  resetTerminalLauncherEditor();
  renderTerminalLaunchersList();
  terminalLauncherNameInput.focus();
});
terminalLauncherResetButton.addEventListener('click', () => {
  resetTerminalLauncherEditor();
  renderTerminalLaunchersList();
  terminalLauncherNameInput.focus();
});
terminalLaunchersForm.addEventListener('submit', (event) => {
  void saveTerminalLauncherFromForm(event);
});
document.addEventListener('click', (event) => {
  if (workspaceTerminalMenu.hidden) return;
  if (workspaceTerminalMenu.contains(event.target) || workspaceTerminalNew.contains(event.target)) {
    return;
  }
  closeTerminalProjectMenu();
});
document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return;
  if (!terminalLaunchersModal.hidden) {
    event.preventDefault();
    closeTerminalLaunchersModal();
    workspaceTerminalNew.focus();
    return;
  }
  if (workspaceTerminalMenu.hidden) return;
  closeTerminalProjectMenu();
  workspaceTerminalNew.focus();
});
workspaceTerminalResizer.addEventListener('pointerdown', startTerminalResize);
workspaceTerminalResizer.addEventListener('pointermove', moveTerminalResize);
workspaceTerminalResizer.addEventListener('pointerup', endTerminalResize);
workspaceTerminalResizer.addEventListener('pointercancel', endTerminalResize);
if (typeof window.whyWeave.onTerminalData === 'function') {
  window.whyWeave.onTerminalData(handleTerminalData);
}
if (typeof window.whyWeave.onTerminalExit === 'function') {
  window.whyWeave.onTerminalExit(handleTerminalExit);
}
window.addEventListener('error', (event) => {
  logTerminalUiEvent('ui-window-error', {
    message: String(event.message || '').slice(0, 500),
    source: String(event.filename || '').slice(0, 200),
    line: event.lineno || null,
    column: event.colno || null,
  });
});
window.addEventListener('unhandledrejection', (event) => {
  logTerminalUiEvent('ui-unhandledrejection', {
    message: String(event.reason?.message || event.reason || '').slice(0, 500),
  });
});
window.addEventListener('beforeunload', () => {
  if (!openWelcomeOnStartup || hasEnteredSpaceInWindow) {
    flushNavigationStateSave();
  }
  window.WhyWeaveBranchIntent?.dispose?.();
  for (const session of terminalSessions) {
    try {
      window.whyWeave?.disposeTerminal?.({ id: session.id });
    } catch {
      // 渲染进程退出阶段忽略 IPC 发送错误。
    }
  }
});
workspaceTerminalTabs.addEventListener('scroll', hideTerminalTabMenu);
const workspaceTerminalObserver = new ResizeObserver(() => scheduleTerminalFit());
workspaceTerminalObserver.observe(workspaceTerminalHost);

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

applyThemePreference(themePreference, effectiveTheme);
systemThemeQuery?.addEventListener?.('change', () => {
  if (themePreference !== 'system') return;
  applyThemePreference('system', resolveSystemTheme());
});
renderRepositories();
renderShortcutSettingsUi();
void loadShortcutSettings({ silent: true });
void initializeNavigationState();
initializeHookOnboarding();
startRendererHeartbeatMonitor();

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
