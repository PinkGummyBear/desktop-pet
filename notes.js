const note = document.getElementById('note');
const list = document.getElementById('list');
const addButton = document.getElementById('add');
const deleteButton = document.getElementById('delete');

let notes = [];
let activeId = null;

function activeNote() {
    return notes.find((n) => n.id === activeId);
}

function renderList() {
    list.innerHTML = '';
    for (const n of notes) {
        const button = document.createElement('button');
        // the first line is the title
        button.textContent = n.text.split('\n')[0] || 'Empty note';
        button.className = n.id === activeId ? 'active' : '';
        button.addEventListener('click', () => select (n.id));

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

function addNote(){
    const newNote = { id: Date.now(), text: ''};
    notes.unshift(newNote);
    window.pet.saveNotes(notes);
    select(newNote.id);
}

addButton.addEventListener('click', addNote);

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

// Show the saved text when the window opens
window.pet.loadNotes().then((saved) => {
    notes = saved;
    if (notes.length === 0) addNote();
    else select(notes[0].id);
});

