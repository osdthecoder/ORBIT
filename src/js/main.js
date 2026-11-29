import { initRouter, go } from './core/router.js';
import { clearLocal } from './core/idb.js';
import { startSync, syncNow, pendingCount } from './core/sync.js';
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

function enterApp(sess, offline) {
  $('#gate').hidden = true;
  $('#shell').hidden = false;
  $('#acct-email').textContent = sess.preview ? 'Preview mode (not signed in)' : sess.user.email;
  $('#acct-offline').hidden = !offline;
  if (!routerStarted) {
    initRouter();
    routerStarted = true;
    mountNotes($('#screen-notes'));
    mountTasks($('#screen-tasks'));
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

$('#build-id').textContent = 'Build ' + BUILD.id + (BUILD.time ? ' \u00b7 ' + BUILD.time : '') + ' \u00b7 Stage 3';
$('#btn-signout').onclick = async () => {
  await syncNow();
  if ((await pendingCount()) > 0 && !(await confirmDialog('Some changes have not synced yet. Signing out will discard them from this phone.', 'Sign out anyway'))) return;
  await session.signOut();
  await clearLocal();
  document.dispatchEvent(new Event('orbit:reset'));
  localStorage.removeItem('orbit.pull.notes'); localStorage.removeItem('orbit.pull.tasks');
  $('#shell').hidden = true;
  boot();
};

boot();
