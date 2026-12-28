const messages = document.getElementById('messages');
const form = document.getElementById('form');
const input = document.getElementById('input');
const sendButton = document.getElementById('send');
// textContent, never innerHTML: what the model writes stays plain text
function addMessage(kind, text) {
    const item = document.createElement('li');
    item.className = kind;
    item.textContent = text;
    messages.appendChild(item);
    messages.scrollTop = messages.scrollHeight;
    return item;
}

form.addEventListener('submit', async (event) => {
    event.preventDefault(); // do not reload the page
    const text = input.value.trim();
    if (!text || sendButton.disabled) return;

    addMessage('user', text);
    input.value = '';
    sendButton.disabled = true;
    const waiting = addMessage('assistant', 'Thinking...');

    const result = await window.pet.chatSend(text);
    waiting.className = result.ok ? 'assistant' : 'error';
    waiting.textContent = result.reply;
    messages.scrollTop = messages.scrollHeight;
    sendButton.disabled = false;
    input.focus();
});


// Show the earlier conversation when the window is opened again
window.pet.chatHistory().then((history) => {
    history.forEach((message) => addMessage(message.role, message.content));
});