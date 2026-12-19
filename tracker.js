const { app, powerMonitor} = require('electron');
const path = require('path');
const fs = require('fs');
const activeWin = require('active-win');

const INTERVAL_MS = 5000; // how often we check
const IDLE_LIMIT_S = 60; // no input for this long = not counting
const IGNORED_APPS = ['Electron', 'desktop-pet']; // the pet itself

const usageFile = path.join(app.getPath('userData'), 'usage.json');

// Shape: { "2026-12-15": { "Code": 1234, "chrome": 560 } }  (seconds per app)
let usage = {};

function load() {
    if (!fs.existsSync(usageFile)) return;
    try {
        usage = JSON.parse(fs.readFileSync(usageFile, 'utf8'));
    } catch {
        usage = {}; // broken file; start fresh
    }
}

function save() {
    fs.writeFileSync(usageFile, JSON.stringify(usage, null, 2), 'utf8');
}

// Local date as YYYY-MM-DD
function today() {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

async function tick() {
    // Skip when the user is away from the computer
    if (powerMonitor.getSystemIdleTime() >= IDLE_LIMIT_S) return;

    try {
        const info = await activeWin();
        if (!info) return;

        const name = info.owner.name;
        if (IGNORED_APPS.includes(name)) return;
        const day = today();
        usage[day] = usage[day] || {};
        usage[day][name] = (usage[day][name] || 0) + INTERVAL_MS / 1000;
        save();
    } catch (error) {
        console.error('tracker error:', error.message);
    }
}

function start() {
    load();
    setInterval(tick, INTERVAL_MS);
}

function getToday() {
    const all = usage[today()] || {};
    // Hide ignored apps, including ones counted before the filter existed
    return Object.fromEntries(
        Object.entries(all).filter(([name]) => !IGNORED_APPS.includes(name))
    );
}

// Every measured day, without the ignored apps: { "2026-12-18": { "Code": 1234 } }
function getAll() {
    const result = {};
    for (const [day, apps] of Object.entries(usage)) {
        result[day] = Object.fromEntries(
            Object.entries(apps).filter(([name]) => !IGNORED_APPS.includes(name))
        );
    }
    return result;
}

module.exports = { start, getToday, getAll };