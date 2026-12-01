const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('invictus', {
  isElectron: true,
  secretAvailable: () => ipcRenderer.invoke('secret:available'),
  secretGet: (name) => ipcRenderer.invoke('secret:get-present', name),
  secretSet: (name, value) => ipcRenderer.invoke('secret:set', name, value),
  request: (req) => ipcRenderer.invoke('http:request', req),
  onChunk: (cb) => {
    const h = (_e, id, chunk) => cb(id, chunk);
    ipcRenderer.on('http:chunk', h);
    return () => ipcRenderer.removeListener('http:chunk', h);
  },
  savePdf: (name) => ipcRenderer.invoke('pdf:save', name),
});
