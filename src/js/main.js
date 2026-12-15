import { initRouter, go, getCurrent } from './core/router.js';
import { clearLocal } from './core/idb.js';
import { startSync, syncNow, pendingCount, TABLES } from './core/sync.js';
import { orbital, pauseWhenHidden } from './ui/orbital.js';
import { mountPlanner } from './features/planner/planner.js';
import { mountGoals } from './features/goals/goals.js';
import { mountHabits } from './features/habits/habits.js';
import { mountToday } from './features/home/today.js';
import { mountWidgets } from './features/home/widgets.js';
import { mountInsights } from './features/insights/insights.js';
import { openQuick } from './ui/quick.js';
import { makeBackHandler } from './ui/back.js';
import { mountMotivation } from './features/motivation/motivation.js';
import { mountHero } from './features/motivation/hero.js';
import { startHaptics } from './ui/haptic.js';
import { startAudioGuard } from './ui/audio-guard.js';
import { mountVault } from './features/vault/vault.js';
import { mountBackup } from './features/backup/backup.js';
import { mountVoice } from './features/voice/voice.js';
import { mountReminders } from './features/reminders/reminders.js';
import { applyAppearance } from './features/appearance/apply.js';
import { mountAppearance } from './features/appearance/appearance.js';
import { mountTrackers } from './features/trackers/trackers.js';
import { applyLayout, openCustomize } from './features/home/customize.js';
import { mountNotes } from './features/notes/notes.js';
import { mountTasks } from './features/tasks/tasks.js';
import { confirmDialog } from './ui/confirm.js';
import { bindBadges } from './ui/sync-badge.js';
import { $ } from './core/dom.js';
import { store } from './core/storage.js';
import { BUILD } from './core/build-info.js';
import { showSplash } from './features/splash/splash.js';
import { runOnboarding } from './features/onboarding/onboarding.js';
import { runAuth } from './features/auth/auth-ui.js';
import * as session from './features/auth/session.js';

applyAppearance(); // before anything is drawn, so the saved look appears at once
let routerStarted = false;
pauseWhenHidden();

function enterApp(sess, offline) {
  const gate = $('#gate');
  $('#shell').hidden = false;
  gate.classList.add('leaving'); // fade the splash/sign-in away instead of cutting
  setTimeout(() => { gate.hidden = true; gate.classList.remove('leaving'); }, 360);
  $('#acct-email').textContent = sess.preview ? 'Preview mode (not signed in)' : sess.user.email;
  $('#acct-offline').hidden = !offline;
  const name = sess.preview ? '' : (sess.user.name || '').split(' ')[0];
  const hr = new Date().getHours();
  $('#home-greet').textContent = (hr < 12 ? 'Good morning' : hr < 18 ? 'Good afternoon' : 'Good evening') + (name ? ', ' + name : '');
  $('#home-date').textContent = new Date().toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' });
  $('#acct-name').textContent = name || (sess.preview ? 'Preview mode' : 'Your account');
  $('#acct-avatar').textContent = (name || (sess.preview ? 'P' : sess.user.email) || '?')[0].toUpperCase();
  $('#home-avatar').textContent = $('#acct-avatar').textContent;
  if (!routerStarted) {
    initRouter();
    routerStarted = true;
    mountNotes($('#screen-notes'));
    mountTasks($('#screen-tasks'));
    mountPlanner($('#screen-planner'));
    mountGoals($('#screen-goals'));
    mountHabits($('#pane-habits'));
    mountTrackers($('#pane-trackers'));
    const showPane = (name) => {
      $('#screen-track').querySelectorAll('[data-seg]').forEach((x) => x.classList.toggle('is-selected', x.dataset.seg === name));
      $('#pane-habits').hidden = name !== 'habits';
      $('#pane-trackers').hidden = name !== 'trackers';
    };
    $('#screen-track').querySelectorAll('[data-seg]').forEach((b) => { b.onclick = () => showPane(b.dataset.seg); });
    document.addEventListener('orbit:track-pane', (e) => showPane(e.detail));
    applyLayout($('#home-sections'));
    $('#home-customize').onclick = () => openCustomize($('#home-sections'));
    mountToday($('#home-today'));
    mountMotivation($('#screen-motivation'));
    mountAppearance($('#appearance'));
    mountBackup($('#backup'));
    mountVault($('#screen-vault'));
    mountReminders($('#screen-reminders'));
    mountVoice($('#screen-voice'));
    mountInsights($('#screen-insights'));
    mountWidgets({ reminders: $('#w-reminders'), tasks: $('#w-tasks'), events: $('#w-events'), goals: $('#w-goals'), notes: $('#w-notes') });
    mountHero($('#home-hero'));
    startHaptics();
    startAudioGuard();
    $('#home-orbital').innerHTML = orbital(72, 'mini');
    $('#shell').querySelectorAll('[data-go]').forEach((b) => { b.onclick = () => { go(b.dataset.go); if (b.dataset.pane) document.dispatchEvent(new CustomEvent('orbit:track-pane', { detail: b.dataset.pane })); }; });
    $('#shell').querySelectorAll('[data-back]').forEach((b) => { b.onclick = () => go('home'); });
    $('#quick-fab').onclick = openQuick;
    const offline = () => { $('#offline-bar').hidden = navigator.onLine !== false; };
    window.addEventListener('online', offline);
    window.addEventListener('offline', offline);
    offline();
    const App = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.App;
    if (App && App.addListener) App.addListener('backButton', makeBackHandler({ doc: document, getCurrent, go, exit: () => App.exitApp && App.exitApp() }));
    const hs = $('#home-sync'); hs.setAttribute('data-sync', ''); bindBadges($('#shell'));
    startSync();
  } else { syncNow(); }
}

async function boot() {
  const gate = $('#gate');
  gate.hidden = false;
  const [state] = await Promise.all([session.restore(), showSplash(gate)]);
  let sess = state === 'signed-out' ? null : session.getSession();
  if (!sess) {
    if (!store.get('onboarded')) {
      await runOnboarding(gate);
      store.set('onboarded', true);
    }
    sess = await runAuth(gate);
  }
  enterApp(sess, state === 'offline');
}

$('#build-id').textContent = 'Build ' + BUILD.id + (BUILD.time ? ' \u00b7 ' + BUILD.time : '') + ' \u00b7 Stage 6A';
$('#btn-signout').onclick = async () => {
  await syncNow();
  if ((await pendingCount()) > 0 && !(await confirmDialog('Some changes have not synced yet. Signing out will discard them from this phone.', 'Sign out anyway'))) return;
  await session.signOut();
  await clearLocal();
  document.dispatchEvent(new Event('orbit:reset'));
  TABLES.forEach((t) => localStorage.removeItem('orbit.pull.' + t));
  $('#shell').hidden = true;
  boot();
};

boot();
