# RupeeFlow — Personal Finance & Cashflow Dashboard

Plain **HTML + CSS + Bootstrap 5 + jQuery** app. No Node, no build step, no bundler.

## Login
The app asks for a password every time it is opened (blurred modal). The username is fixed: `Aravinthan S`.
The password is checked by your Google Apps Script against the **Credentials** sheet of the linked spreadsheet
(created automatically; edit that cell to change the password). Paste your Apps Script Web App URL into `js/config.js` (`RUPEEFLOW_SCRIPT_URL`) before deploying; the login page does not ask for it.
After updating Code.gs: Deploy -> Manage deployments -> Edit -> New version -> Deploy.

## Multi-device sync (APK + browser) and timestamps
- The Google Sheet is the source of truth. The header has a Reload button (circular arrow) to pull the latest immediately.
- Every device pulls from the sheet when opened, resumed, back online, and every 25 s; edits are pushed ~1 s after you make them.
- The sheet keeps a `revision` (Meta tab). A device that is behind pulls and merges per record instead of overwriting.
- Each sheet row has `updatedAt` (date + time, India time); Transactions also have `createdAt`; Meta has `lastSyncedAt` / `lastSyncedBy`; the `SyncLog` tab lists every sync with time and device.
- After updating files: re-paste `google-apps-script/Code.gs` and Deploy -> Manage deployments -> Edit -> New version -> Deploy.

## Responsive behaviour
Fully responsive from 320px phones to wide desktops (no horizontal page scroll at any width):
- **< 992px**: sidebar becomes an off-canvas menu (hamburger); header actions collapse (icon-only *Add Expense* on phones).
- **< 1200px**: transaction tables turn into stacked cards; **< 768px**: all data tables stack.
- Form grids, cards, modals and dropdowns reflow and stay inside the viewport.
- **>= 1200px**: original desktop design, unchanged.

## Run
Serve the folder with any static server (service worker / PWA need http, not file://):

    python3 -m http.server 8000      # then open http://localhost:8000

(Opening `index.html` directly also works; only offline/PWA install is disabled.)

## Structure
    index.html                 page markup (modals, header, containers)
    css/styles.css             app theme (light/dark) and components
    js/apps-script-code.js     Google Apps Script source shown in the Sheets modal
    js/data.js                 constants + helpers (INR format, dates, CSV export)
    js/sheets-notifications.js Google Sheets sync + browser notifications
    js/views.js                HTML renderers for each screen
    js/app.js                  state, events (jQuery), modals, init
    vendor/                    Bootstrap 5.3.9, Bootstrap Icons 1.13.2, jQuery 4.1.0 (local)
    assets/icons/              favicon + PWA icons
    manifest.webmanifest, sw.js  PWA manifest + offline service worker
    google-apps-script/Code.gs backend script to paste into Google Apps Script
    design/                    original design reference
