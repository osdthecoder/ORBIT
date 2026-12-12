import { $, esc, fmt } from '../../core/dom.js';
import { repo } from '../../core/repo.js';
import { dayId } from '../../core/ids.js';
import { go } from '../../core/router.js';
import { syncNow } from '../../core/sync.js';
import * as session from '../auth/session.js';
import { confirmDialog } from '../../ui/confirm.js';
import { bindBadges } from '../../ui/sync-badge.js';
import { skeleton } from '../../ui/skeleton.js';
import { safePhoto } from '../motivation/logic.js';
import { resizeToDataUrl } from '../motivation/photo.js';
import { stopAllAudio } from '../../ui/audio-guard.js';
import { createRecorder } from '../voice/recorder.js';
import { safeAudio, MAX_VAULT_AUDIO_CHARS, MAX_SECONDS } from '../voice/audio.js';
import { createVault, unlockVault, encryptText, decryptText } from './crypto.js';
import { passwordProblem, waitSeconds, snippet } from './logic.js';

const metaRepo = repo('vault_meta'), itemRepo = repo('vault_items');
const AUTO_LOCK_MS = 2 * 60 * 1000;
let root, meta = null, key = null, rows = [], view = null, loaded = false, fails = 0, blockedUntil = 0, timer = null;

export async function mountVault(el) {
  root = el;
  render();
  document.addEventListener('visibilitychange', () => { if (document.hidden) lock(); });
  document.addEventListener('orbit:reset', () => { lock(); meta = null; rows = []; loaded = false; refresh(); });
  document.addEventListener('orbit:data', (e) => { if (e.detail === 'vault_items' || e.detail === 'vault_meta') refresh(); });
  await refresh();
}

function touch() { clearTimeout(timer); if (key) timer = setTimeout(lock, AUTO_LOCK_MS); }
export function lock() { stopAllAudio(); key = null; view = null; rows = []; clearTimeout(timer); if (root) render(true); }

async function refresh() {
  meta = (await metaRepo.list())[0] || null;
  loaded = true;
  if (key) await decryptAll();
  render();
}

async function decryptAll() {
  const items = await itemRepo.list();
  rows = [];
  for (const it of items) {
    try { rows.push({ id: it.id, kind: it.kind, title: await decryptText(key, it.title_enc), body: await decryptText(key, it.body_enc), updated_at: it.updated_at }); } catch { /* skip unreadable */ }
  }
  rows.sort((a, b) => b.updated_at.localeCompare(a.updated_at));
}

function render(force = false) {
  const el = document.activeElement;
  if (!force && view && root.contains(el) && /^(INPUT|TEXTAREA)$/.test(el.tagName)) return;
  if (!loaded) { root.innerHTML = skeleton(2); return; }
  if (!meta) return renderSetup();
  if (!key) return renderLocked();
  if (view) return renderItem();
  renderList();
}

const head = (title, extra = '') => `<header class="screen-header row-between"><div><button class="link" data-back>\u2039 Home</button><h1>${title}</h1></div>${extra}</header>`;
const msgBox = '<p class="msg" role="alert" hidden></p>';
const say = (t, kind = 'error') => { const m = $('.msg', root); if (m) { m.textContent = t; m.className = 'msg msg-' + kind; m.hidden = !t; } };
const back = () => { const b = $('[data-back]', root); if (b) b.onclick = () => go('home'); };

