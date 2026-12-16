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