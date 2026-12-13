# TickOff – Web UI

A complete front-end for the TickOff habit tracker & journal, rebuilt for the web from the Android app's screens. Plain HTML, CSS and JavaScript modules: no framework, and it opens straight from disk.

Data goes through one data-access layer (`js/api/api.js`) with two interchangeable backends:

- **This browser** (default): localStorage, with demo data on first start.
- **Your Google Sheet**: a small Apps Script web app (`backend/Code.gs`) stores everything in a spreadsheet you own. Each browser keeps an offline copy and syncs changes in the background, so your laptop and phone share the same data. Setup: [`backend/SETUP.md`](backend/SETUP.md).

Screens never know which backend is active, so a future server (e.g. the AWS API) is just another backend behind the same functions.

## Run it

Double-click `index.html` (or drag it into Chrome). That's it.

Opened from disk, the page loads `js/app.bundle.js`, a prebuilt single-file copy of the modules in `js/`, because browsers block ES modules on `file://` pages. Served over http(s), it loads the source modules directly, so edits show up on refresh:

```bash
cd tickoff-web
python3 -m http.server 5173      # or: npm start
# open http://localhost:5173
```

After changing anything in `js/`, run `npm run build` to refresh `js/app.bundle.js` for double-click use. Some browsers (Firefox, Safari) are stricter with fonts on `file://`; if icons show as words there, use the local server.

On first load the app seeds sample habits, logs and journal notes. Settings › Reset data switches between an empty account and the sample data.

## Put it on GitHub Pages

The app is static files with relative paths and hash URLs, so GitHub Pages serves it as is. No secrets are in the code (the Google Sheet URL and key are typed into Settings and stay in your browser), so a public repository is fine.

1. Create a repository on GitHub, for example `tickoff` (public; Pages on private repositories needs a paid plan).
2. Upload the **contents** of this folder (so `index.html` is at the top level of the repo):
   ```bash
   cd tickoff-web
   git init
   git add .
   git commit -m "TickOff web"
   git branch -M main
   git remote add origin https://github.com/<your-user>/tickoff.git
   git push -u origin main
   ```
   Or use **Add file › Upload files** on GitHub and drag everything in.
3. In the repository: **Settings › Pages › Build and deployment** → Source **Deploy from a branch**, Branch **main** and **/ (root)** → **Save**.
4. After a minute the site is live at `https://<your-user>.github.io/tickoff/`.

To update later, commit and push again. GitHub Pages may serve the old files for a few minutes; a hard refresh (Ctrl/Cmd + Shift + R) picks up the new ones. On Android, Chrome's **⋮ › Add to Home screen** gives you an app icon (`manifest.webmanifest`).

The repository includes `.nojekyll` so GitHub serves every file untouched.

## Google Sheets backend

Full step-by-step instructions are in [`backend/SETUP.md`](backend/SETUP.md). In short:

1. New Google Sheet → **Extensions › Apps Script** → paste `backend/Code.gs` → run `setup` once.
2. **Deploy › New deployment › Web app** (Execute as **Me**, access **Anyone**) → copy the `/exec` URL.
3. In the sheet: **TickOff › Connection details** shows a connection code (URL + secret key).
4. In TickOff: **Settings › Google Sheet sync**, paste the code, then choose *Upload this browser's data* or *Start empty*.
5. Other devices: **Settings › Google Sheet sync › Connect another device** copies the code to paste on the phone, then choose *Use the sheet's data*.

How syncing works (`js/api/sheets-backend.js`):

- the app opens instantly from the browser's copy, then pulls the latest from the sheet (on start, when you come back to the tab, every 5 minutes while visible, when the connection returns, and on **Sync now**);
- every change is applied locally at once and queued as a small operation (`js/api/ops.js`); the queue is sent in batches a moment later, retried with backoff when offline, and replayed on top of fresh data;
- every operation is idempotent, so a retried request never duplicates rows;
- the sidebar (and a cloud icon on the phone header) shows *Synced*, *Syncing…*, *N changes waiting*, *Offline* or *Sync problem*.

While connected to your own sheet, every Ultimate feature is unlocked. The app-lock PIN stays on each device and is never sent to the sheet.

`npm run dev` runs `backend/Code.gs` locally in Node against an in-memory fake spreadsheet (`backend/dev/`), serves the app at http://localhost:8787 and prints a connection code, so you can try and change the backend without deploying anything.

## Layouts

The UI is responsive:

- **Below 1024px** it is the mobile app: bottom navigation, bottom sheets, single column.
- **1024px and up** it becomes a desktop dashboard: a sidebar (navigation, every habit with a one-click tick, New habit with the `N` shortcut), a header with week navigation and a Streak / List / Agenda switcher, summary tiles (today's progress, Habit Score, best active streak, this week), habit cards in a grid, two-column habit detail, side-by-side stats, score and share screens, and centered dialogs instead of bottom sheets.
- **1280px and up** adds a right-hand panel on Today (due habits, recent notes, achievements) and Journal (filter by habit, counts, streak toggle).

Breakpoints live in `css/desktop.css` and `js/core/layout.js`.

## Features

| Area | What's included |
|---|---|
| Home – Streak view | Week strip with daily completion rings, habit cards with a 7-row streak grid, note and check buttons |
| Home – List view | Sticky habit column with a horizontally scrolling day grid; tap any cell to log |
| Home – Agenda view | All / Due filter, category filter, Habit Score chip, type-aware log buttons |
| Habit types | Yes/No, Count (tap to count up to a goal), Measure (enter an amount), Quit (clean-day streaks, log slips), optional checklist (done when every step is ticked) |
| Frequency | Daily, specific weekdays, X times a week (week streaks), every N days |
| Habit detail | Colored header, current/best streak, efficiency, Done / Add Note, checklist, description sheet, habit timeline |
| Backdating | Calendar sheet to log any past day; moving the start date earlier |
| Journal | Timeline by month with notes and streak milestones, filter by habit, hide streaks (photos and voice notes exist behind `FEATURES.media` in `js/config.js`, off) |
| Statistics | Streaks, efficiency, Habit Score, totals, year grid, completions per month, weekday success, best streaks |
| Habit Score | Overall speedometer and per-category / per-habit gauges |
| Habit form | Templates, name, description, icon library with search, colors, type and goal, frequency, start date, reminders, category, checklist, archive, delete |
| Organize | Categories, archive, drag-to-reorder |
| Celebrations | Confetti on completion, perfect-day rain, 18 achievements with an unlock sheet and sound |
| Extras | Wrapped (year recap story), Share progress card, widget previews (interactive), Ultimate paywall with mock purchase |
| Settings | Home view, week start, language, dark/light/system theme, app theme color, reminders, Google Sheet sync, export/import JSON, PIN app lock, reset |

Long-press any habit (card, row or list name) for quick actions.

## Project structure

```
index.html                 App shell (loads CSS, then js/main.js or the bundle)
manifest.webmanifest       Add to Home screen (name, icons, colors)
.nojekyll                  Tells GitHub Pages to serve files as they are
backend/
  Code.gs                  ⇦ Google Sheets backend (Apps Script web app)
  SETUP.md                 Step-by-step setup guide
  dev/server.js            Runs Code.gs locally + serves the app (npm run dev)
  dev/fake-sheets.js       In-memory stand-in for SpreadsheetApp & co.
css/
  fonts.css                Self-hosted Fira Sans + Material Symbols (filled)
  tokens.css               Colors, radii, dark & light theme variables
  base.css                 Reset, app frame, header, top bar, bottom nav
  components.css           Rings, cards, heatmap, buttons, inputs, sheets, dialogs, timeline…
  screens.css              Per-screen layout
  desktop.css              Desktop dashboard layout (sidebar, KPI tiles, grids, dialogs)
js/
  main.js                  Boot, routing → screens, rendering, event delegation
  app.bundle.js            Generated by `npm run build` (used when opened from disk)
  config.js                App name, plans, palettes, languages, habit types
  api/
    api.js                 ⇦ Data-access layer: picks the backend, Sheet connection helpers
    ops.js                 Write operations shared by every backend (and Code.gs)
    local-backend.js       This browser only (localStorage)
    sheets-backend.js      Google Sheet: offline copy, queue, batched sync, status
    storage.js             localStorage with in-memory fallback
    seed.js                Sample data + default settings
    sample-media.js        Generated demo photos and voice note
  core/
    store.js               App state, selectors, actions (optimistic updates)
    stats.js               Scheduling, streaks, efficiency, Habit Score
    achievements.js        Achievement rules
    router.js              Hash router with back-stack
    dates.js, dom.js       Helpers
    theme.js, reminders.js
    layout.js              Desktop / wide breakpoints for renderers
  components/              Shared UI: sidebar, overlays (sheets/dialogs/toasts), charts, calendar,
                           habit check buttons & sheets, timeline, note editor, icon picker, confetti,
                           sync (status indicator + connect/manage panel)
  screens/                 One module per screen (home, journal, habit-detail, habit-form, habit-stats,
                           score, settings, categories, archive, achievements, ultimate, wrapped,
                           share, widgets, manage, lock)
```

Each screen exports `{ render(ctx) → html, mount?(root), actions: { [data-act]: handler }, inputs?: {...} }`. Clicks are delegated: any element with `data-act="name"` calls the screen's (or a global) action.

## Adding another backend (e.g. AWS)

The UI never touches storage directly. All reads and writes go through `store.actions`, which update state optimistically and then call the async functions in `js/api/api.js`. Each of those turns the change into a write operation from `js/api/ops.js` and hands it to the active backend:

```js
{ op: 'put',          coll, item }                   // create or replace by id
{ op: 'patch',        coll, id, patch }
{ op: 'patchMany',    coll, patches: [{ id, ... }] }
{ op: 'remove',       coll, ids }                    // habits also drop their logs, ticks and notes
{ op: 'log',          habitId, date, value }         // 0 removes the log
{ op: 'check',        habitId, date, items }
{ op: 'settings',     patch }
{ op: 'achievements', map }
```

A backend module exports `loadAll()`, `write(op)`, `snapshot()` and `replaceAll(data)` (see `local-backend.js` and `sheets-backend.js`). A server backend can accept a batch of these operations at one endpoint (like `Code.gs` does), or map them to REST endpoints. The functions in `api.js` are annotated with suggested REST routes:

| Function | Suggested endpoint |
|---|---|
| `fetchAll()` | `GET /me/bootstrap` |
| `createHabit(h)` / `updateHabit(id, patch)` / `deleteHabit(id)` | `POST /habits` · `PATCH /habits/:id` · `DELETE /habits/:id` |
| `reorderHabits(ids)` | `PUT /habits/order` |
| `setLog(habitId, date, value)` | `PUT /habits/:id/logs/:date` |
| `setChecklist(habitId, date, itemIds)` | `PUT /habits/:id/checklist/:date` |
| `createEntry` / `updateEntry` / `deleteEntry` | `POST /journal` · `PATCH /journal/:id` · `DELETE /journal/:id` |
| `saveCategory` / `deleteCategory` | `PUT /categories/:id` · `DELETE /categories/:id` |
| `updateSettings(patch)` | `PATCH /me/settings` |
| `unlockAchievements(map)` | `POST /me/achievements` |
| `purchase(planId)` / `restorePurchases()` | `POST /purchases` · `POST /purchases/restore` |
| `exportData` / `importData` / `resetData` | `GET /me/export` · `POST /me/import` · `DELETE /me/data` |

### Data model

```js
Habit {
  id, name, description, icon,            // icon = Material Symbols name
  color,                                    // hex
  type: 'yesno' | 'count' | 'measure' | 'quit',
  target, unit,                             // count / measure goal
  frequency: { kind: 'daily' } | { kind: 'weekdays', days: [0..6] }
           | { kind: 'perWeek', times } | { kind: 'interval', every },
  startDate: 'YYYY-MM-DD', reminders: ['HH:MM'], categoryId,
  checklist: [{ id, text }], archived, order, createdAt
}
logs[habitId][date]   = number   // yes/no 1, count/measure amount, quit 1 = slipped
checks[habitId][date] = [checklistItemId]
JournalEntry { id, habitId, date, title, text, createdAt }   // + photos, audio when FEATURES.media is on
Category { id, name, color }
```

Dates are local calendar days as `YYYY-MM-DD` strings. The streak, efficiency and score math in `js/core/stats.js` is pure, so it can be ported to the server as-is if you want the backend to compute stats.

### What is mocked today

- Purchases and feedback simulate success after a short delay (a connected Google Sheet unlocks every feature anyway).
- Reminders fire only while the page is open (in-app toast + browser notification if allowed). Real push needs a server.
- The language picker stores the choice; strings are English only.
- The app-lock PIN is hashed with a simple non-cryptographic hash and kept per device; use secure storage in production.

## Design notes

Colors, layout and type were matched against the Android app's store screenshots: black background, `#0E0E0F` cards, accent `#FFDB0D`, habit colors such as `#FA4D56` and `#00A878`, Fira Sans, and filled Material icons. Screens that aren't shown publicly (add/edit habit, settings, statistics, achievements, paywall, Wrapped, share, widgets) are designed in the same visual language.

The app name, tagline and plan prices live in `js/config.js`. TickOff is an existing product by vinztech.app, so swap in your own name and logo before releasing this publicly.

## Credits

Fira Sans (SIL Open Font License) and Material Symbols (Apache 2.0), both bundled in `assets/fonts` with their licenses.