function renderSetup() {
  root.innerHTML = head('Private vault') +
    '<div class="card stack"><h2>Create your vault</h2><p class="m">A hidden space for private words and pictures. Choose a password. Everything inside is encrypted on this phone before it is saved or synced.</p>' +
    '<p class="nudge"><b>Important:</b> ORBIT cannot recover this password. If you forget it, the vault cannot be opened. Write it somewhere safe.</p>' +
    '<label class="field"><span>Password</span><input class="input" type="password" data-pw autocomplete="new-password" maxlength="72"></label>' +
    '<label class="field"><span>Repeat password</span><input class="input" type="password" data-pw2 autocomplete="new-password" maxlength="72"></label>' + msgBox +
    '<div class="row"><button class="btn btn-primary" data-create>Create vault</button></div></div>';
  back();
  let busy = false;
  $('[data-create]', root).onclick = async () => {
    if (busy) return;
    const p = passwordProblem($('[data-pw]', root).value, $('[data-pw2]', root).value);
    if (p) return say(p);
    busy = true; say('Creating\u2026', 'info');
    try {
      await syncNow();                                  // never overwrite a vault already made on another phone
      const existing = (await metaRepo.list())[0];
      if (existing) { meta = existing; busy = false; return render(true); }
      const c = await createVault($('[data-pw]', root).value);
      const uid = session.getSession()?.user?.id || 'local';
      await metaRepo.save({ id: await dayId(uid, 'vault-meta'), ...c.meta });
      meta = (await metaRepo.list())[0]; key = c.key; touch(); await decryptAll();
    } finally { busy = false; }
    render(true);
  };
}

function renderLocked() {
  root.innerHTML = head('Private vault') +
    '<div class="card stack"><div class="lock-ico" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M6 11h12v9H6zM8 11V8a4 4 0 0 1 8 0v3"/></svg></div><h2 style="text-align:center">Vault locked</h2>' +
    '<label class="field"><span>Password</span><input class="input" type="password" data-pw autocomplete="current-password" maxlength="72"></label>' + msgBox +
    '<div class="row"><button class="btn btn-primary" data-unlock>Unlock</button></div>' +
    '<button class="link" data-forgot>Forgot password? Reset vault</button></div>';
  back();
  const go1 = async () => {
    const wait = Math.ceil((blockedUntil - Date.now()) / 1000);
    if (wait > 0) return say(`Too many tries. Wait ${wait} seconds.`);
    const pw = $('[data-pw]', root).value;
    if (!pw) return say('Enter your password.');
    say('Unlocking\u2026', 'info');
    const k = await unlockVault(meta, pw);
    if (!k) { fails++; const w = waitSeconds(fails); if (w) blockedUntil = Date.now() + w * 1000; return say(w ? `Wrong password. Wait ${w} seconds before trying again.` : 'Wrong password.'); }
    fails = 0; key = k; touch(); await decryptAll(); render(true);
  };
  $('[data-unlock]', root).onclick = go1;
  $('[data-pw]', root).onkeydown = (e) => { if (e.key === 'Enter') go1(); };
  $('[data-forgot]', root).onclick = async () => {
    if (!(await confirmDialog('Resetting deletes everything in the vault, for good. ORBIT cannot recover it. Reset?', 'Delete and reset'))) return;
    for (const it of await itemRepo.list()) await itemRepo.remove(it.id);
    await metaRepo.remove(meta.id); meta = null; await refresh();
  };
}

