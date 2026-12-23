const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('pet', {
    dragStart: () => ipcRenderer.send('drag-start'),
    dragMove: () => ipcRenderer.send('drag-move'),
    dragEnd: () => ipcRenderer.send('drag-end'),
    showMenu: () => ipcRenderer.send('show-menu'),
    openNotes: () => ipcRenderer.send('open-notes'),
    loadNotes: () => ipcRenderer.invoke('load-notes'),
    saveNotes: (text) => ipcRenderer.send('save-notes', text),
    getUsage: () => ipcRenderer.invoke('get-usage'),
    getUsageAll: () => ipcRenderer.invoke('get-usage-all'),
    setClickable: (clickable) => ipcRenderer.send('set-clickable', clickable),
    getSettings: () => ipcRenderer.invoke('get-settings'),
    saveSettings: (settings) => ipcRenderer.invoke('save-settings', settings),
    onState: (callback) => ipcRenderer.on('pet-state', (event, state) => callback(state)),
        onSay: (callback) => ipcRenderer.on('pet-say', (event, text, duration) => callback(text, duration)),
    onSkin: (callback) => ipcRenderer.on('skin', (event, skin) => callback(skin)),
    onLook: (callback) => ipcRenderer.on('look', (event, x, y) => callback(x, y)),
    getReminders: () => ipcRenderer.invoke('get-reminders'),
    addReminder: (noteId, text, minutes) => ipcRenderer.invoke('add-reminder', noteId, text, minutes),
    removeReminder: (noteId) => ipcRenderer.invoke('remove-reminder', noteId),
    addDailyReminder: (noteId, text, time) => ipcRenderer.invoke('add-daily-reminder', noteId, text, time),
});