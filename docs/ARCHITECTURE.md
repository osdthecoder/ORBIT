# OBSYRA ORBIT: Architecture

- UI: vanilla HTML/CSS/JS modules in `src/`. No framework, no bundler.
- Design tokens: `src/css/tokens.css` is the single source of style; palette and rules are in `docs/DESIGN.md`.
- Features: one folder per feature in `src/js/features/`, added per stage.
- Data: local cache (IndexedDB) is what the UI reads; changes go into an outbox queue and sync to Supabase. Records get client-side UUIDs so retries cannot create duplicates. Sync states: Synced, Pending, Failed, with automatic retry.
- Backend: Supabase Auth, Postgres with Row Level Security on every table, private Storage for audio.
- Export and backup: JSON export and restore (Stage 9).
- Android: Capacitor. `android/` is generated in CI until Stage 5C, when it is committed for the custom voice-playback plugin.
- Reminders: standard notifications first (Stage 5A), recording and upload (5B), custom native voice playback last (5C).
- Rules: no ads and no AI features in Version 1. No service-role key in the app or repo. Only the public Supabase URL and anon key ship in the app.

## Stages
1 Architecture and design system (this) | 2 Splash, onboarding, auth | 3 Dashboard and navigation | 4 Notes, tasks | 5 Reminders and voice | 6 Habits, goals, planner | 7 Tracking, analytics | 8 Motivation and character | 9 Settings, sync, export/backup | 10 Android integration, release AAB | 11 Testing

## Stage 2 (auth)
- Boot order: splash, restore session, onboarding (first run only), sign in/register, app shell.
- Auth talks to Supabase Auth over plain `fetch` (`features/auth/api.js`). No SDK dependency.
- Session: stored in the WebView's private localStorage (`session.js`). If refresh fails only because the phone is offline, the stored session is kept and the app opens in offline mode.
- Email confirmation and password reset use one-time codes typed into the app (edit the email templates, see `supabase/SETUP.md`). In-app deep links come in Stage 10.
- Until `config.js` is filled in, auth screens show a notice and a "Preview app without account" button (preview mode, nothing stored).
- Planned hardening: Content Security Policy and release signing in Stage 10.

## Stage 3A (data layer, notes, tasks)
- `core/idb.js` IndexedDB (stores: notes, tasks, outbox). `core/repo.js` generic repository: UUID ids, soft delete (`deleted_at`), every write also queues one outbox entry per record, so repeated offline edits collapse.
- `core/sync.js` pushes the outbox with an upsert on `id` (retries cannot duplicate), then pulls changes newer than the last pull. Pending local edits are never overwritten by a pull. Status: Synced, Pending, Failed (or Local only without an account). Retries use backoff, plus on reconnect and every 60 seconds.
- Conflicts: last write wins by `updated_at`.
- `supabase/schema.sql` defines tables with owner-only RLS. Features: `features/notes`, `features/tasks`.
- Sign out clears local data after warning about unsynced changes.
- Still to come: planner, goals, habits, trackers (Stage 3B/3C).

## Stage 3B (planner, goals, palette, orbital animation)
- Same data layer: `events`, `goals`, `milestones` are new tables in `core/idb.js` (IndexedDB version 2 adds stores and keeps existing data) and `core/sync.js` (`TABLES`). Writes dispatch an `orbit:data` event so Tasks, Planner and Goals update each other immediately.
- Tasks gain `goal_id`; events gain `task_id`; milestones carry `goal_id`. No database foreign keys (offline changes arrive in any order); the app treats a missing parent as unlinked.
- `core/dates.js` (calendar-date helpers), `features/planner/logic.js` and `features/goals/logic.js` are pure functions with no DOM, so they are unit-tested.
- Goal progress = milestones and linked tasks done / total, or a manual percent. Completed and archived goals store `progress_snapshot` so history is kept.
- `ui/orbital.js` + `css/orbit.css`: Living Orbital System (see `docs/DESIGN.md`).

## Stage 3C (habits, polish)
- New tables `habits` and `habit_logs` (IndexedDB version 3, `TABLES` in `core/sync.js`). One log per habit per day: its id is derived from habit id + date (`features/habits/ids.js`), so the same day can never be saved twice, even from two phones.
- `features/habits/logic.js`: pure streak, completion, "never miss twice" and week-strip rules. A missed day never resets total progress. Rest days are skipped in streaks.
- 21 days is the first milestone; 66 days is offered as the "automatic" goal, based on a 2009 study (average 66 days, range 18 to 254).
- `features/habits/tips.js`: short ideas inspired by Atomic Habits (own wording). `features/home/today.js`: Home summary card.
- Polish: nav icons, touch feedback, staggered entrance on Home and Profile, completion pop. Only transform and opacity animate (plus one small progress ring).

