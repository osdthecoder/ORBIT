# OBSYRA ORBIT: Your Life. In Order.

Android productivity app (Capacitor + vanilla JS + Supabase). This is **Stage 7C** (tasks upgrade; includes everything up to Stage 7B):

## Stage 7C: Tasks upgrade (needs one small SQL run)
**Before using it:** in Supabase open SQL Editor > New query, paste the whole of `supabase/migration-7c.sql` (or run the full `supabase/schema.sql` again) and tap Run. It only adds three columns to your tasks and never touches existing data. If you skipped the Notes one (`migration-7b.sql`), run the full `schema.sql` instead: it includes both. Until you run it, new task changes show Failed in the sync badge (nothing is lost; it retries after the SQL has run). Then upload `orbit-stage7c.zip` (leave it zipped) and run Actions > Build APK. Profile should say "Stage 7C".

**Repeating tasks:** when you add or edit a task, choose **Repeat**: Every day, Weekdays, Every week or Every month. Ticking a repeating task keeps it open and moves it to its next date (done early: the one after its date; done late: the next one after today, so you never get a backlog). The finished one is saved as a done copy, so it shows in History. Its steps are reset for next time. The message has an **Undo**. The 31st clamps to the last day of shorter months.

**Reorder:** the Sort row lets you choose **Due date** or **My order**. In My order each task has a handle (the three bars) on the left: touch and drag it up or down. If dragging feels awkward, open a task and use **Move up** / **Move down**. New tasks appear at the top. Your choice is remembered. Filters (category, priority) only show part of the list: the hidden tasks keep their places.

**History:** the **History** chip shows finished tasks grouped by day (Today, Yesterday, dates) with "done this week / last 30 days / in total". Repeating tasks show how many times you finished them. Goals do not count repeating tasks in their progress, and Insights counts every finished repeat.

**Try it:** add "Water plants", Repeat = Every week. Tick it: it moves a week ahead and appears in History. Tap Undo. Switch to My order and drag a task. Open History.

## Stage 7B: Notes upgrade (needs one small SQL run)
**Before using it:** in Supabase open SQL Editor > New query, paste the whole of `supabase/migration-7b.sql` (or run the full `supabase/schema.sql` again) and tap Run. It only adds four columns to your notes and never touches existing data. Until you run it, new notes work on your phone but the sync badge shows Failed (nothing is lost; it retries after the SQL has run). Then upload `orbit-stage7b.zip` (leave it zipped) and run Actions > Build APK. Profile should say "Stage 7B".

**What's new in Notes**
- **Checklists inside a note:** add items, tick them off, edit or remove them. The list shows progress like 3/5. **Turn my lines into a checklist** moves each line of your text into checklist items (it asks first).
- **Pictures:** up to 4 per note, shrunk on your phone before saving. Remove any time. The list shows a small thumbnail.
- **Favourites and archive:** the Favourite button marks a note with a star. Archive hides it from the main list (find it under the **Archived** chip) with an Undo; Unarchive brings it back. The Home "Recent notes" widget skips archived notes.
- **Search** now also looks inside checklist items. Filters: All, Favourites, Work, Study, Personal, Archived.
- Your older notes open as before, with an empty checklist and no pictures.

**Try it:** new note > add a few items > tick two > add a picture > Favourite > close. In the list you should see the star, the 2/n count and the thumbnail. Archive it, then Undo. Try the Archived chip and the search box.

## Stage 7A: new look and optional sign-in
No new SQL, no workflow change. Upload `orbit-stage7a.zip` (leave it zipped) and run Actions > Build APK. Profile should say "Stage 7A".

**Sign-in is optional now.** ORBIT opens straight into the app. It never shows a sign-in screen by itself. To add an account later: Profile (the round button at the top right of Home) > **Sign in to sync**. Everything already on the phone then syncs up to the account. The sign-in sheet has a **Not now** link on every screen, and the Android back button closes it. **Sign out** removes your data from the phone (it stays in your account) and ORBIT keeps working on this phone.

