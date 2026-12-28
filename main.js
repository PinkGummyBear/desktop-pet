const { app, BrowserWindow, ipcMain, Menu, screen, powerMonitor} = require('electron');
const path = require('path');
const fs = require('fs');
const tracker = require('./tracker');
const reminders = require('./reminders');
const ai = require('./ai');

const WIDTH = 160;
const HEIGHT = 220; // extra room above the pet for the speech bubble
// ---------- Settings ----------
const settingsFile = path.join(app.getPath('userData'), 'settings.json');
const defaultSettings = { sleepAfterMinutes: 2, breakAfterMinutes: 60, breakReminders: true, skin: 'spirit', chatter: true, sound: true};
let settings = { ...defaultSettings };

function toNumber(value, min, max, fallback) {
    const n = Number(value);
    if (!Number.isFinite(n)) return fallback;
    return Math.min(max, Math.max(min, Math.round(n)));
}

// Never trust the values blindly: keep them in a sane range
function sanitize(input) {
    return {
        sleepAfterMinutes: toNumber(input.sleepAfterMinutes, 1, 120, defaultSettings.sleepAfterMinutes),
        breakAfterMinutes: toNumber(input.breakAfterMinutes, 5, 480, defaultSettings.breakAfterMinutes),
        breakReminders: Boolean(input.breakReminders ?? defaultSettings.breakReminders),
        skin: ['ember', 'spirit'].includes(input.skin) ? input.skin : defaultSettings.skin,
        chatter: Boolean(input.chatter ?? defaultSettings.chatter),
        sound: Boolean(input.sound ?? defaultSettings.sound),
    };
}

function loadSettings() {
    try {
        settings = sanitize(JSON.parse(fs.readFileSync(settingsFile, 'utf8')));
    } catch {
        settings = { ...defaultSettings }; // missing or broken file
    }
}

ipcMain.handle('get-settings', () => settings);

ipcMain.handle('save-settings', (event, input) => {
    settings = sanitize(input);
    fs.writeFileSync(settingsFile, JSON.stringify(settings, null, 2), 'utf8');
    if (win) win.webContents.send('skin', settings.skin);
    return settings;
})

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
    // Click-through by default: the renderer switches it off over the character
    win.setIgnoreMouseEvents(true, { forward: true });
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

ipcMain.on('set-clickable', (event, clickable) => {
    if (clickable) {
        win.setIgnoreMouseEvents(false);
    } else {
        win.setIgnoreMouseEvents(true, { forward: true});
    }
});