## Stage 3D (motivation, Home redesign)
- New table `motivations` (IndexedDB version 4). The photo is chosen on the phone, shrunk to a small JPEG (about 720 px, at most about 220 KB) and stored as text in the row, so it syncs through the same outbox, is protected by the same Row Level Security, and works offline. Only data URLs of our own JPEGs are ever put in an image tag (`features/motivation/logic.js`). Trade-off: photos live in the database, not in file storage, so keep to a few pictures on the free tier.
- Home is built from `features/motivation/hero.js` (photo and words), `features/home/today.js` (tappable summary) and an icon grid. Goals show a linked motivation as "Your why".
- The orbit animation files (`ui/orbital.js`, `css/orbit.css`) were not changed.

## Stage 3E (trackers, Home customization)
- New tables `trackers` and `tracker_entries` (IndexedDB version 5). Like habit logs, one entry per tracker per day: the id comes from `core/ids.js` (`dayId`, shared with habits), so a day is never stored twice. Adding to a day updates that day's total. If two phones add to the same day while offline, the later save wins that day's total (last write wins).
- `features/trackers/logic.js` (pure): cleaning typed numbers, 7-day series, week / month totals, average, best day, streak, target percentage. Charts are plain CSS bars, no chart library.
- Track tab now has two panes: Habits and Trackers.
- `features/home/layout.js` (pure) and `customize.js`: Home section order and visibility, saved on the device (not synced between phones).
- The orbit animation files were not changed.

## Roadmap
Done: Stages 1 to 3E (design system, sign-in, notes, tasks, planner, goals, habits, motivation, trackers, customizable Home).
Next: reminders and notifications (standard first, then voice recordings, then scheduled voice playback), settings with data export and backup/restore, reports, release build, full testing.

## Stage 4A (Royal Charcoal glass redesign)
- Palette: the four greys live in `tokens.css` with a pale neutral for text. Feature CSS uses role tokens (`--surface`, `--selected`, `--primary`, `--positive`, `--edge`). Blur is limited to the floating nav, the quick menu, dialogs and the motivation card (`--blur`). The orbit animation keeps its motion; only colour token names changed (`--orbit-*-rgb`).
- Navigation: Home, Notes, Tasks, Planner, Insights. Quick-add menu in `ui/quick.js` dispatches `orbit:quick`; each feature listens and opens its own "new" form. Back button in `ui/back.js`.
- Home widgets: `home/layout.js` (order, hidden, sizes), `home/customize.js`, `home/widgets.js`. Insights: `features/insights`.
- Database: one new column, `tasks.completed_at` (`supabase/migration-4a.sql`). No new tables, no second data layer.
- Known limits: back button and the new `@capacitor/app` plugin are untested on a device; the in-app Reminders and Voice entries come with those stages.

## Stage 4B
Visual refresh only (CSS in `base.css`, small markup changes in `customize.js`, `tasks.js`, `habits.js`, `hero.js`). No database or data-layer changes.

## Stage 4C
- `features/appearance`: preferences (darkness, glass, background), pure rules in `logic.js`, applying to the page in `apply.js`, picture shrinking and one-time softening in `image.js`. Stored on the device only (not synced). The background is a fixed layer behind the app with a dim layer on top; softening is baked into the picture when chosen, so there is no live blur cost.
- Darkness levels are token overrides in `tokens.css` (`html[data-dark]`); glass blur strength is `--glass-blur`.
- Motivation: added `orbit:quick` action `motivation`, a visible Add button, and Home card opens the form directly.

## Stage 4D (private vault)
- `features/vault/crypto.js`: PBKDF2-SHA256 (210,000 iterations) derives an AES-256-GCM key from the password; each value gets a random IV; a verifier string proves the password. `logic.js`: password rules and wrong-guess delays. `vault.js`: UI. The key lives in memory only and is dropped on lock, on leaving the app, and after 2 minutes idle.
- Tables `vault_meta` (salt, verifier, iterations) and `vault_items` (kind, encrypted title and body) sync through the normal outbox with owner-only Row Level Security. The server never sees plaintext or the password. IndexedDB also holds only encrypted values.
- Risks and limits: a forgotten password is unrecoverable by design; creating a vault on two phones before either has synced could produce two different vaults (the screen syncs first and reuses an existing one); changing the password is not built yet.

## Stage 5A (reminders)
- Table `reminders` (IndexedDB version 7) holds title, note, due time, repeat (none, daily, weekly, monthly), snooze, done and history. The phone schedules the real notifications: `features/reminders/native.js` talks to Capacitor Local Notifications (`window.Capacitor.Plugins.LocalNotifications`, no bundler), and `logic.js` (pure) decides what to schedule. `reconcile()` rebuilds the phone's schedule whenever reminders change, after sync, and when the app returns to the foreground. Notification ids come from a stable hash of the reminder id, so rescheduling replaces rather than duplicates.
- Android: `tools/patch-android.mjs` adds POST_NOTIFICATIONS, SCHEDULE_EXACT_ALARM, RECEIVE_BOOT_COMPLETED and VIBRATE to the generated manifest. It runs from an npm hook (`capacitor:sync:after`) and as an explicit workflow step. The plugin's own boot receiver restores reminders after a restart.
- Notification buttons (Snooze 10 min, Done) and notification taps are handled when the app receives the event; behaviour when the app was fully closed is best-effort and needs a real-device check.
- Browser use: reminders are saved and listed, but nothing rings.

