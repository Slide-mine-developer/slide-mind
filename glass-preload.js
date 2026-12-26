const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('glass', {
  get: () => ipcRenderer.invoke('glass:get'),
  act: (id) => ipcRenderer.send('glass:action', id),
  onState: (f) => ipcRenderer.on('glass:state', (_e, s) => f(s)),
});
