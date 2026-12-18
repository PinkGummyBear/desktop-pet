const total = document.getElementById('total');
const list = document.getElementById('list');
const chart = document.getElementById('chart');
const tabToday = document.getElementById('tab-today');
const tabWeek = document.getElementById('tab-week');

let allUsage = {}; // { "2026-12-18": { "Code": 1234, ... }, ... }
let view = 'today';

function formatTime(seconds) {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    if (h > 0) return `${h} h ${m} min`;
    if (m > 0) return `${m} min`;
    return `${seconds} s`;
}

// Short version for the chart columns
function formatShort(seconds) {
    if (seconds <= 0) return '-';
    if (seconds >= 3600) return `${(seconds / 3600).toFixed(1)}h`;
    return `${Math.max(1, Math.round(seconds / 60))}m`;
}

function sum(apps) {
    return Object.values(apps).reduce((s, seconds) => s + seconds, 0);
}

// Local date as YYYY-MM-DD, the same format the tracker uses
function dateKey(date) {
    const pad = (n) => String(n).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

// The last n days, oldest first, ending with today
function lastDays(n) {
    const days = [];
    for (let i = n - 1; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        days.push({
            key: dateKey(d),
            label: d.toLocaleDateString('en-US', { weekday: 'short' }),
            isToday: i === 0,
        });
    }
    return days;
}

// Add up the apps of several days
function sumApps(keys) {
    const sums = {};
    for (const key of keys) {
        for (const [name, seconds] of Object.entries(allUsage[key] || {})) {
            sums[name] = (sums[name] || 0) + seconds;
        }
    }
    return sums;
}

function drawChart(days) {
    const totals = days.map((d) => sum(allUsage[d.key] || {}));
    const max = Math.max(...totals, 1);

    chart.replaceChildren();
    days.forEach((day, i) => {
        const value = document.createElement('div');
        value.className = 'col-value';
        value.textContent = formatShort(totals[i]);

        const bar = document.createElement('div');
        bar.className = totals[i] > 0 ? 'col-bar' : 'col-bar empty';
        bar.style.height = `${(totals[i] / max) * 100}%`;

        const track = document.createElement('div');
        track.className = 'col-track';
        track.appendChild(bar);

        const label = document.createElement('div');
        label.className = 'col-day';
        label.textContent = day.label;

        const col = document.createElement('div');
        col.className = day.isToday ? 'col today' : 'col';
        col.append(value, track, label);
        chart.appendChild(col);
    });
}

function drawList(apps) {
    list.replaceChildren();

    // Most used app first
    const entries = Object.entries(apps).sort((a, b) => b[1] - a[1]);
    if (entries.length === 0) {
        const note = document.createElement('li');
        note.className = 'empty-note';
        note.textContent = 'Nothing measured yet.';
        list.appendChild(note);
        return;
    }

    const max = entries[0][1];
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

function render() {
    tabToday.classList.toggle('active', view === 'today');
    tabWeek.classList.toggle('active', view === 'week');

    if (view === 'today') {
        const apps = allUsage[dateKey(new Date())] || {};
        total.textContent = `Total: ${formatTime(sum(apps))}`;
        chart.replaceChildren();
        drawList(apps);
    } else {
        const days = lastDays(7);
        const apps = sumApps(days.map((d) => d.key));
        const all = sum(apps);
        total.textContent = `Total: ${formatTime(all)} | avg ${formatTime(Math.round(all / 7))} / day`;
        drawChart(days);
        drawList(apps);
    }
}

async function load() {
    allUsage = await window.pet.getUsageAll();
    render();
}

tabToday.addEventListener('click', () => { view = 'today'; render(); });
tabWeek.addEventListener('click', () => { view = 'week'; render(); });

load();
setInterval(load, 5000);