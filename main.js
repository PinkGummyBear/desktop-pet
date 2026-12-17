const { app, BrowserWindow, ipcMain, Menu, screen, powerMonitor} = require('electron');
const path = require('path');
const fs = require('fs');
const tracker = require('./tracker')

const WIDTH = 160;
const HEIGHT = 220; // extra room above the pet for the speech bubble
let win;
let dragOffset = null;

function createWindow() {
    const { workArea } = screen.getPrimaryDisplay();

    win = new BrowserWindow({
        width: WIDTH,
        height: HEIGHT,
        // Start in the bottom-right corner, above the taskbar
        x: workArea.x + workArea.width - WIDTH - 20,
        y: workArea.y + workArea.height - HEIGHT,
        transparent: true,
        frame: false,
        resizable: false,
        hasShadow: false,
        skipTaskbar: true,
        alwaysOnTop: true,
        webPreferences: { preload: path.join(__dirname, 'preload.js') },
    });

    win.loadFile('index.html')
}

ipcMain.on('drag-start', () => {
    const cursor = screen.getCursorScreenPoint();
    const [x, y] = win.getPosition();
    dragOffset = {x: cursor.x - x, y: cursor.y - y};
});

ipcMain.on('drag-move', () => {
    if (!dragOffset) return;
    const cursor = screen.getCursorScreenPoint();
    // setBounds keeps the size fixed on scale Windows displays
    win.setBounds({
        x: cursor.x - dragOffset.x,
        y: cursor.y - dragOffset.y,
        width: WIDTH,
        height: HEIGHT,
    });
});

ipcMain.on('drag-end', () => {
    dragOffset = null;
})

ipcMain.on('show-menu', () => {
    Menu.buildFromTemplate([
        { label: 'Notes', click: openNotes },
        { label: "Today's usage", click: openStats },
        { type: 'separator' },
        {
            label: 'Start with Windows',
            type: 'checkbox',
            checked: app.getLoginItemSettings().openAtLogin,
            enabled: app.isPackaged, // only works in the packaged app
            click: (item) => app.setLoginItemSettings({ openAtLogin: item.checked }),
        },
        { label: 'Quit', click: () => app.quit() },
    ]).popup({ window: win });
});

let notesWin = null;

function openNotes() {
    // Only one notes window at a time
    if (notesWin) {
        notesWin.focus();
        return;
    }

    notesWin = new BrowserWindow({ 
        width: 360, 
        height: 360, 
        title: 'Notes',
        webPreferences: {preload: path.join(__dirname, 'preload.js')},
     });
    notesWin.removeMenu();
    notesWin.loadFile('notes.html');
    notesWin.on('closed', () => {
        notesWin = null;
    });
}

ipcMain.on('open-notes', openNotes);
let statsWin = null;

function openStats()  {
    if (statsWin) {
        statsWin.focus();
        return;
    }

    statsWin = new BrowserWindow({
        width: 320,
        height: 400,
        title: 'Usage today',
        webPreferences: { preload: path.join(__dirname, 'preload.js') },
    });
    statsWin.removeMenu();
    statsWin.loadFile('stats.html');
    statsWin.on('closed', () => {
        statsWin = null;
    });
}
ipcMain.handle('get-usage', () => tracker.getToday());

const notesFile = path.join(app.getPath('userData'), 'notes.json');
const oldNotesFile = path.join(app.getPath('userData'), 'notes.txt');

ipcMain.handle('load-notes', () => {
    if (fs.existsSync(notesFile)) {
        return JSON.parse(fs.readFileSync(notesFile, 'utf8'));
    }
    // Keep the note saved by the previous version
    if (fs.existsSync(oldNotesFile)){
        return [{ id: Date.now(), text: fs.readFileSync(oldNotesFile, 'utf8' )}];
    }
    return [];
});

ipcMain.on('save-notes', (event, notes) => {
    fs.writeFileSync(notesFile, JSON.stringify(notes, null, 2), 'utf8');
});

const SLEEP_AFTER_S = 120;
let sleeping = false;

function checkSleep() {
    const shouldSleep = powerMonitor.getSystemIdleTime() >= SLEEP_AFTER_S;
    if (shouldSleep === sleeping) return; // nothing changed
    sleeping = shouldSleep;
    win.webContents.send('pet-state', sleeping ? 'sleeping' : 'awake');
}

const BREAK_AFTER_s = 60 * 60; // remind after 1 hours of continuous use
const BREAK_RESET_IDLE_S = 5 * 60; // a 5 minute pause counts as a break
let activeSeconds = 0;

function checkBreak() {
    if (powerMonitor.getSystemIdleTime() >= BREAK_RESET_IDLE_S) {
        activeSeconds = 0; // had a real break
        return;
    }
    activeSeconds += 1;
    if (activeSeconds >= BREAK_AFTER_s && !sleeping) {
        win.webContents.send('pet-say', "You've been at it for a while. time for a short break?");
        activeSeconds = 0;
    }
}

if (app.requestSingleInstanceLock()) {
    app.whenReady().then(() => {
        createWindow();
        tracker.start();
        setInterval(checkSleep, 1000);
        setInterval(checkBreak, 1000);
    });
} else {
    app.quit(); // another copy is already running
}

app.on('window-all-closed', () => app.quit());