**Home is grouped:** Notes and Checklists stay as the two big shortcuts at the top, then Plan (Planner, Reminders, Goals), Grow (Habits, Trackers, Motivation) and Tools (Voice notes, Vault, Insights). Customize Home still lets you move, hide and resize sections.

**Glass everywhere:** tiles, chips, fields, switches, icon squares, menus and dialogs share one frosted style. Profile > Appearance > Glass effect (Off, Light, Full) still controls how much blur is used.

**Motion:** the bottom bar has one glass pill that glides to the tab you choose; buttons and tiles press with a spring; each screen slides in and its content rises in one piece after another (only when you open the screen, never again while you use it); progress bars fill; the + menu springs up with choices fanning out, and you can drag it down to close; loading placeholders shimmer. Only transform and opacity animate, reduced-motion is respected, and the orbit animation is exactly as before.

**Check on your phone:** the first launch after updating (no sign-in screen), Profile > Sign in to sync > Not now, the gliding bottom bar, the + menu and swiping it down, a slow-phone check with Glass set to Light versus Off.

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

## Before testing Stage 4A: one small database change
This stage adds one column (`completed_at` on tasks, used by Insights). Either run the whole `supabase/schema.sql` again (safe, adds only what is missing) or run just `supabase/migration-4a.sql`: Supabase > SQL Editor > New query > paste > Run. Nothing is dropped. Until you run it, syncing a completed task shows Failed (nothing is lost; it retries after the SQL has run).

## Stage 6A: your data (backup, restore, sync)
No new SQL and no workflow change. Upload `orbit-stage6a.zip` (leave it zipped), run Actions > Build APK, install. Profile should say "Stage 6A". This build adds two small standard Capacitor plugins (Filesystem and Share) so a backup can be saved from Android.

**Where:** Profile (the round button at the top right of Home) > **Your data**.
- **Sync now:** shows whether everything is synced and how many changes are waiting, with a button to sync immediately.
- **Export backup:** makes one file (`orbit-backup-DATE.json`) with all your notes, tasks, events, goals, habits, trackers, reminders, motivations, voice notes and your encrypted vault, then opens Android's share sheet: save it to Drive or Files, or send it to yourself. Deleted items are not included. The file contains your private text and pictures, so keep it safe. The vault inside is still encrypted with your vault password.
- **Restore from backup:** pick a backup file. ORBIT checks it is a real ORBIT backup (anything else is refused and nothing changes), shows what it contains, and asks you to confirm. Items already on the phone are kept: only missing items are added, and older ones are updated. Restoring the same file twice changes nothing. Restored items sync to your account.

**Test:** export a backup and save it. Add a test note. Restore the backup: the test note stays (nothing is deleted). Then sign out, sign back in, and restore: your data returns. Try restoring a random file (a photo or text file): it should be refused.

## Stage 5C: voice reminders that play when the app is closed
**Fixed:** a voice note kept playing after you closed it or switched to another feature. Now every screen change, leaving the app and locking the vault stops all sound, and starting one recording pauses any other.

**New:** a reminder with a voice message now plays that voice at the reminder time, even if ORBIT is closed. The normal notification still appears too.

**Steps (no new SQL, no workflow change)**
1. Upload `orbit-stage5c.zip` (leave it zipped), run Actions > Build APK, install. Profile should say "Stage 5C". This build adds ORBIT's own Android component, so the first build takes a little longer.
2. **If the build fails** after this stage: in your repo open `tools/native-voice.on`, tap the three dots, Delete file, commit, and run the build again. That switches the new component off and you get Stage 5B behaviour (reminders ring, voice plays inside the app). Then send me the last lines of the red step.
3. Test: make sure the phone's notification volume is up. Open Reminders: when a reminder has a voice message and notifications are allowed, you see "Voice playback ready for N reminders" and a **Test voice in 10 seconds** button. Tap it and close the app completely. After about 10 seconds the voice should play, with a small "Playing your voice message" notification.
4. Then try a real one: create a reminder 2 minutes ahead with a voice message, close the app, wait. Also try repeating reminders, and a phone restart.
5. If the voice is late: Android Settings > Apps > ORBIT > Alarms and reminders > allow, and battery > Unrestricted.

