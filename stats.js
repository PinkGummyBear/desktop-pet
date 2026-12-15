const list = document.getElementById('list');
const total = document.getElementById('total');

function formatTime(seconds) {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    if (h > 0) return `${h} h ${m} min`;
    if (m > 0) return `${m} min`;
    return `${seconds} s`;
}

async function render() {
    const usage = await window.pet.getUsage();
    // Most used app first
    const entries = Object.entries(usage).sort((a, b) => b[1] - a[1]);
    const sum = entries.reduce((s, [, seconds]) => s + seconds, 0);

    total.textContent = `Total: ${formatTime(sum)}`;
    list.innerHTML = '';

    const max = entries.length > 0 ? entries[0][1] : 1;
    for (const [name, seconds] of entries) {
        const nameEl = document.createElement('span');
        nameEl.textContent = name;
        const timeEl = document.createElement('span');
        timeEl.textContent = formatTime(seconds);

        const label = document.createElement('div');
        label.className = 'label';
        label.append(nameEl, timeEl);

        const fill = document.createElement('div');
        fill.className = 'fill';
        fill.style.width = `${(seconds / max) * 100}%`;
        const bar = document.createElement('div');
        bar.className = 'bar';
        bar.appendChild(fill);

        const item = document.createElement('li');
        item.append(label, bar);
        list.appendChild(item);
    }
}

render();
setInterval(render, 5000);