const petElement = document.querySelector('.body');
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
    setClickable(Boolean(target && target.closest('.body')));
}

window.addEventListener('mousemove', (event) => {
    if (!dragging) updateClickable(event);
});

petElement.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return;
    dragging = true;
    petElement.setPointerCapture(event.pointerId);
    window.pet.dragStart();
});

petElement.addEventListener('pointermove', () => {
    if (dragging) window.pet.dragMove();
});

function stopDragging(event) {
    dragging = false;
    window.pet.dragEnd();
    updateClickable(event); // the cursor may have left the character
}

petElement.addEventListener('pointerup', stopDragging);
petElement.addEventListener('pointercancel', stopDragging);

window.addEventListener('contextmenu', (event) => {
    event.preventDefault();
    window.pet.showMenu();
});

petElement.addEventListener('dblclick', () => window.pet.openNotes());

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