**Limits to know:** the voice plays at notification volume, so a silenced phone or Do Not Disturb can mute it. Recordings are played by Android's own player; if a phone cannot play a particular uploaded format, you still get the normal notification (use a recording made in ORBIT, or an mp3/m4a). A monthly repeat scheduled for the 29th to 31st moves to the last day of shorter months.

## Stage 5B: voice notes
**Before testing:** run the full `supabase/schema.sql` again in Supabase (SQL Editor > paste > Run; safe to repeat). It adds the `voice_notes` table (Table Editor should show 14 tables), a voice link on reminders, and lets the vault hold voice notes. Then upload `orbit-stage5b.zip` (leave it zipped), run Actions > Build APK and install. Profile should say "Stage 5B". No workflow change is needed this time.

**Try it** (Home > All features > Voice notes, or + > Record voice note)
1. Tap **Record**. Android asks for microphone permission the first time: allow it. Nothing records until you tap Record. Try Pause, Resume and Stop, listen, then **Use this recording**. It stops by itself at 60 seconds.
2. Tap **Upload audio** and pick an mp3, m4a, wav, ogg or aac file (up to about 650 KB, roughly a minute of voice).
3. Tap a note to rename it, replace it (record again or pick a file) or delete it (confirmation appears).
4. Reminders: create or edit a reminder and choose a **Voice message**. On the reminder, tap **Play voice message**. Tapping the reminder's notification opens the app and tries to play it.
5. Vault: unlock it, tap **Record voice**, add a caption and save. It is encrypted like everything else in the vault.
6. If the microphone is blocked: Android Settings > Apps > ORBIT > Permissions > Microphone.

**What this part does not do yet:** a voice message does not play by itself from the notification while the app is closed. The notification rings normally; you tap it and the voice plays in the app. Playing the voice straight from the notification needs a custom Android component (next part, with a real-phone check).

**Limits:** recordings are stored as text inside your private data (up to 60 seconds, about 650 KB for uploads, about 330 KB inside the vault), not as files. Longer audio would need Supabase file storage, which is a later improvement.

## Stage 5A: reminders and notifications
**Three things to do, in this order**
1. **Run the SQL.** Supabase > SQL Editor > paste the full `supabase/schema.sql` > Run (safe to run again). It adds the `reminders` table. Table Editor should then show 13 tables.
2. **Replace the workflow file (recommended, once).** This stage adds an Android plugin and permissions, so the build has one new step. Open `.github/workflows/build-apk.yml` in your repo, tap the pencil, select all, paste the contents of the separate `build-apk.yml` file I gave you, commit. (The ZIP cannot update workflow files.) The build also has a backup way to add the permissions, but this step is the reliable one.
3. **Upload `orbit-stage5a.zip`** (leave it zipped) and run Actions > Build APK. Install it. Profile should say "Stage 5A".

**Test reminders on your phone**
1. Home > Reminders (or + > Set reminder). Tap **Allow notifications** and accept.
2. Tap **Send a test reminder in 10 seconds**, then close the app completely. A notification should appear.
3. Create a real reminder 2 minutes ahead, close the app, wait. It should ring with Snooze and Done buttons.
4. Try Repeat (daily, weekly, monthly), Snooze (10 min, 1 hour, tomorrow 9:00), Done (a repeating one moves to its next time), editing and rescheduling, the History tab, and the Upcoming reminders widget on Home (tick to complete, Undo).
5. Restart the phone: your reminders should still ring.
6. If a reminder arrives late: Android Settings > Apps > ORBIT > Alarms and reminders > allow, and set battery to Unrestricted. Some phones (Xiaomi, Oppo, Vivo, Realme, Samsung) stop background apps unless you allow this.

**Voice reminders come next** (recording, uploading audio, scheduled playback). Reminders here are standard notifications with the default sound.

