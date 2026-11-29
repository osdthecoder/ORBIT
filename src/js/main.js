import { initRouter } from './core/router.js';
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
  if (!routerStarted) { initRouter(); routerStarted = true; }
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

$('#build-id').textContent = 'Build ' + BUILD.id + (BUILD.time ? ' \u00b7 ' + BUILD.time : '') + ' \u00b7 Stage 2';
$('#btn-signout').onclick = async () => {
  await session.signOut();
  $('#shell').hidden = true;
  boot();
};

boot();
