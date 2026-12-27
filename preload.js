const { contextBridge, ipcRenderer, webUtils } = require('electron');

// 解析 Windows 系统版本中的构建号，供 xterm 启用 ConPTY 尺寸变化兼容逻辑；非 Windows 或解析失败返回 0。
// 输入：无；输出：Windows 构建号整数或 0。
function resolveWindowsBuildNumber() {
  if (process.platform !== 'win32') return 0;
  try {
    const match = /(\d+)\.(\d+)\.(\d+)/.exec(process.getSystemVersion());
    return match ? Number(match[3]) : 0;
  } catch {
    return 0;
  }
}

contextBridge.exposeInMainWorld('whyWeave', {
  platform: process.platform,
  windowsBuildNumber: resolveWindowsBuildNumber(),
  getAppInfo: () => ipcRenderer.invoke('app:info'),
  onOpenAbout: (callback) => {
    const listener = (_event, payload) => callback(payload);
    ipcRenderer.on('app:open-about', listener);
    return () => ipcRenderer.removeListener('app:open-about', listener);
  },
  pickRepository: () => ipcRenderer.invoke('spaces:pick-repository'),
  createSpace: (space) => ipcRenderer.invoke('spaces:create', space),
  updateSpace: (space) => ipcRenderer.invoke('spaces:update', space),
  listSpaces: () => ipcRenderer.invoke('spaces:list'),
  openSpace: (directoryName) => ipcRenderer.invoke('spaces:open', directoryName),
  onOpenSpaceRequest: (callback) => {
    const listener = (_event, payload) => callback(payload);
    ipcRenderer.on('space:open', listener);
    return () => ipcRenderer.removeListener('space:open', listener);
  },
  getNavigationState: () => ipcRenderer.invoke('navigation:get'),
  saveNavigationState: (payload) => ipcRenderer.send('navigation:save', payload),
  getThemeSettings: () => ipcRenderer.invoke('settings:theme:get'),
  saveThemePreference: (preference) => ipcRenderer.invoke('settings:theme:set', preference),
  getLanguageSettings: () => ipcRenderer.invoke('settings:language:get'),
  saveLanguagePreference: (preference) => ipcRenderer.invoke('settings:language:set', preference),
  getShortcutSettings: () => ipcRenderer.invoke('settings:shortcuts:get'),
  saveShortcutSettings: (payload) => ipcRenderer.invoke('settings:shortcuts:set', payload),
  relaunchApp: () => ipcRenderer.send('app:relaunch'),
  removeSpace: (space) => ipcRenderer.invoke('spaces:remove', space),
  listDirectory: (payload) => ipcRenderer.invoke('reader:list-directory', payload),
  readFile: (payload) => ipcRenderer.invoke('reader:read-file', payload),
  openReaderInFolder: (payload) => ipcRenderer.invoke('reader:open-in-folder', payload),
  watchReaderSpace: (payload) => ipcRenderer.invoke('reader:watch-space', payload),
  unwatchReaderSpace: () => ipcRenderer.invoke('reader:unwatch-space'),
  onReaderFilesChanged: (callback) => {
    const listener = (_event, payload) => callback(payload);
    ipcRenderer.on('reader:files-changed', listener);
    return () => ipcRenderer.removeListener('reader:files-changed', listener);
  },
  copyText: (text) => ipcRenderer.invoke('app:copy-text', text),
  readClipboardText: () => ipcRenderer.invoke('app:read-clipboard-text'),
  // 通过 webUtils 解析拖入文件在磁盘上的真实路径，失败时返回空字符串。
  getPathForFile: (file) => {
    try {
      return webUtils.getPathForFile(file) || '';
    } catch {
      return '';
    }
  },
  openExternal: (url) => ipcRenderer.invoke('app:open-external', url),
  searchWorkspace: (payload) => ipcRenderer.invoke('search:workspace', payload),
  listChangeRecords: (directoryName) => ipcRenderer.invoke('changes:list', directoryName),
  readChangeCode: (request) => ipcRenderer.invoke('changes:code', request),
  confirmAuthorNote: (payload) => ipcRenderer.invoke('changes:confirm-note', payload),
  markChangeViewed: (payload) => ipcRenderer.invoke('changes:mark-viewed', payload),
  getProjectDiff: (payload) => ipcRenderer.invoke('project-diff:overview', payload),
  readProjectDiffFile: (payload) => ipcRenderer.invoke('project-diff:file', payload),
  getInference: (payload) => ipcRenderer.invoke('inferences:get', payload),
  generateInference: (payload) => ipcRenderer.invoke('inferences:generate', payload),
  cancelInference: (payload) => ipcRenderer.invoke('inferences:cancel', payload),
  getInferenceConfig: () => ipcRenderer.invoke('inferences:config:get'),
  saveInferenceConfig: (payload) => ipcRenderer.invoke('inferences:config:save', payload),
  selectInferenceProfile: (payload) => ipcRenderer.invoke('inferences:config:select', payload),
  deleteInferenceProfile: (payload) => ipcRenderer.invoke('inferences:config:delete', payload),
  testInferenceConnection: (payload) => ipcRenderer.invoke('inferences:config:test', payload),
  onInferenceUpdated: (callback) => {
    const listener = (_event, update) => callback(update);
    ipcRenderer.on('inferences:updated', listener);
    return () => ipcRenderer.removeListener('inferences:updated', listener);
  },
  previewIntentScope: (payload) => ipcRenderer.invoke('intent:scope:preview', payload),
  getIntentInference: (payload) => ipcRenderer.invoke('intent:inference:get', payload),
  generateIntentInference: (payload) => ipcRenderer.invoke('intent:inference:generate', payload),
  cancelIntentInference: (payload) => ipcRenderer.invoke('intent:inference:cancel', payload),
  listIntentInferenceHistory: (payload) => ipcRenderer.invoke('intent:inference:history', payload),
  listIntentMaterials: (payload) => ipcRenderer.invoke('intent:materials:list', payload),
  uploadIntentMaterials: (payload) => ipcRenderer.invoke('intent:materials:upload', payload),
  deleteIntentMaterial: (payload) => ipcRenderer.invoke('intent:materials:delete', payload),
  onIntentInferenceUpdated: (callback) => {
    const listener = (_event, update) => callback(update);
    ipcRenderer.on('intent:inference:updated', listener);
    return () => ipcRenderer.removeListener('intent:inference:updated', listener);
  },
  detectHookTools: () => ipcRenderer.invoke('hooks:detect'),
  installHooks: (clientIds) => ipcRenderer.invoke('hooks:install', clientIds),
  reinstallHooks: (clientIds) => ipcRenderer.invoke('hooks:reinstall', clientIds),
  dismissHookOnboarding: () => ipcRenderer.invoke('hooks:dismiss-onboarding'),
  scanProjectInstructions: () => ipcRenderer.invoke('hooks:project-instructions:scan'),
  initializeProjectInstruction: (repositoryPath) => (
    ipcRenderer.invoke('hooks:project-instructions:initialize', repositoryPath)
  ),
  onOpenSettings: (callback) => {
    const listener = (_event, payload) => callback(payload);
    ipcRenderer.on('settings:open', listener);
    return () => ipcRenderer.removeListener('settings:open', listener);
  },
  getIndexStatus: (payload) => ipcRenderer.invoke('index:status', payload),
  getSpaceIndexStatus: (payload) => ipcRenderer.invoke('index:space-status', payload),
  openIndexRepository: (payload) => ipcRenderer.invoke('index:open', payload),
  startIndexing: (payload) => ipcRenderer.invoke('index:start', payload),
  refreshIndexing: (payload) => ipcRenderer.invoke('index:refresh', payload),
  cancelIndexing: (payload) => ipcRenderer.invoke('index:cancel', payload),
  getIndexDeclarations: (payload) => ipcRenderer.invoke('index:declarations', payload),
  getIndexReferences: (payload) => ipcRenderer.invoke('index:references', payload),
  getIndexCandidates: (payload) => ipcRenderer.invoke('index:candidates', payload),
  getIndexCallHierarchy: (payload) => ipcRenderer.invoke('index:call-hierarchy', payload),
  getIndexDependencies: (payload) => ipcRenderer.invoke('index:dependencies', payload),
  findIndexSymbols: (payload) => ipcRenderer.invoke('index:symbols', payload),
  listTerminalLaunchers: (payload) => ipcRenderer.invoke('terminal:launchers:list', payload),
  saveTerminalLauncher: (payload) => ipcRenderer.invoke('terminal:launchers:save', payload),
  deleteTerminalLauncher: (payload) => ipcRenderer.invoke('terminal:launchers:delete', payload),
  createTerminal: (payload) => ipcRenderer.invoke('terminal:create', payload),
  isTerminalRunning: (payload) => ipcRenderer.invoke('terminal:is-running', payload),
  writeTerminal: (payload) => ipcRenderer.send('terminal:write', payload),
  resizeTerminal: (payload) => ipcRenderer.send('terminal:resize', payload),
  disposeTerminal: (payload) => ipcRenderer.send('terminal:dispose', payload),
  onTerminalData: (callback) => {
    const listener = (_event, payload) => callback(payload);
    ipcRenderer.on('terminal:data', listener);
    return () => ipcRenderer.removeListener('terminal:data', listener);
  },
  onTerminalExit: (callback) => {
    const listener = (_event, payload) => callback(payload);
    ipcRenderer.on('terminal:exit', listener);
    return () => ipcRenderer.removeListener('terminal:exit', listener);
  },
  logTerminalEvent: (event, details) => {
    ipcRenderer.send('terminal:log', { event, details });
  },
});
