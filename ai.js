// Talks to the Ollama server running on this computer
const OLLAMA_URL = 'http://127.0.0.1:11434/api/chat';
const MODEL = 'llama3.2';
const MAX_HISTORY = 10; // messages the model remembers

const SYSTEM_PROMPT = [
    'You are a small, quiet spirit that lives on the desktop of the user.',
    'You are calm, kind and a little playful.',
    'Answer in English, in one to three short sentences.',
    'You can only talk: you cannot open programs, set reminders or see the screen.',
    'If you do not know something, say so.',
].join(' ');

let history = []; // kept in memory only, gone when the pet quits
let busy = false;

function getHistory() {
    return history.slice();
}

// Always resolves to { ok, reply }, so the window has something to show
async function ask(input, url = OLLAMA_URL) {
    const text = String(input).trim().slice(0, 1000);
    if (!text) return { ok: false, reply: 'Write something first.' };
    if (busy) return { ok: false, reply: 'I am still thinking...' };

    busy = true;
    const question = { role: 'user', content: text };
    try {
        const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                model: MODEL,
                messages: [{ role: 'system', content: SYSTEM_PROMPT }, ...history, question],
                stream: false,           // one complete answer
                keep_alive: '10m',       // keep the model loaded between messages
                options: { num_predict: 150 },
            }),
            signal: AbortSignal.timeout(60000),
        });
        if (response.status === 404) {
            return { ok: false, reply: `The model is missing. Run: ollama pull ${MODEL}` };
        }
        if (!response.ok) {
            return { ok: false, reply: `Ollama answered with an error (${response.status}).` };
        }
        const data = await response.json();
        const reply = String(data.message?.content ?? '').trim();
        if (!reply) return { ok: false, reply: 'I got an empty answer. Try again.' };

        history.push(question, { role: 'assistant', content: reply });
        history = history.slice(-MAX_HISTORY);
        return { ok: true, reply };
    } catch (error) {
        if (error.name === 'TimeoutError') return { ok: false, reply: 'That took too long. Try again.' };
        return { ok: false, reply: 'I cannot reach Ollama. Is it running?' };
    } finally {
        busy = false;
    }
}

module.exports = { ask, getHistory };