function renderList() {
  touch();
  root.innerHTML = head('Private vault', '<button class="btn btn-ghost" data-lock>Lock</button>') +
    '<div class="row"><button class="btn btn-primary" data-write>Write</button><button class="btn btn-ghost" data-img>Add image</button><button class="btn btn-ghost" data-voice>Record voice</button></div><input type="file" accept="image/*" data-file hidden>' + msgBox +
    (rows.length ? rows.map((r) => `<button class="card mot-card" data-open="${r.id}">${r.kind === 'image' && safePhoto(r.body) ? `<img class="mot-thumb" src="${safePhoto(r.body)}" alt="">` : '<div class="mot-thumb mot-empty" aria-hidden="true"></div>'}<div class="mot-body"><div class="t">${esc(r.title || (r.kind === 'image' ? 'Picture' : 'Untitled'))}</div><div class="m">${r.kind === 'image' ? 'Picture' : r.kind === 'voice' ? 'Voice note' : esc(snippet(r.body))} \u00b7 ${fmt(r.updated_at)}</div></div></button>`).join('')
      : '<div class="empty"><strong>Your vault is empty</strong>Write something private or add a picture. Only you can read it.</div>');
  bindBadges(root); back();
  $('[data-lock]', root).onclick = lock;
  $('[data-write]', root).onclick = () => { view = { kind: 'text', title: '', body: '' }; render(true); };
  $('[data-voice]', root).onclick = () => { view = { kind: 'voice', title: '', body: '' }; render(true); };
  const file = $('[data-file]', root);
  $('[data-img]', root).onclick = () => file.click();
  file.onchange = async () => { try { view = { kind: 'image', title: '', body: await resizeToDataUrl(file.files[0]) }; render(true); } catch (e) { say(e.message); } };
  root.querySelectorAll('[data-open]').forEach((b) => { b.onclick = () => { view = { ...rows.find((r) => r.id === b.dataset.open) }; render(true); }; });
}

function renderItem() {
  touch();
  const v = view, isImg = v.kind === 'image', isVoice = v.kind === 'voice';
  if (isVoice && !v.body) {
    root.innerHTML = '<header class="screen-header row-between"><div><button class="link" data-close>\u2039 Vault</button><h1>Voice note</h1></div><button class="btn btn-ghost" data-lock>Lock</button></header><div data-rec></div>';
    $('[data-lock]', root).onclick = lock;
    $('[data-close]', root).onclick = () => { view = null; render(true); };
    createRecorder($('[data-rec]', root), { max: MAX_SECONDS, limit: MAX_VAULT_AUDIO_CHARS, onDone: (url) => { v.body = url; render(true); }, onCancel: () => { view = null; render(true); } });
    return;
  }
  root.innerHTML =
    `<header class="screen-header row-between"><div><button class="link" data-close>\u2039 Vault</button><h1>${isImg ? 'Picture' : isVoice ? 'Voice note' : 'Private note'}</h1></div><button class="btn btn-ghost" data-lock>Lock</button></header><div class="stack">` +
    (isImg && safePhoto(v.body) ? `<img class="mot-hero" src="${safePhoto(v.body)}" alt="Private picture">` : '') +
    (isVoice && safeAudio(v.body, MAX_VAULT_AUDIO_CHARS) ? `<audio controls preload="metadata" src="${safeAudio(v.body, MAX_VAULT_AUDIO_CHARS)}"></audio>` : '') +
    `<input class="input" data-title maxlength="80" placeholder="${isImg || isVoice ? 'Caption' : 'Title'}" value="${esc(v.title)}">` +
    (isImg || isVoice ? '' : `<textarea class="input" data-body maxlength="5000" placeholder="Write privately\u2026">${esc(v.body)}</textarea>`) + msgBox +
    `<div class="row"><button class="btn btn-primary" data-save>Save</button>${v.id ? '<button class="btn btn-ghost" data-del>Delete</button>' : ''}</div></div>`;
  $('[data-lock]', root).onclick = lock;
  $('[data-close]', root).onclick = () => { view = null; render(true); };
  let busy = false;
  $('[data-save]', root).onclick = async () => {
    if (busy) return;
    const title = $('[data-title]', root).value.trim(), body = isImg || isVoice ? v.body : $('[data-body]', root).value;
    if (!title && !body) return say('Write something first.');
    busy = true;
    await itemRepo.save({ ...(v.id ? { id: v.id } : {}), kind: v.kind, title_enc: await encryptText(key, title), body_enc: await encryptText(key, body) });
    view = null; busy = false; await decryptAll(); render(true);
  };
  const del = $('[data-del]', root);
  if (del) del.onclick = async () => { if (!(await confirmDialog('Delete this from the vault? This cannot be undone.'))) return; await itemRepo.remove(v.id); view = null; await decryptAll(); render(true); };
}
