import { $, esc, fmt } from '../../core/dom.js';
import { repo } from '../../core/repo.js';
import { go } from '../../core/router.js';
import { confirmDialog } from '../../ui/confirm.js';
import { bindBadges } from '../../ui/sync-badge.js';
import { skeleton } from '../../ui/skeleton.js';
import { onStatus } from '../../core/sync.js';
import { safeAudio, checkUpload, blobToDataUrl, audioDuration, fmtDuration, sizeKB, cleanName, defaultName, MAX_SECONDS } from './audio.js';
import { createRecorder } from './recorder.js';

const vRepo = repo('voice_notes');
let root, items = [], openId = null, rec = null, loaded = false, notice = '';

export async function mountVoice(el) {
  root = el;
  render();
  onStatus((s) => { if (s === 'synced') refresh(); });
  document.addEventListener('orbit:data', (e) => { if (e.detail === 'voice_notes') refresh(); });
  document.addEventListener('orbit:reset', () => { openId = null; rec = null; refresh(); });
  document.addEventListener('orbit:quick', (e) => { if (e.detail === 'voice') { openId = null; rec = { mode: 'new' }; render(true); } });
  await refresh();
}

async function refresh() { items = (await vRepo.list()).sort((a, b) => b.updated_at.localeCompare(a.updated_at)); loaded = true; render(); }

function render(force = false) {
  const el = document.activeElement;
  if (!force && (openId || rec) && root.contains(el) && el.tagName === 'INPUT') return;
  if (!loaded) { root.innerHTML = skeleton(2); return; }
  if (rec) return renderRecorder();
  const n = openId && items.find((x) => x.id === openId);
  if (n) return renderEdit(n);
  renderList();
}

const msg = (t, kind = 'error') => { const m = $('.msg', root); if (m) { m.textContent = t; m.className = 'msg msg-' + kind; m.hidden = !t; } };

async function fromFile(file) {
  const bad = checkUpload(file);
  if (bad) throw new Error(bad);
  const audio = await blobToDataUrl(file);
  if (!safeAudio(audio)) throw new Error('That audio format is not supported. Try mp3, m4a, wav, ogg or aac.');
  const d = await audioDuration(audio);
  if (d < 0) throw new Error('Could not read that audio file.');
  return { audio, seconds: d };
}

async function saveNew(audio, seconds, name) {
  await vRepo.save({ name: cleanName(name, defaultName()), mime: audio.slice(5, audio.indexOf(';')), duration_s: Math.round(seconds), size_kb: sizeKB(audio), audio });
}

function renderList() {
  root.innerHTML =
    '<header class="screen-header row-between"><div><button class="link" data-back>\u2039 Home</button><h1>Voice notes</h1></div><span data-sync></span></header>' +
    '<div class="row"><button class="btn btn-primary" data-record>Record</button><button class="btn btn-ghost" data-upload>Upload audio</button></div><input type="file" accept="audio/*" data-file hidden>' +
    `<p class="msg ${notice ? 'msg-info' : ''}" role="alert" ${notice ? '' : 'hidden'}>${esc(notice)}</p>` +
    (items.length ? items.map((n) => `<div class="card voice-card"><button class="grow hname" data-open="${n.id}"><div class="t">${esc(n.name)}</div><div class="m">${fmtDuration(n.duration_s)} \u00b7 ${n.size_kb} KB \u00b7 ${fmt(n.updated_at)}</div></button>${safeAudio(n.audio) ? `<audio controls preload="none" src="${safeAudio(n.audio)}"></audio>` : '<p class="m">This recording cannot be played.</p>'}</div>`).join('')
      : '<div class="empty"><strong>No voice notes yet</strong>Record your own voice or upload an audio file. You can attach one to a reminder.</div>');
  notice = '';
  bindBadges(root);
  $('[data-back]', root).onclick = () => go('home');
  $('[data-record]', root).onclick = () => { rec = { mode: 'new' }; render(true); };
  const file = $('[data-file]', root);
  $('[data-upload]', root).onclick = () => file.click();
  file.onchange = async () => { try { const f = await fromFile(file.files[0]); await saveNew(f.audio, f.seconds, (file.files[0].name || '').replace(/\.[^.]+$/, '')); notice = 'Added.'; await refresh(); } catch (e) { msg(e.message); } };
  root.querySelectorAll('[data-open]').forEach((b) => { b.onclick = () => { openId = b.dataset.open; render(true); }; });
}

function renderRecorder() {
  root.innerHTML = `<header class="screen-header row-between"><div><button class="link" data-cancel>\u2039 Voice notes</button><h1>${rec.mode === 'replace' ? 'Replace recording' : 'New recording'}</h1></div></header><div data-rec></div>`;
  $('[data-cancel]', root).onclick = () => { rec = null; render(true); };
  createRecorder($('[data-rec]', root), {
    max: MAX_SECONDS,
    onDone: async (audio, seconds) => {
      if (rec.mode === 'replace') { const n = items.find((x) => x.id === rec.id); await vRepo.save({ ...n, mime: audio.slice(5, audio.indexOf(';')), duration_s: Math.round(seconds), size_kb: sizeKB(audio), audio }); openId = rec.id; } else await saveNew(audio, seconds);
      rec = null; await refresh(); render(true);
    },
    onCancel: () => { rec = null; render(true); },
  });
}

function renderEdit(n) {
  root.innerHTML =
    '<header class="screen-header row-between"><div><button class="link" data-close>\u2039 Voice notes</button><h1>Voice note</h1></div><span data-sync></span></header><div class="stack">' +
    `<label class="field"><span>Name</span><input class="input" data-name maxlength="60" value="${esc(n.name)}"></label>` +
    (safeAudio(n.audio) ? `<audio controls preload="metadata" src="${safeAudio(n.audio)}"></audio>` : '<p class="m">This recording cannot be played.</p>') +
    `<p class="m">${fmtDuration(n.duration_s)} \u00b7 ${n.size_kb} KB</p>` +
    '<div class="row"><button class="btn btn-ghost" data-rerec>Replace by recording</button><button class="btn btn-ghost" data-refile>Replace with a file</button></div><input type="file" accept="audio/*" data-file hidden><p class="msg" role="alert" hidden></p>' +
    '<div class="row"><button class="btn btn-primary" data-save>Save name</button><button class="btn btn-ghost" data-del>Delete</button></div></div>';
  bindBadges(root);
  $('[data-close]', root).onclick = () => { openId = null; render(true); };
  $('[data-save]', root).onclick = async () => { await vRepo.save({ ...n, name: cleanName($('[data-name]', root).value, n.name) }); openId = null; await refresh(); render(true); };
  $('[data-rerec]', root).onclick = () => { rec = { mode: 'replace', id: n.id }; render(true); };
  const file = $('[data-file]', root);
  $('[data-refile]', root).onclick = () => file.click();
  file.onchange = async () => { try { const f = await fromFile(file.files[0]); await vRepo.save({ ...n, mime: f.audio.slice(5, f.audio.indexOf(';')), duration_s: Math.round(f.seconds), size_kb: sizeKB(f.audio), audio: f.audio }); await refresh(); render(true); } catch (e) { msg(e.message); } };
  $('[data-del]', root).onclick = async () => { if (!(await confirmDialog('Delete this voice note? Reminders using it will lose their voice message.'))) return; await vRepo.remove(n.id); openId = null; await refresh(); render(true); };
}
