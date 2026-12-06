import { initRouter, go } from './core/router.js';
import { clearLocal } from './core/idb.js';
import { startSync, syncNow, pendingCount, TABLES } from './core/sync.js';
import { orbital, pauseWhenHidden } from './ui/orbital.js';
import { mountPlanner } from './features/planner/planner.js';
import { mountGoals } from './features/goals/goals.js';
import { mountHabits } from './features/habits/habits.js';
import { mountToday } from './features/home/today.js';
import { mountMotivation } from './features/motivation/motivation.js';
import { mountHero } from './features/motivation/hero.js';
import { startHaptics } from './ui/haptic.js';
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

let routerStarted = false;
pauseWhenHidden();

function enterApp(sess, offline) {
  $('#gate').hidden = true;
  $('#shell').hidden = false;
  $('#acct-email').textContent = sess.preview ? 'Preview mode (not signed in)' : sess.user.email;
  $('#acct-offline').hidden = !offline;
  const name = sess.preview ? '' : (sess.user.name || '').split(' ')[0];
  const hr = new Date().getHours();
  $('#home-greet').textContent = (hr < 12 ? 'Good morning' : hr < 18 ? 'Good afternoon' : 'Good evening') + (name ? ', ' + name : '');
  $('#home-date').textContent = new Date().toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' });
  $('#acct-name').textContent = name || (sess.preview ? 'Preview mode' : 'Your account');
  $('#acct-avatar').textContent = (name || (sess.preview ? 'P' : sess.user.email) || '?')[0].toUpperCase();
  if (!routerStarted) {
    initRouter();
    routerStarted = true;
    mountNotes($('#screen-notes'));
    mountTasks($('#screen-tasks'));
    mountPlanner($('#screen-planner'));
    mountGoals($('#screen-goals'));
    mountHabits($('#pane-habits'));
    mountTrackers($('#pane-trackers'));
    $('#screen-track').querySelectorAll('[data-seg]').forEach((b) => {
      b.onclick = () => {
        $('#screen-track').querySelectorAll('[data-seg]').forEach((x) => x.classList.toggle('is-selected', x === b));
        $('#pane-habits').hidden = b.dataset.seg !== 'habits';
        $('#pane-trackers').hidden = b.dataset.seg !== 'trackers';
      };
    });
    applyLayout($('#home-sections'));
    $('#home-customize').onclick = () => openCustomize($('#home-sections'));
    mountToday($('#home-today'));
    mountMotivation($('#screen-motivation'));
    mountHero($('#home-hero'));
    startHaptics();
    $('#home-orbital').innerHTML = orbital(72, 'mini');
    $('#shell').querySelectorAll('[data-go]').forEach((b) => { b.onclick = () => go(b.dataset.go); });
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

$('#build-id').textContent = 'Build ' + BUILD.id + (BUILD.time ? ' \u00b7 ' + BUILD.time : '') + ' \u00b7 Stage 3E';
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
