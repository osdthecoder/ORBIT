# OBSYRA ORBIT: Your Life. In Order.

Android productivity app (Capacitor + vanilla JS + Supabase). This is **Stage 3C** (includes everything from Stages 1, 2, 3A and 3B): project architecture, design system (official navy/slate/steel/sage/sand/ivory palette, see `docs/DESIGN.md`), navigation shell, splash, onboarding, sign in/register/password reset, offline-first data layer with sync, Notes, Tasks, Planner, Goals, a 21-day Habit tracker with Atomic Habits ideas, the Living Orbital System animation, icons and smoother animations, and the APK build workflow. No ads and no AI features in Version 1.

## Android-only setup (no PC needed)

GitHub's website cannot upload folders from a phone, so this project is delivered as a ZIP that GitHub unpacks for you. You do not need to extract anything.

1. In Chrome, open github.com, sign in, tap the menu and turn on **Desktop site**.
2. Create a repository: **+ > New repository**, name it `orbit`, tap **Create repository**.
3. Upload the ZIP: **Add file > Upload files**, choose `orbit-stage1.zip` (leave it zipped), tap **Commit changes**.
4. Create the workflow file by hand (only this one file): **Add file > Create new file**. In the name box type `.github/workflows/build-apk.yml` (typing each `/` makes a folder). Paste the full contents of the separate `build-apk.yml` file I provided, then **Commit changes**.
   GitHub does not allow automated unpacking to create workflow files, which is why this one step is manual.
5. Open the **Actions** tab. If asked, tap to enable workflows. Pick **Build APK**, then **Run workflow**, then the green **Run workflow** button.
6. The first run unpacks the ZIP into your repo (commit "Unpack project ZIP"), removes the ZIP, and builds. Expect about 5 to 10 minutes.
7. When the run has a green tick, open it, scroll to **Artifacts**, and download `orbit-debug-apk`.
8. Unzip the download (Files app), open `app-debug.apk`, allow "install from this source" if asked, and install.

**If the unpack step fails with a permission error:** repo **Settings > Actions > General > Workflow permissions**, choose **Read and write permissions**, Save, then run again.

**If the build fails:** open the failed run, tap the step with the red cross, copy the last 30 or so lines and send them to me.

## Updating an existing repo with a newer ZIP
1. **Replace the workflow file once.** In your repo open `.github/workflows/build-apk.yml`, tap the pencil, select everything, paste the contents of the separate `build-apk.yml` file, and commit. (Automated unpacking cannot touch workflow files.)
2. **Add file > Upload files**, choose the new ZIP (name must start with `orbit-`), leave it zipped, **Commit changes**.
3. **Actions > Build APK > Run workflow.** It overwrites matching files, deletes the ZIP, commits, and builds.
4. In the finished run, open the **Show theme tokens** step: the first lines should list `--navy: #0D1B2A`. If they do not, the ZIP was not unpacked. Check that the ZIP is gone from your repo root.
5. Download `orbit-debug-apk`, **delete any older app-debug.apk files from Downloads**, and **uninstall the old ORBIT app once** (this build uses a fixed debug key, so later builds install over each other). Then install.
6. Open the app, then Profile. The About card shows `Build <id>`. The splash shows the same id. A new id after each build proves you are running the new APK.

## Before testing Stage 3C (one-time Supabase step, required)
Open Supabase > SQL Editor > New query, paste the whole of `supabase/schema.sql`, tap Run. It is safe to run again, and one run covers everything (notes, tasks, events, goals, milestones, habits and habit logs). If you already ran an older version, run this one too: it adds the new `habits` and `habit_logs` tables. Until you do, habits work on your phone but sync shows Failed (nothing is lost; it retries and succeeds after the SQL has run).

## Testing Stage 3C on your phone
**Habits** (bottom tab: Track)
1. Tap + and fill in the guided form: habit, who you are becoming, the cue ("After I..."), where and when, a 2-minute tiny version, a reward, days, and 21 or 66 days.
2. Tap Start my challenge. Your habit card shows a streak, best streak, "Day 1 / 21" and 21 progress dots.
3. Tap the big circle to mark today done (it pops). Tap again to undo. Tap one of the 7 small day buttons to fill in a past day.
4. Tap "I only did the tiny version" for a bad day: it still counts.
5. Skip a day, then open the app the next day: you should see a "Never miss twice" nudge.
6. At the top: a ring showing habits done today and an "Idea of the day" from Atomic Habits.
7. Open a habit to edit, archive or delete it (confirmations appear).

**Home** now has a Today card (habits done, tasks due, events). Bottom tabs have icons. Check animations feel smooth and nothing lags.

**Look and feel**
- Splash: a steady centre emblem with three orbits and small nodes moving at different speeds and directions, light trails, a slow glow. Home shows a small version beside the title.
- Every screen uses navy, slate, steel, sage, sand and ivory. There should be no magenta anywhere. Check Home, Tasks, Planner, Goals, Notes, Profile, sign-in and onboarding.
- Settings > Accessibility > Remove animations (turn on): the orbit should stop and stay as a still picture.

**Planner** (bottom tab)
1. Switch Day, Week, Month. Use the arrows and tap the date label to jump to today. Today has a sand outline.
2. Tap + to add an event: title, description, category, start/end date and time. Try an end before the start (you should get a message).
3. Link the event to a task. Try adding a second event for the same task or the same title and time (blocked as a duplicate).
4. Tap an event to edit it. Delete it (confirmation appears). Tick a task due that day: it should also show done in Tasks.

**Goals** (Home > Goals)
1. Create a goal with a target date. Add milestones and tick them: the progress bar moves.
2. In Tasks, edit a task and choose the goal. Back in Goals the task appears under Linked tasks. Ticking it moves progress.
3. Switch "Progress is based on" to "A number I set" and move the slider.
4. Mark a goal complete, archive another (confirmation), then open the Archived tab and restore it. Archived and completed goals keep the progress they had.
5. A goal whose target date has passed shows Overdue; one far behind its schedule shows Behind schedule.

**Offline and sync**
1. Airplane mode on. Add an event, a goal, a milestone. The badge shows Pending.
2. Airplane mode off. Within about a minute it shows Synced. Check Supabase > Table Editor: one row per item, no duplicates.
3. Sign out and back in: everything returns.

## What you should see
A Deep Navy app with "Your Life. In Order." on Home, a small orbital emblem beside it, a Dark Slate quick-access card (Notes, Tasks, Planner, Goals), a preview card with a Steel Blue primary button, input, sage progress bar and sync badges, and five bottom tabs (Home, Tasks, Planner, Track, Profile). The active tab has a sand bar on top and an ivory label. The Track tab now holds your habits.

## Notes
- The ZIP is only needed once. Later stages are delivered the same way and unpacked by the same workflow.
- `android/` is generated by CI each build until Stage 5C.
- Do not put a Supabase service-role key anywhere in this repository.

See `docs/ARCHITECTURE.md` for the design.
