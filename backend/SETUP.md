# Google Sheets backend: setup guide

TickOff can keep all its data in a Google Sheet you own. A small Apps Script web app (`backend/Code.gs`) sits inside that sheet and answers the app. It is free, needs no server, and lets your laptop and phone share the same habits.

Time needed: about 5 minutes.

## 1. Create the sheet

1. Go to [sheets.new](https://sheets.new) (signed in to your Google account).
2. Rename the spreadsheet, for example **TickOff data**.

## 2. Add the script

1. In the sheet: **Extensions › Apps Script**. A new tab opens with a file called `Code.gs`.
2. Delete everything in that file, then paste the full contents of `backend/Code.gs` from this project.
3. Click **Save** (the disk icon). Name the project, for example **TickOff backend**.

## 3. Run setup once

1. In the toolbar, pick **setup** in the function dropdown and click **Run**.
2. Google asks you to authorize the script. This is your own script, so Google shows a warning:
   **Review permissions** › pick your account › **Advanced** › **Go to TickOff backend (unsafe)** › **Allow**.
   The script can only touch this one spreadsheet (`@OnlyCurrentDoc`).
3. Setup creates the tabs (`habits`, `logs`, `checks`, `journal`, `categories`, `achievements`, `settings`) and a secret key. The key is also printed in the execution log.

## 4. Deploy it as a web app

1. **Deploy › New deployment**.
2. Click the gear next to "Select type" › **Web app**.
3. Set:
   - Description: `TickOff`
   - Execute as: **Me**
   - Who has access: **Anyone**
4. **Deploy**, then copy the **Web app URL**. It ends in `/exec`.

"Anyone" lets the app reach the script without a Google sign-in. Nobody can read or change your data without the secret key, and the sheet itself stays private in your Drive.

## 5. Connect TickOff

1. Go back to the sheet tab and reload it. A **TickOff** menu appears.
2. **TickOff › Connection details** shows a **connection code** (URL and key in one), plus the URL and key on their own.
3. In TickOff: **Settings › Google Sheet sync** (or the sync box at the bottom of the desktop sidebar). Paste the connection code and click **Check connection**.
4. For the first device, choose **Upload this browser's data** (keep what you have) or **Start empty**.

## 6. Add your phone (or another browser)

1. On the connected device: **Settings › Google Sheet sync › Connect another device › Copy code**.
2. On the phone, open the app (for example your GitHub Pages URL), go to **Settings › Google Sheet sync**, paste the code, and choose **Use the sheet's data**.

Tip: on Android, Chrome's **⋮ › Add to Home screen** gives TickOff its own icon.

## How syncing works

- Each device keeps a full copy of your data, so the app opens instantly and works offline.
- Changes are saved on the device at once and sent to the sheet a moment later, in batches. If you are offline they wait in a queue and go out when the connection returns.
- The app pulls the latest data when it starts, when you come back to the tab, every 5 minutes while it is open, and when you tap **Sync now**.
- The status shows in the sidebar (and as a cloud icon on the phone): *Synced*, *Syncing…*, *N changes waiting*, *Offline* or *Sync problem*.
- If two devices change the same thing, the change that reaches the sheet last wins.
- While a sheet is connected, every Ultimate feature is unlocked.

## What's in the sheet

| Tab | One row per | Columns |
|---|---|---|
| `habits` | habit | id, name, description, icon, color, type, target, unit, frequency, startDate, reminders, categoryId, checklist, archived, order, createdAt, extra |
| `logs` | habit per day with a value | habitId, date, value |
| `checks` | habit per day with ticked checklist steps | habitId, date, items |
| `journal` | journal note | id, habitId, date, title, text, createdAt, extra |
| `categories` | category | id, name, color, extra |
| `achievements` | unlocked achievement | id, unlockedOn |
| `settings` | setting | key, value |

- Dates are plain text `YYYY-MM-DD`. Lists and objects (frequency, reminders, checklist) are JSON text.
- You can sort, filter, chart or pivot the data freely, and add your own columns to the right of a tab: the script keeps them.
- You can fix a value by hand. Don't rename the header row, and keep dates as `YYYY-MM-DD` text.
- The app-lock PIN is never stored in the sheet; it stays on each device.
- Journal photos and voice notes are not supported with this backend (they are turned off in `js/config.js`, `FEATURES.media`).

## Updating the script later

After pasting a new version of `Code.gs`: **Deploy › Manage deployments** › pencil icon › Version: **New version** › **Deploy**. The URL stays the same, so devices stay connected. (A *new deployment* would create a new URL.)

## Security

- The secret key is stored in the script's Script Properties, never in the app's code, so the app can be hosted publicly.
- In each browser the URL and key are saved in local storage. Only paste the connection code on your own devices.
- Lost a device or shared the code by mistake? **TickOff › Create a new secret key**, then connect your devices again.
- Disconnecting a device (Settings › Google Sheet sync › Disconnect) keeps the sheet as it is.

## Limits

- Apps Script runs each request in a few hundred milliseconds to a couple of seconds. A free Google account allows 6 minutes per execution and 30 simultaneous executions, far more than one person or family needs.
- A cell holds at most 50,000 characters, so very long notes are shortened.
- A spreadsheet holds up to 10 million cells. Ten years of daily logs for 20 habits is about 220,000 cells.

## Troubleshooting

| Message | Fix |
|---|---|
| Couldn't reach your Google Sheet | Use the URL ending in `/exec`, check **Who has access: Anyone** (not "Anyone with a Google account"), and check your internet connection. |
| That URL didn't answer like the TickOff backend | You pasted the sheet's URL or a `/dev` URL. Use the web app URL from **Deploy › Manage deployments**. |
| Wrong secret key | Copy it again from **TickOff › Connection details**. If a new key was created, reconnect every device. |
| The sheet is not set up yet | Run **setup** once in the Apps Script editor. |
| The sheet is busy | Another device was writing at the same moment. The app retries on its own. |
| My edits to `Code.gs` don't work | Publish a **New version** of the existing deployment (see above). |

## Trying it without Google

`npm run dev` (or `node backend/dev/server.js`) runs `Code.gs` on your computer against an in-memory fake spreadsheet and serves the app at http://localhost:8787. It prints a connection code you can paste in Settings. Data is kept in `backend/dev/.dev-sheet.json` (start over with `--fresh`). The fake behaves like Apps Script: a redirect to the answer, any origin allowed, and no preflight support.
