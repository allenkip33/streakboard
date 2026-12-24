# Streakboard

Streakboard helps you keep up any goal by doing a little each day. Check in, watch the links of your chain join up, and get a reminder at the time you choose. If you miss that time, the reminder moves back so the day isn't lost.

It runs in the browser on phones and laptops, can be installed like an app, and works offline. There are no accounts.

## What it does

**Goals and check-ins**
- Set the minutes, the days and a colour for each goal, or aim for a number of times a week on any days.
- Check in with one tap. Change the minutes, or fix an earlier day, whenever you need to.
- Break a goal into milestones and tasks. You can paste a plan from anywhere.
- Start from a ready-made plan: cybersecurity, fitness, reading or learning a language.

**Streaks**
- Rest days never break a streak.
- Each goal has 2 streak freezes a month, used automatically when you miss a day.
- Weekly goals run Monday to Sunday, and their streak ends only if a week finishes short.
- Changing a goal's schedule doesn't change the streak you have already earned.

**Reminders that adapt**
- Every goal has its own reminder time, in your device's time zone.
- A missed reminder comes back after 30 minutes, 1 hour or 2 hours, up to 3 times that day. You can also turn this off.
- Reminders stop as soon as you check in, or once a weekly goal is met.
- Buttons on the notification let you check in or postpone without opening the app. Browsers without notification buttons, such as Safari, open the app instead.

**Your data**
- Progress is stored in your own browser. You can download a backup and restore it on another device.
- The app suggests a backup every few weeks.
- With reminders on, the server keeps only what it needs to send them: the browser's push address, your time zone, and each goal's name, schedule, streak and latest check-in.

## Technology

| Part | Built with |
|---|---|
| Interface | HTML, CSS and JavaScript modules, with no framework or build step |
| Install and offline use | Web app manifest and a service worker |
| Storage in the browser | `localStorage` for progress, IndexedDB for check-ins made from a notification |
| Server | Node.js 20 or newer, using only its built-in modules |
| Notifications | Web Push, with VAPID (RFC 8292) and message encryption (RFC 8291) written on Node's `crypto` |
| Server storage | JSON files |
| Tests | Node's built-in test runner |
| Packaging | Docker |

The app has no third-party dependencies, so there are no packages to install.

## Run it on your computer

    npm start    # then open http://localhost:3000
    npm test

## Where things are

| File | Purpose |
|---|---|
| `server.js` | Serves the app, stores reminder settings and sends what is due |
| `reminders.js` | Decides when a reminder is due, postponed or finished |
| `push.js` | Encrypts and sends push messages |
| `public/app.js` | Screens and forms |
| `public/logic.js` | Streaks, freezes and schedules |
| `public/templates.js` | Ready-made plans |
| `public/sw.js`, `public/queue.js` | Offline copy, notifications and their buttons |
| `test/` | Automated tests |
