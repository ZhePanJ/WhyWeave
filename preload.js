const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('whyWeave', {
  platform: process.platform,
  pickRepository: () => ipcRenderer.invoke('spaces:pick-repository'),
  createSpace: (space) => ipcRenderer.invoke('spaces:create', space),
});
