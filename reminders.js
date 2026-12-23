const fs = require('fs');

// Shape: [{ id, noteId, text, dueAt, daily? }]
// dueAt = milliseconds since 1970, daily = "HH:MM" for reminders that repeat every day
let file = '';
let reminders = [];

const MAX_MINUTES = 24 * 60;
const MAX_TEXT = 60; // the speech bubble is small

// "00:00" to "23:59"
function isTime(value) {
    return /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

// The next moment the clock shows this time: today, or tomorrow if it has passed
function nextTime(time, now = Date.now()) {
    const [hours, minutes] = time.split(':').map(Number);
    const date = new Date(now);
    date.setHours(hours, minutes, 0, 0);
    if (date.getTime() <= now) date.setDate(date.getDate() + 1);
    return date.getTime();
}

function isValid(r) {
    return r
        && Number.isFinite(r.id)
        && Number.isFinite(r.noteId)
        && typeof r.text === 'string'
        && Number.isFinite(r.dueAt)
        && (r.daily === undefined || isTime(r.daily));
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
function store(noteId, text, timing) {
    let shown = String(text).trim();
    if (!shown || !Number.isFinite(Number(noteId))) return all();
    if (shown.length > MAX_TEXT) shown = shown.slice(0, MAX_TEXT - 3) + '...';

    reminders = reminders.filter((r) => r.noteId !== Number(noteId));
    reminders.push({ id: Date.now(), noteId: Number(noteId), text: shown, ...timing });
    save();
    return all();
}

// Once, a number of minutes from now
function add(noteId, text, minutes) {
    const n = Number(minutes);
    const clamped = Number.isFinite(n) ? Math.min(MAX_MINUTES, Math.max(1, Math.round(n))) : 15;
    return store(noteId, text, { dueAt: Date.now() + clamped * 60 * 1000 });
}

// Every day at a given time
function addDaily(noteId, text, time) {
    if (!isTime(time)) return all();
    return store(noteId, text, { dueAt: nextTime(time), daily: time });
}

function remove(noteId) {
    reminders = reminders.filter((r) => r.noteId !== Number(noteId));
    save();
    return all();
}

// Returns the reminders that are due, oldest first.
// One-time reminders are forgotten, daily ones move to their next time.
function takeDue(now = Date.now()) {
    const due = reminders.filter((r) => r.dueAt <= now).sort((a, b) => a.dueAt - b.dueAt);
    if (due.length === 0) return [];
    reminders = reminders
        .filter((r) => r.dueAt > now || r.daily)
        .map((r) => (r.dueAt > now ? r : { ...r, dueAt: nextTime(r.daily, now) }));
    save();
    return due;
}

module.exports = { init, all, add, addDaily, remove, takeDue };