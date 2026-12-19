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
    element.addEventListener('pointerdown', (event) => {
        if (event.button !== 0) return;
        dragging = true;
        element.setPointerCapture(event.pointerId);
        window.pet.dragStart();
    });

    element.addEventListener('pointermove', () => {
        if (dragging) window.pet.dragMove();
    });

    element.addEventListener('pointerup', stopDragging);
    element.addEventListener('pointercancel', stopDragging);
    element.addEventListener('dblclick', () => window.pet.openNotes());
}

document.querySelectorAll('.hit').forEach(attachPetEvents);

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

window.pet.onSay((text) => {
    bubble.textContent = text;
    bubble.classList.add('visible');
    document.body.classList.add('talking'); // the flame flares up
    // Hide the bubble after 10 seconds
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(() => {
        bubble.classList.remove('visible');
        document.body.classList.remove('talking');
    }, 10000);
});