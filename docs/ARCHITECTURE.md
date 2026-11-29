# OBSYRA ORBIT: Architecture

- UI: vanilla HTML/CSS/JS modules in `src/`. No framework, no bundler.
- Design tokens: `src/css/tokens.css` is the single source of style.
- Features: one folder per feature in `src/js/features/`, added per stage.
- Data: local cache (IndexedDB) is what the UI reads; changes go into an outbox queue and sync to Supabase. Records get client-side UUIDs so retries cannot create duplicates. Sync states: Synced, Pending, Failed, with automatic retry.
- Backend: Supabase Auth, Postgres with Row Level Security on every table, private Storage for audio.
- Export and backup: JSON export and restore (Stage 9).
- Android: Capacitor. `android/` is generated in CI until Stage 5C, when it is committed for the custom voice-playback plugin.
- Reminders: standard notifications first (Stage 5A), recording and upload (5B), custom native voice playback last (5C).
- Rules: no ads and no AI features in Version 1. No service-role key in the app or repo. Only the public Supabase URL and anon key ship in the app.

## Stages
1 Architecture and design system (this) | 2 Splash, onboarding, auth | 3 Dashboard and navigation | 4 Notes, tasks | 5 Reminders and voice | 6 Habits, goals, planner | 7 Tracking, analytics | 8 Motivation and character | 9 Settings, sync, export/backup | 10 Android integration, release AAB | 11 Testing