## Stage 5B (voice notes)
- `features/voice`: `audio.js` (pure: size limits, safe audio data URLs, recorder state machine, upload checks), `recorder.js` (MediaRecorder panel: record, pause, resume, stop, preview, 60 s limit, microphone released afterwards), `voice.js` (library screen: record, upload, rename, replace, delete). Table `voice_notes` (IndexedDB version 8); audio stored as base64 text so it syncs through the same outbox with Row Level Security.
- Reminders gain `voice_id`; the reminder screen plays the attached note. The vault gains kind `voice` (audio is encrypted before it is stored).
- The Android manifest patch now also adds RECORD_AUDIO and MODIFY_AUDIO_SETTINGS. Recording only starts from a tap on Record.
- Next (5C): play the voice from the scheduled notification when the app is closed (custom native component).

## Stage 5C (voice playback when closed, audio fix)
- `ui/audio-guard.js`: pauses all `<audio>` on every screen change, when the app is hidden and when the vault locks; starting one player pauses the rest; the reminder player listens for the same events.
- Native: `tools/android/*.java.txt` (VoiceAlarmPlugin, VoiceAlarmReceiver, VoiceBootReceiver, VoicePlayService, MainActivity) are copied into the generated Android project by `tools/patch-android.mjs`, which also adds the manifest components and permissions. Switch: `tools/native-voice.on` (delete the file to turn the component off).
- Flow: reminders -> `planVoiceAlarms` (pure) -> `voice-native.js` writes each audio file into the app's private folder once, then `schedule` replaces all alarms (AlarmManager exact alarms; falls back to inexact if exact timing is not allowed). When an alarm fires the receiver starts a media-playback foreground service that plays the file and stops itself; repeating alarms schedule their own next time and a boot receiver restores alarms after a restart. The app also reschedules everything whenever reminders change or it returns to the foreground.
- The Java was compiled against stand-ins for the Android classes to catch mistakes; real Android API behaviour must be confirmed on a device.

## Stage 6A (backup, restore, sync panel)
- `features/backup/logic.js` (pure): `buildBackup` (all 14 synced tables, deleted rows left out), `parseBackup` (rejects anything that is not a version-1 ORBIT backup: wrong app or version, unknown sections, damaged rows, too many rows, oversized text), `mergePlan` (add missing, update older, keep newer local edits). `files.js`: Android share sheet via Capacitor Filesystem and Share (temporary file in the cache, no storage permission needed), with a browser download fallback. `backup.js`: the Profile panel.
- Restore writes rows exactly as stored (same ids and times) through `putRaw` in `core/repo.js`, so they go through the normal outbox and sync, and can never duplicate. The vault stays encrypted inside the file.

## Stage 7A (optional sign-in, glass, motion)
- Startup: splash, first-run onboarding, then straight into the app. `features/auth/mode.js` (pure) decides how the account is shown (an account, or "This phone"). `openSignIn()` in `main.js` opens the existing sign-in screens on top of the app with `runAuth(root, { cancellable: true })`; "Not now" resolves null. After signing in the normal sync pushes the local data. Signing out clears local data (so another account can never receive it) and returns to local mode.
- `css/polish.css` holds the glass layer and motion. `router.js` sets `--nav-i` on the bottom bar so one pill glides between tabs, and adds an `entering` class to the screen being shown for one second (so entrance animations never replay on re-render). `ui/quick.js` fans out the quick-add choices and supports swipe-down to close; `ui/back.js` closes the sign-in sheet first.

## Stage 7B (notes upgrade)
- `features/notes/logic.js` (pure): `normalize` gives older notes safe defaults and drops bad data (only safe JPEG data URLs, at most 4 pictures, 100 checklist items of 200 characters); checklist helpers; `filterNotes` for the views All / Favourites / category / Archived plus search that includes checklist text; `snippet` for list and Home widget.
- `features/notes/notes.js`: list with filter chips, and an editor with checklist and picture cards (autosave 600 ms after any change). Archive shows an Undo toast.
- Database: `notes` gains `favorite`, `archived`, `checklist` (jsonb) and `images` (jsonb); see `supabase/migration-7b.sql`. Backup, restore and sync need no change because rows are saved whole.

## Stage 7C (tasks upgrade)
- `features/tasks/recurrence.js` (pure): next due date for daily, weekdays, weekly, monthly. `logic.js` (pure): sort by due date or by position, new-task-on-top, reorder of a filtered list without disturbing hidden tasks, history grouping and counts. `actions.js`: `completeTask` returns `{ recurring, undo }`; finishing a repeating task saves a done copy (`source_id` points at the original, `repeat` is `none`) and moves the original to its next date, so history reuses the `tasks` table, sync and backup. `ui/dragsort.js`: pointer-based drag handle with a pure landing-spot calculation.
- Database: `tasks` gains `repeat`, `position`, `source_id` (`supabase/migration-7c.sql`).
- Goals ignore repeating tasks and their copies when working out progress.
