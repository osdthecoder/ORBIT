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
