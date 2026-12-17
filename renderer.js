const petElement = document.getElementById('pet');
let dragging = false;

petElement.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return;
    dragging = true;
    petElement.setPointerCapture(event.pointerId);
    window.pet.dragStart();
});

petElement.addEventListener('pointermove', () => {
    if (dragging) window.pet.dragMove();
});

function stopDragging() {
    dragging = false;
    window.pet.dragEnd();
}

petElement.addEventListener('pointerup', stopDragging);
petElement.addEventListener('pointercancel', stopDragging);

window.addEventListener('contextmenu', (event) => {
    event.preventDefault();
    window.pet.showMenu();
})

petElement.addEventListener('dblclick', () => window.pet.openNotes());

window.pet.onState((state) =>{
    document.body.classList.toggle('sleeping', state === 'sleeping');
});

const bubble = document.getElementById('bubble');
let bubbleTimer = null;

window.pet.onSay((text) => {
    bubble.textContent = text;
    bubble.classList.add('visible');
    document.body.classList.add('talking'); // the ember glows brighter
    // Hide the bubble after 10 seconds
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(() => {
        bubble.classList.remove('visible');
        document.body.classList.remove('talking');
    }, 10000);
});