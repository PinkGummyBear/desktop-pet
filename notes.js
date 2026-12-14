const note = document.getElementById('note');

// Show the saved text when the window opens
window.pet.loadNotes().then((text) => {
    note.value = text;
});

// Save on every change
note.addEventListener('input', () => window.pet.saveNotes(note.value));