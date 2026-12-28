# Desktop Pet

A small desktop pet for Windows: a quiet little character that sits on your desktop, keeps your notes, reminds you of things, measures which apps you use and tells you when to take a break. Everything stays on your computer.

![The two characters, Spirit and Ember: awake, asleep and talking](docs/character.png)

## Features

- **A character that is just there.** It sits on top of your other windows and you can drag it anywhere. Only the drawn character reacts to the mouse; the rest of its window is click-through.
- **Two characters.** *Spirit*, a floating spirit with a waving smoke tail and a flame on its head, and *Ember*, a small burning piece of charcoal. Switch in Settings, no restart needed.
- **It notices you.** Its eyes follow the cursor, it reacts when you click it, and it says hello when it starts or when you return after a long break (can be turned off).
- **Sleeps when you are away.** After a few minutes without keyboard or mouse input the flame burns low and it falls asleep. It wakes up when you come back.
- **Break reminders.** After a long stretch of continuous use it says so in a speech bubble. A 5 minute pause counts as a real break.
- **Notes.** Any number of notes, saved automatically, with a search box that filters them while you type.
- **Note reminders.** Pick 5, 15, 30 or 60 minutes (or type any number up to 24 hours) and the pet says the first line of the note in a speech bubble. Reminders survive a restart.
- **Daily reminders.** Pick a time and the pet reminds you every day. If it was closed at that time, it tells you once at the next start.
- **A soft chime.** Note reminders play a short, quiet sound. It can be turned off in Settings.
- **App usage.** See how long you spent in each app, for today or for the last 7 days (daily bars plus a per-app list). Time is not counted while you are idle.
- **Settings.** Choose the character, the sleep delay and the break interval, and turn greetings or break reminders off.
- **Start with Windows** (packaged build): one checkbox in the right-click menu.

## Screenshots

The screenshots show sample data.

<table>
  <tr>
    <td align="center"><b>Usage, 7 days</b></td>
    <td align="center"><b>Notes</b></td>
    <td align="center"><b>Settings</b></td>
  </tr>
  <tr>
    <td><img src="docs/usage.png" width="260" alt="Usage window with the 7 day view"></td>
    <td><img src="docs/notes.png" width="300" alt="Notes window"></td>
    <td><img src="docs/settings.png" width="230" alt="Settings window"></td>
  </tr>
</table>

## Controls

| Action | What it does |
| --- | --- |
| Drag with the left mouse button | Move the pet |
| Click the pet | It reacts, and the speech bubble closes |
| Double-click the pet | Open the notes |
| Right-click the pet | Open the menu: Notes, Today's usage, Settings, Start with Windows, Quit |

## Getting started

Requirements: Windows and [Node.js](https://nodejs.org) 22.12 or newer.

```
git clone https://github.com/PinkGummyBear/desktop-pet.git
cd desktop-pet
npm install
npm start
```

### Build an `.exe`

```
npm run package
```

The app is created in `dist\desktop-pet-win32-x64`. Move that folder somewhere permanent, run `desktop-pet.exe`, then tick **Start with Windows** in the right-click menu. The option only works in the packaged build, and it remembers the exe's location, so set it up after the folder is in its final place.

The executable is not code-signed, so Windows SmartScreen may show a "Windows protected your PC" warning on the first run. Choose **More info**, then **Run anyway**.

## Your data and privacy

Nothing leaves your computer: there are no accounts and no analytics. The only network request the app's code makes is to the Ollama server on your own machine (`127.0.0.1`), when you use the chat. The conversation is kept in memory only and is gone when you quit the pet.

- Only the **name of the foreground app** is recorded (for example `Code`), never window titles, page titles or anything you type.
- Time is counted every 5 seconds while the app is in the foreground, and not at all after 60 seconds without input. The pet itself is ignored.
- Usage is only measured while the pet is running.
- The cursor position is read only to move the eyes. It is never stored.

Data files live in `%APPDATA%\desktop-pet\`:

| File | Contents |
| --- | --- |
| `notes.json` | Your notes |
| `usage.json` | Seconds per app, per day |
| `reminders.json` | Pending note reminders |
| `settings.json` | Your settings |

Delete a file to reset that part.

## How it works

The app is built with Electron and plain JavaScript, HTML and CSS. There is no framework and no build step.

- Each character is an inline SVG. The skin and the states (awake, asleep, talking, clicked) are CSS classes on `<body>`.
- The main process checks the system idle time once a second to decide when to sleep and when to remind you.
- The foreground app is read with [`active-win`](https://github.com/sindresorhus/active-win). It is pinned to version 8 because newer versions are ESM-only.
- The renderer talks to the main process only through a small bridge in `preload.js`.
- Every window uses a strict content security policy (`default-src 'self'`), so there are no inline scripts or style attributes.

### Project structure

```
main.js          windows, menu, settings, sleep, break and greeting logic
preload.js       the bridge between the windows and main.js
tracker.js       measures time per app and stores it
reminders.js     stores note reminders and tells which are due
ai.js            talks to the local Ollama server
chat.*           chat window
index.html       the pet itself (SVG characters, speech bubble)
style.css        the pet's animations and states
renderer.js      dragging, click-through, speech bubble
notes.*          notes window (search, add, delete, reminders)
stats.*          usage window (today and 7 days)
settings.*       settings window
icon.ico         app icon
```

## Limitations

- Built for Windows only.
- Usage is measured and reminders fire only while the pet is running. A missed reminder is shown at the next start.
- The packaged exe is unsigned (see above).
- "Continuous use" is an approximation: any pause shorter than 5 minutes does not reset the counter.