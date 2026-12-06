# OBSYRA ORBIT: Your Life. In Order.

Android productivity app (Capacitor + vanilla JS + Supabase). This is **Stage 3E** (includes everything from Stages 1, 2, 3A, 3B, 3C and 3D): project architecture, design system (official navy/slate/steel/sage/sand/ivory palette, see `docs/DESIGN.md`), navigation shell, splash, onboarding, sign in/register/password reset, offline-first data layer with sync, Notes, Tasks, Planner, Goals, a 21-day Habit tracker with Atomic Habits ideas, the Living Orbital System animation, a Motivation feature with your own photo, custom Trackers with charts, a customizable Home, a redesigned Home, icons and smoother screen transitions, and the APK build workflow. No ads and no AI features in Version 1.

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

## Before testing Stage 3E (one-time Supabase step, required)
Run `supabase/schema.sql` once in Supabase: SQL Editor > New query > paste the whole file > Run. This version replaces every earlier one (it creates notes, tasks, events, goals, milestones, habits, habit logs, motivations, trackers and tracker entries, all with owner-only Row Level Security). It is safe to run again, so run it even if you ran an older version: this one adds the two tracker tables. The tables appear in **Table Editor** (not the SQL Editor). Until you run it, the app works on your phone but the sync badge shows Failed (nothing is lost; it retries and succeeds after the SQL has run).

## Testing Stage 3E on your phone
**Trackers** (Track tab > Trackers)
1. Tap + . Name it (for example "Study hours"), keep "A number", set a unit (hours) and a daily target (3). Create.
2. On the card type an amount and tap Add. Add more: the day's total grows. A progress bar shows your target, and a 7-day chart and week / average / month numbers update.
3. Create a "Yes or no" tracker (for example "Meditated"): tap the circle to tick today, tap again to untick. It shows your streak.
4. Open a tracker: the last 14 days are listed. Fix a number or tick a missed day. Archive or delete (confirmation appears).
5. Airplane mode: add amounts, then turn it off. The badge goes from Pending to Synced.

**Customize Home** (Home > Customize Home at the bottom)
Move sections up or down, hide any of them, or Reset. It is remembered on this phone.

**Home** (completely redesigned): greeting with your name and today's date, the orbit emblem, a motivation card, a Today card (tap a tile to jump to Habits, Tasks or Planner), and six icon tiles: Tasks, Planner, Habits, Goals, Notes, Motivation. The old test card is gone.

**Motivation** (Home > Motivation)
1. Tap + . Tap Choose photo and pick a picture of a person or thing that motivates you. It is shrunk on your phone first.
2. Write who or what it is and why, in your own words. Optionally link a goal. Keep Show on Home selected. Save.
3. Go back to Home: your photo and words greet you. Tap the card to edit.
4. Open the linked goal in Goals: your "why" appears at the top.
5. Try a very large photo and a photo from the camera. Remove the photo and delete the motivation (confirmation appears).

**Feel:** tabs slide in from the side they sit on, taps give a tiny vibration on important buttons, the profile shows your initial. The orbit animation is unchanged.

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
