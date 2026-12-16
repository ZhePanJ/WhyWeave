const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('whyWeave', {
  platform: process.platform,
  pickRepository: () => ipcRenderer.invoke('spaces:pick-repository'),
  createSpace: (space) => ipcRenderer.invoke('spaces:create', space),
  listSpaces: () => ipcRenderer.invoke('spaces:list'),
  openSpace: (directoryName) => ipcRenderer.invoke('spaces:open', directoryName),
  removeSpace: (space) => ipcRenderer.invoke('spaces:remove', space),
  listDirectory: (payload) => ipcRenderer.invoke('reader:list-directory', payload),
  readFile: (payload) => ipcRenderer.invoke('reader:read-file', payload),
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
  testInferenceConnection: (payload) => ipcRenderer.invoke('inferences:config:test', payload),
  onInferenceUpdated: (callback) => {
    const listener = (_event, update) => callback(update);
    ipcRenderer.on('inferences:updated', listener);
    return () => ipcRenderer.removeListener('inferences:updated', listener);
  },
  detectHookTools: () => ipcRenderer.invoke('hooks:detect'),
  installHooks: (clientIds) => ipcRenderer.invoke('hooks:install', clientIds),
  reinstallHooks: (clientIds) => ipcRenderer.invoke('hooks:reinstall', clientIds),
  dismissHookOnboarding: () => ipcRenderer.invoke('hooks:dismiss-onboarding'),
  onOpenHookSettings: (callback) => {
    const listener = () => callback();
    ipcRenderer.on('hooks:open-settings', listener);
    return () => ipcRenderer.removeListener('hooks:open-settings', listener);
  },
});
