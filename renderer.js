const bubble = document.getElementById('bubble');
let dragging = false;
let clickable = false;
let bubbleTimer = null;

// The window ignores the mouse except where the character is drawn
function setClickable(value) {
    if (value === clickable) return;
    clickable = value;
    window.pet.setClickable(value);
}

function updateClickable(event) {
    const target = document.elementFromPoint(event.clientX, event.clientY);
    setClickable(Boolean(target && target.closest('.hit')));
}

window.addEventListener('mousemove', (event) => {
    if (!dragging) updateClickable(event);
});

function stopDragging(event) {
    dragging = false;
    window.pet.dragEnd();
    updateClickable(event); // the cursor may have left the character
}

// Every skin has one ".hit" group: the part of the drawing that reacts to the mouse
function attachPetEvents(element) {
    let startX = 0;
    let startY = 0;
    let moved = false;

    element.addEventListener('pointerdown', (event) => {
        if (event.button !== 0) return;
        dragging = true;
        moved = false;
        startX = event.clientX;
        startY = event.clientY;
        element.setPointerCapture(event.pointerId);
        window.pet.dragStart();
    });

    element.addEventListener('pointermove', (event) => {
        if (!dragging) return;
        // Small hand shakes still count as a click
        if (Math.hypot(event.clientX - startX, event.clientY - startY) > 4) moved = true;
        window.pet.dragMove();
    });

    element.addEventListener('pointerup', (event) => {
        if (dragging && !moved) {
            poke();
            hideBubble(); // a click on the pet dismisses the speech bubble
        }
        stopDragging(event);
    });
    element.addEventListener('pointercancel', stopDragging);
    element.addEventListener('dblclick', () => window.pet.openNotes());
}

document.querySelectorAll('.hit').forEach(attachPetEvents);

// ---------- Being poked ----------
let pokeTimer = null;

function poke() {
    if (document.body.classList.contains('sleeping')) return;
    document.body.classList.add('poked');
    clearTimeout(pokeTimer);
    pokeTimer = setTimeout(() => document.body.classList.remove('poked'), 600);
}

// ---------- Eyes follow the cursor ----------
// The main process sends the cursor position as two numbers from -1 to 1
window.pet.onLook((x, y) => {
    document.body.style.setProperty('--lx', x);
    document.body.style.setProperty('--ly', y);
});

window.addEventListener('contextmenu', (event) => {
    event.preventDefault();
    window.pet.showMenu();
});

// ---------- Skin ----------
function applySkin(skin) {
    document.body.classList.remove('skin-ember', 'skin-spirit');
    document.body.classList.add(`skin-${skin}`);
}

window.pet.getSettings().then((settings) => applySkin(settings.skin));
window.pet.onSkin(applySkin);

// ---------- States and speech ----------
window.pet.onState((state) => {
    document.body.classList.toggle('sleeping', state === 'sleeping');
});

// Reminders stay longer than the other messages
function showBubble(text, duration = 10000) {
    bubble.textContent = text;
    bubble.classList.add('visible');
    document.body.classList.add('talking'); // the flame flares up
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(hideBubble, duration);
}

function hideBubble() {
    clearTimeout(bubbleTimer);
    bubble.classList.remove('visible');
    document.body.classList.remove('talking');
}

window.pet.onSay(showBubble);

// ---------- Little things the pet does on its own ----------
// Remember the cursor, so the eyes can go back to it after looking around
let cursorX = 0;
let cursorY = 0;
window.pet.onLook((x, y) => {
    cursorX = x;
    cursorY = y;
});

function setLook(x, y){
    document.body.style.setProperty('--lx', x);
    document.body.style.setProperty('--ly', y);
}

function lookAround() {
    setLook(-1, 0);
    setTimeout(() => setLook(1, -0.3), 900);
    setTimeout(() => setLook(cursorX, cursorY), 1900);
}

// Add a CSS class for a moment to play an animation once
function playOnce(name, duration) {
    document.body.classList.add(name);
    setTimeout(() => document.body.classList.remove(name), duration);
}

const idleActions = [
    lookAround,
    () => playOnce('act-stretch', 1600),
    () => playOnce('act-flare', 1400),
];

// Don't interrupt sleeping, talking, clicking or dragging
function isBusy() {
    const busy = ['sleeping', 'talking', 'poked'];
    return dragging || busy.some((name) => document.body.classList.contains(name));
}

function scheduleIdleAction() {
    const wait = 10000 + Math.random() * 20000; // 10 to 30 seconds
    setTimeout(() => {
        if (!isBusy()) {
            const action = idleActions[Math.floor(Math.random() * idleActions.length)];
            action();
        }
        scheduleIdleAction();
    }, wait);
}

scheduleIdleAction();

// ---------- A soft chime for reminders ----------
// Made in code with the Web Audio API, so no sound file is needed
function playChime() {
    const audio = new AudioContext();
    // Two soft notes, the second one higher
    [660, 880].forEach((frequency, i) => {
        const start = audio.currentTime + i * 0.18;
        const tone = audio.createOscillator();
        const volume = audio.createGain();
        tone.type = 'sine';
        tone.frequency.value = frequency;
        // Fade in quickly, then fade out slowly, so there is no click
        volume.gain.setValueAtTime(0.0001, start);
        volume.gain.exponentialRampToValueAtTime(0.12, start + 0.03);
        volume.gain.exponentialRampToValueAtTime(0.0001, start + 0.9);
        tone.connect(volume).connect(audio.destination);
        tone.start(start);
        tone.stop(start + 1);
    });
    setTimeout(() => audio.close(), 1500);
}

window.pet.onChime(playChime);