## Stage 4D: private vault (needs one SQL run)
Run the full `supabase/schema.sql` again in Supabase (SQL Editor > New query > paste > Run). It is safe to run again and adds two tables, `vault_meta` and `vault_items`. Check Table Editor afterwards for 12 tables.

**Using the vault:** Home > All features > Vault.
1. First time: choose a password (8+ characters, a letter and a number) and repeat it. **ORBIT cannot recover it.** If you forget it, the only option is Reset vault, which deletes everything in it.
2. Tap Write for a private note or Add image for a picture (with a caption). Save. Tap an item to open or delete it.
3. Tap Lock when done. It also locks by itself when you leave the app or after 2 minutes without use.
4. Five wrong passwords make you wait 30 seconds, then longer.

**How it protects you:** everything is encrypted on your phone (AES-256) with a key made from your password (PBKDF2). The password and key are never saved or sent. Supabase only ever stores scrambled text. A second phone opens the same vault with the same password after it has synced.

**Not in this part:** voice notes (they need microphone permission in the Android build, so they come with voice reminders) and changing the password (for now, reset the vault to use a new one).

## Stage 4C: what changed since 4B (no database change, no new SQL)
- **Motivation fix:** the Motivation screen now has a visible "Add photo and words" button, the + menu has "Add motivation", and tapping the empty motivation card on Home opens the new-motivation form, where you choose your photo.
- **Darker:** the app starts on Darker. Profile > Appearance lets you pick Standard, Darker or Black (best for OLED screens).
- **Your own background:** Profile > Appearance > Choose picture. Adjust Dim, and Softness (None, Soft, Strong). The picture is shrunk and stays on this phone only.
- **Glass:** cards, tiles, menus, dialogs and the bar frost whatever is behind them. Profile > Appearance > Glass effect: Off, Light (default) or Full. Use Off if an older phone feels slow.
- **Coming next, in parts:** (Part 2) a private vault unlocked with a password for writing and images; (Part 3) voice notes in the vault, together with voice reminders, because they need microphone permission in the Android build.

## Stage 4B: what changed since 4A (no database change, no new SQL)
- Customize Home: each widget is now a two-line row (name on top, buttons below), the sheet scrolls and its Restore default / Done buttons stay visible.
- Glass cards have a soft sheen and a brighter top edge; bigger titles; widget titles are quiet labels with pill links.
- The + button is smaller and sits higher so it covers less.
- Filter rows (Tasks and others) stay on one line and scroll sideways; Tasks now has two filter rows instead of three.
- Empty states have a soft ring above the message; the empty motivation card has an "Add yours" button.
- The orbit animation is unchanged.

## Testing Stage 4A on your phone
1. **Look:** a dark charcoal app with frosted glass cards, a floating bottom bar with Home, Notes, Tasks, Planner and Insights, and the same orbit animation in grey tones.
2. **Notes and checklists are one tap away:** the first two tiles on Home, and tabs in the bottom bar. Checklists means your Tasks with their steps.
3. **The + button** (bottom right): Create note, Add task, Create event, Add goal, New habit, New tracker. Each opens the real screen with a new item ready. (Reminders and voice reminders will join the menu when they are built.)
4. **Home widgets:** tap Customize Home to move, hide, resize (Compact or Large) and Restore default. My tasks lets you tick a task from Home and tap Undo. Goals and Recent notes are hidden by default; turn them on.
5. **Insights tab:** tasks completed, habit consistency, goal progress, 7 or 28 days. These are real numbers, not a score.
6. **Tasks:** filters Pending, Overdue, Done, All; priority bars; Undo after completing.
7. **Back button:** inside an editor it goes back; on a screen it returns Home; on Home it leaves the app. This needs a new plugin (`@capacitor/app`), so confirm it works on your phone.
8. **Profile** is now the round button at the top right of Home. Habits, Trackers, Goals, Motivation are under All features on Home.
9. Turn on airplane mode: a small "Offline" pill appears at the top.

**Habits and Trackers** (Home > All features)
 > Trackers)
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
