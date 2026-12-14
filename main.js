const { app, BrowserWindow, ipcMain, Menu, screen} = require('electron');
const path = require('path');

const SIZE = 160;
let win;
let dragOffset = null;

function createWindow() {
    const { workArea } = screen.getPrimaryDisplay();

    win = new BrowserWindow({
        width: SIZE,
        height: SIZE,
        // Start in the bottom-right corner, above the taskbar
        x: workArea.x + workArea.width - SIZE - 20,
        y: workArea.y + workArea.height - SIZE,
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
        width: SIZE,
        height: SIZE,
    });
});

ipcMain.on('drag-end', () => {
    dragOffset = null;
})

ipcMain.on('show-menu', () => {
    Menu.buildFromTemplate([{ label: 'Quit', click: () => app.quit() }]).popup({ window: win});
});

app.whenReady().then(createWindow);
app.on('window-all-closed', () => app.quit());