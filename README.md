# Habit Tracker (Firebase)
Installable offline PWA built from Habit_Tracker.xlsx. Plain HTML/JavaScript, no build step.

## 1. Set up Firebase (free Spark plan)
1. Go to console.firebase.google.com > Create a project. Analytics is not needed.
2. Build > Authentication > Get started > Sign-in method > Email/Password > Enable.
3. Build > Firestore Database > Create database > Production mode, pick a nearby region (it cannot be changed later).
4. Firestore > Rules: replace everything with the contents of `firestore.rules`, then Publish.
5. Project settings (gear) > Your apps > Web (</>) > Register app. Copy apiKey, authDomain, projectId and appId into `config.js` between the quotes.
The web API key is public by design; the rules protect your data. Never add a service account key.

## 2. Publish on GitHub Pages
1. On github.com create a new public repository.
2. Add file > Upload files: drag the contents of this folder (including `vendor`), then Commit.
3. Settings > Pages > Deploy from a branch > main, / (root) > Save. Wait for the address.
4. In Firebase: Authentication > Settings > Authorized domains > Add `YOURNAME.github.io` (also add `localhost` for local use).

## 3. Install
- iPhone: Safari > Share > Add to Home Screen.
- Android: Chrome menu > Install app.
- Windows/macOS: install icon in Chrome or Edge; Safari: File > Add to Dock.
Open online and reload once before relying on offline use. Excel import needs internet the first time.

## Sync and conflicts
Habits, ticks, mood, sleep, notes, archive history, time zone and date format are stored under your account. Language, theme and notification permission stay per device.
Changes are queued on the device and sent when the app is open and online. Merging is per field (one cell, or one detail of one habit): the last write to reach Firestore wins, even if it was edited earlier offline. Settings shows pending changes and can download them as a backup.

## Moving from the Supabase version
Download a JSON backup in the old app, then restore it here after signing in. Create a new account: Supabase accounts do not transfer.

## Goals, archive and delete
Goal = days the habit is due (from its start date, outside archived periods), plus any other ticked day. Delete hides the habit but keeps its history.

## Reminders
In-app notifications need the app open. The .ics export adds daily calendar alarms; import it again after changing times and remove old events yourself.

## Windows setup
1. Install Node.js LTS (nodejs.org) and Python (python.org; tick "Add python.exe to PATH").
2. Right-click the ZIP > Extract All, then open the `habit-tracker` folder that contains index.html.
3. Click the address bar, type `cmd`, press Enter.
4. Run `npm test` (no install step needed).
5. Run `npm start`, open http://localhost:8080, and keep the window open. Ctrl+C stops it.
Do not open index.html by double-clicking: offline support needs a server.

## Time zone and date format
Set in Settings and synced with your account; default is the device zone and DD/MM/YYYY. Stored dates are always YYYY-MM-DD, including CSV. Changing zone never moves saved ticks. Native date pickers follow the device format.
Calendar exports use the chosen zone name (TZID, without a VTIMEZONE block, so check the times in your calendar app, especially Outlook). They start no earlier than the habit start date.

## History
Renaming, archiving and deleting keep ticks. Moving a start date later removes unticked earlier days from goals.

## Updating
Replace all files but keep your config.js. Open the app online and reload twice.
