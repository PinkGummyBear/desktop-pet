const sleepInput = document.getElementById('sleep');
const breakInput = document.getElementById('break');
const remindersInput = document.getElementById('reminders');
const saveButton = document.getElementById('save');
const message = document.getElementById('message');
const skinInput = document.getElementById('skin');
const chatterInput = document.getElementById('chatter');
const soundInput = document.getElementById('sound');

function fill(settings) {
    chatterInput.checked = settings.chatter;
    skinInput.value = settings.skin;
    sleepInput.value = settings.sleepAfterMinutes;
    breakInput.value = settings.breakAfterMinutes;
    remindersInput.checked = settings.breakReminders;
    soundInput.checked = settings.sound;
    updateBreakField();
}

// the break time only matters when reminders are on
function updateBreakField() {
    breakInput.disabled = !remindersInput.checked;
}

remindersInput.addEventListener('change', updateBreakField);

saveButton.addEventListener('click', () => {
    window.pet.saveSettings({
        sleepAfterMinutes: Number(sleepInput.value),
        breakAfterMinutes: Number(breakInput.value),
        breakReminders: remindersInput.checked,
        skin: skinInput.value,
        chatter: chatterInput.checked,
        sound: soundInput.checked,
    }).then((saved) => {
        // Show what was really saved (out-of-range values get corrected)
        fill(saved);
        message.textContent = 'Saved.';
        setTimeout(() => {message.textContent = '';}, 2000);
    });
});

window.pet.getSettings().then(fill)