const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('presenter', {
  act: (id) => ipcRenderer.send('present:act', id),
  onState: (f) => ipcRenderer.on('present:state', (_e, s) => f(s)),
});