ipcMain.on('show-menu', () => {
    Menu.buildFromTemplate([
        { label: 'Notes', click: openNotes },
        { label: "Today's usage", click: openStats },
        { label: 'Settings', click: openSettings },
        { label: 'Chat', click: openChat },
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
        height: 420, 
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
        width: 420,
        height: 480,
        title: 'Usage',
        webPreferences: { preload: path.join(__dirname, 'preload.js') },
    });
    statsWin.removeMenu();
    statsWin.loadFile('stats.html');
    statsWin.on('closed', () => {
        statsWin = null;
    });
}
let settingsWin = null;

function openSettings() {
    if (settingsWin) {
        settingsWin.focus();
        return;
    }

    settingsWin = new BrowserWindow({
        width: 320,
        height: 480,
        title: 'Settings',
        resizable: false,
        webPreferences: { preload: path.join(__dirname, 'preload.js')},
    });
    settingsWin.removeMenu();
    settingsWin.loadFile('settings.html');
    settingsWin.on('closed', () => {
        settingsWin = null;
    });
}

let chatWin = null;

function openChat() {
    if (chatWin) {
        chatWin.focus();
        return;
    }

    chatWin = new BrowserWindow({
        width: 340,
        height: 440,
        title: 'Chat',
        webPreferences: { preload: path.join(__dirname, 'preload.js') },
    });
    chatWin.removeMenu();
    chatWin.loadFile('chat.html');
    chatWin.on('closed', () => {
        chatWin = null;
    });
}

ipcMain.handle('chat-history', () => ai.getHistory());
ipcMain.handle('chat-send', async (event, text) => {
    const result = await ai.ask(text);
    // The pet says it too; long answers are shortened for the small bubble
    if (result.ok) {
        const short = result.reply.length > 90 ? result.reply.slice(0, 87) + '...' : result.reply;
        say(short, 15000);
    }
    return result;
});

ipcMain.handle('get-usage', () => tracker.getToday());
ipcMain.handle('get-usage-all', () => tracker.getAll());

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

ipcMain.handle('get-reminders', () => reminders.all());
ipcMain.handle('add-reminder', (event, noteId, text, minutes) => reminders.add(noteId, text, minutes));
ipcMain.handle('add-daily-reminder', (event, noteId, text, time) => reminders.addDaily(noteId, text, time));
ipcMain.handle('remove-reminder', (event, noteId) => reminders.remove(noteId));

const SLEEP_AFTER_S = 120;
let sleeping = false;

const WELCOME_BACK_AFTER_MS = 10 * 60 * 1000; // only greet after a long absence
let sleepStartedAt = 0;
let sleepBlockUntil = 0; // a reminder keeps the pet awake for a moment

function say(text, duration) {
    if (win) win.webContents.send('pet-say', text, duration);
}

function checkSleep() {
    if (Date.now() < sleepBlockUntil) return;
    const shouldSleep = powerMonitor.getSystemIdleTime() >= settings.sleepAfterMinutes * 60;
    if (shouldSleep === sleeping) return; // nothing changed
    sleeping = shouldSleep;
    if (sleeping) {
        sleepStartedAt = Date.now();
    } else if (settings.chatter && Date.now() - sleepStartedAt > WELCOME_BACK_AFTER_MS) {
        say('Welcome back.');
    }
    win.webContents.send('pet-state', sleeping ? 'sleeping' : 'awake');
}

const BREAK_RESET_IDLE_S = 5 * 60; // a 5 minute pause counts as a break
let activeSeconds = 0;

function checkBreak() {
    if (!settings.breakReminders || powerMonitor.getSystemIdleTime() >= BREAK_RESET_IDLE_S) {
        activeSeconds = 0; // had a real break (or reminders are off)
        return;
    }
    activeSeconds += 1;
    if (activeSeconds >= settings.breakAfterMinutes * 60 && !sleeping) {
        win.webContents.send('pet-say', "You've been at it for a while. Time for a short break?");
        activeSeconds = 0;
    }
}
const pendingReminders = [];
let lastReminderAt = Date.now() + 4000; // after a restart, wait a bit so the greeting is not covered

function checkReminders() {
    pendingReminders.push(...reminders.takeDue());
    // One bubble at a time: the next one waits until the last one is gone
    if (pendingReminders.length === 0 || Date.now() - lastReminderAt < 31000) return;

    const next = pendingReminders.shift();
    lastReminderAt = Date.now();
    if (sleeping) {
        sleeping = false; // wake up for this
        win.webContents.send('pet-state', 'awake');
    }
    sleepBlockUntil = Date.now() + 30000; // stay awake for a while, even without input
    say(`Reminder: ${next.text}`, 30000); // reminders stay for 30 seconds
    if (settings.sound) win.webContents.send('chime');
}

function greet() {
    if (!settings.chatter) return;
    const hour = new Date().getHours();
    let text = 'Good evening.';
    if (hour < 5) text = "Still up? I'll keep watch.";
    else if (hour < 12) text = 'Good morning.';
    else if (hour < 18) text = 'Good afternoon.';
    say(text);
}

// Tell the renderer where the cursor is, so the eyes can follow it.
// Two numbers from -1 to 1: how far left/right and up/down it is from the pet's head.
let lastLook = '';

function sendLook() {
    if (!win) return;
    const cursor = screen.getCursorScreenPoint();
    const bounds = win.getBounds();
    const clamp = (v) => Math.max(-1, Math.min(1, v));
    const x = clamp((cursor.x - (bounds.x + bounds.width / 2)) / 250);
    const y = clamp((cursor.y - (bounds.y + bounds.height * 0.55)) / 250);
    const key = `${x.toFixed(2)}, ${y.toFixed(2)}`;
    if (key === lastLook) return; // nothing changed
    lastLook = key;
    win.webContents.send('look', Number(x.toFixed(2)), Number(y.toFixed(2)));
}

if (app.requestSingleInstanceLock()) {
    app.whenReady().then(() => {
        loadSettings();
        reminders.init(path.join(app.getPath('userData'), 'reminders.json'));
        createWindow();
        tracker.start();
        setInterval(checkSleep, 1000);
        setInterval(checkBreak, 1000);
        setInterval(sendLook, 100);
        setInterval(checkReminders, 1000);
        setTimeout(greet, 3000);
    });
} else {
    app.quit(); // another copy is already running
}

app.on('window-all-closed', () => app.quit());