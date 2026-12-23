const note = document.getElementById('note');
const list = document.getElementById('list');
const addButton = document.getElementById('add');
const deleteButton = document.getElementById('delete');
const search = document.getElementById('search');

const minutesInput = document.getElementById('minutes');
const remindButton = document.getElementById('remind');
const reminderInfo = document.getElementById('reminder-info');
const reminderText = document.getElementById('reminder-text');
const cancelButton = document.getElementById('cancel-reminder');
const dailyInput = document.getElementById('daily-time');
const dailyButton = document.getElementById('remind-daily');

let notes = [];
let activeId = null;
let query = '';
let reminders = [];

function activeNote() {
    return notes.find((n) => n.id === activeId);
}

function renderList() {
    list.innerHTML = '';

    // Only the notes that contain the search text (upper/lower case does not matter)
    const visible = notes.filter((n) => n.text.toLowerCase().includes(query));
    if (visible.length === 0) {
        const empty = document.createElement('li');
        empty.className = 'no-match';
        empty.textContent = 'No matches';
        list.appendChild(empty);
        return;
    }

    for (const n of visible) {
        const button = document.createElement('button');
        // The first line is the title
        button.textContent = n.text.split('\n')[0] || 'Empty note';
        button.className = n.id === activeId ? 'active' : '';
        button.addEventListener('click', () => select(n.id));

        const item = document.createElement('li');
        item.appendChild(button);
        list.appendChild(item);
    }
}

// "in 12 min", "in 1 h 5 min"
function formatLeft(dueAt) {
    const minutes = Math.ceil((dueAt - Date.now()) / 60000);
    if (minutes <= 0) return 'any second now';
    if (minutes < 60) return `in ${minutes} min`;
    const hours = Math.floor(minutes / 60);
    const rest = minutes % 60;
    return rest === 0 ? `in ${hours} h` : `in ${hours} h ${rest} min`;
}

function renderReminder() {
    const current = reminders.find((r) => r.noteId === activeId);
    reminderInfo.hidden = !current;
    if (!current) return;
    reminderText.textContent = current.daily
        ? `Reminder every day at ${current.daily}`
        : `Reminder ${formatLeft(current.dueAt)}`;
}

function loadReminders() {
    return window.pet.getReminders().then((all) => {
        reminders = all;
        renderReminder();
    });
}

function select(id) {
    activeId = id;
    note.value = activeNote().text;
    deleteButton.textContent = 'Delete';
    renderList();
    renderReminder();
    note.focus();
}

function addNote() {
    // Show every note again so the new, empty one is visible
    search.value = '';
    query = '';

    const newNote = { id: Date.now(), text: '' };
    notes.unshift(newNote);
    window.pet.saveNotes(notes);
    select(newNote.id);
}

addButton.addEventListener('click', addNote);

search.addEventListener('input', () => {
    query = search.value.trim().toLowerCase();
    renderList();
});

note.addEventListener('input', () => {
    activeNote().text = note.value;
    window.pet.saveNotes(notes);
    renderList();
});

deleteButton.addEventListener('click', () => {
    // Ask for a second click before deleting
    if (deleteButton.textContent === 'Delete') {
        deleteButton.textContent = 'Click again to delete';
        return;
    }
    window.pet.removeReminder(activeId).then((all) => { reminders = all; });
    notes = notes.filter((n) => n.id !== activeId);
    window.pet.saveNotes(notes);
    if (notes.length === 0) addNote();
    else select(notes[0].id);
});

// Show the saved notes when the window opens
window.pet.loadNotes().then((saved) => {
    notes = saved;
    if (notes.length === 0) addNote();
    else select(notes[0].id);
});

// ---------- Reminders ----------
// The first line of the note is what the pet will say
function reminderLine(button) {
    const text = activeNote().text.trim().split('\n')[0];
    if (!text) {
        const label = button.textContent;
        button.textContent = 'Write something first';
        setTimeout(() => { button.textContent = label; }, 2000);
    }
    return text;
}

function showReminders(all) {
    reminders = all;
    renderReminder();
}

function setReminder(minutes) {
    const text = reminderLine(remindButton);
    if (!text) return;
    minutesInput.value = minutes;
    window.pet.addReminder(activeId, text, minutes).then(showReminders);
}

remindButton.addEventListener('click', () => setReminder(Number(minutesInput.value)));

// Quick buttons: 5, 15, 30 and 60 minutes with one click
document.querySelectorAll('#quick button').forEach((button) => {
    button.addEventListener('click', () => setReminder(Number(button.dataset.minutes)));
});

dailyButton.addEventListener('click', () => {
    if (!dailyInput.value) return; // no time chosen
    const text = reminderLine(dailyButton);
    if (text) window.pet.addDailyReminder(activeId, text, dailyInput.value).then(showReminders);
});

cancelButton.addEventListener('click', () => {
    window.pet.removeReminder(activeId).then((all) => {
        reminders = all;
        renderReminder();
    });
});

loadReminders();
setInterval(loadReminders, 10000); // keeps the "in 12 min" text fresh