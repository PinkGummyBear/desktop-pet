const note = document.getElementById('note');
const list = document.getElementById('list');
const addButton = document.getElementById('add');
const deleteButton = document.getElementById('delete');
const search = document.getElementById('search');

let notes = [];
let activeId = null;
let query = '';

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

function select(id) {
    activeId = id;
    note.value = activeNote().text;
    deleteButton.textContent = 'Delete';
    renderList();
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