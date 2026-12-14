const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('pet', {
    dragStart: () => ipcRenderer.send('drag-start'),
    dragMove: () => ipcRenderer.send('drag-move'),
    dragEnd: () => ipcRenderer.send('drag-end'),
    showMenu: () => ipcRenderer.send('show-menu'),
    openNotes: () => ipcRenderer.send('open-notes'),
});