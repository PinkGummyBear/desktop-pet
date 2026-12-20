const fs = require('fs');

// Shape: [{ id, noteId, text, dueAt }]  (dueAt = milliseconds since 1970)
let file = '';
let reminders = [];

const MAX_MINUTES = 24 * 60;
const MAX_TEXT = 60; // the speech bubble is small

function isValid(r) {
    return r
        && Number.isFinite(r.id)
        && Number.isFinite(r.noteId)
        && typeof r.text === 'string'
        && Number.isFinite(r.dueAt);
}

function save() {
    fs.writeFileSync(file, JSON.stringify(reminders, null, 2), 'utf8');
}

function init(filePath) {
    file = filePath;
    try {
        const data = JSON.parse(fs.readFileSync(file, 'utf8'));
        reminders = Array.isArray(data) ? data.filter(isValid) : [];
    } catch {
        reminders = []; // missing or broken file
    }
}

function all() {
    return reminders.slice();
}

// One reminder per note: adding a new one replaces the old one
function add(noteId, text, minutes) {
    let shown = String(text).trim();
    if (!shown || !Number.isFinite(Number(noteId))) return all();
    if (shown.length > MAX_TEXT) shown = shown.slice(0, MAX_TEXT - 3) + '...';

    const n = Number(minutes);
    const clamped = Number.isFinite(n) ? Math.min(MAX_MINUTES, Math.max(1, Math.round(n))) : 15;

    reminders = reminders.filter((r) => r.noteId !== Number(noteId));
    reminders.push({
        id: Date.now(),
        noteId: Number(noteId),
        text: shown,
        dueAt: Date.now() + clamped * 60 * 1000,
    });
    save();
    return all();
}

function remove(noteId) {
    reminders = reminders.filter((r) => r.noteId !== Number(noteId));
    save();
    return all();
}

// Returns the reminders that are due and forgets them, oldest first
function takeDue(now = Date.now()) {
    const due = reminders.filter((r) => r.dueAt <= now).sort((a, b) => a.dueAt - b.dueAt);
    if (due.length === 0) return [];
    reminders = reminders.filter((r) => r.dueAt > now);
    save();
    return due;
}

module.exports = { init, all, add, remove, takeDue};