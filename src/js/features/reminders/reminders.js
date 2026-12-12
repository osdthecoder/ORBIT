import { $, esc } from '../../core/dom.js';
import { repo } from '../../core/repo.js';
import { go } from '../../core/router.js';
import { onStatus } from '../../core/sync.js';
import { confirmDialog } from '../../ui/confirm.js';
import { toast } from '../../ui/toast.js';
import { bindBadges } from '../../ui/sync-badge.js';
import { skeleton } from '../../ui/skeleton.js';
import { REPEATS, REPEAT_LABEL, toParts, fromParts, groups, statusOf, fireAt, complete, snooze, reschedule, planSchedule, planVoiceAlarms, voiceFileName, validate } from './logic.js';
import * as native from './native.js';
import * as voiceNative from './voice-native.js';
import { safeAudio } from '../voice/audio.js';

const rRepo = repo('reminders'), vRepo = repo('voice_notes');
let voiceState = null, voices = [], player = null, playingId = '';
let root, items = [], tab = 'upcoming', draft = null, loaded = false, perm = 'unavailable', exact = null, timer = null, note = '';

export async function mountReminders(el) {
  root = el;
  render();
  await native.setup(handleAction);
  const again = () => { clearTimeout(timer); timer = setTimeout(reconcile, 300); };
  onStatus((s) => { if (s === 'synced') again(); });
  document.addEventListener('orbit:data', (e) => { if (e.detail === 'reminders' || e.detail === 'voice_notes') refresh().then(again); });
  document.addEventListener('orbit:reset', async () => { draft = null; items = []; await native.applySchedule([]); refresh(); });
  document.addEventListener('orbit:quick', (e) => { if (e.detail === 'reminder') openEditor(blank()); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) reconcile(); });
  const stopPlayer = () => { if (player) { player.pause(); player = null; playingId = ''; if (!draft) render(); } };
  document.addEventListener('orbit:stop-audio', stopPlayer);
  document.addEventListener('orbit:other-audio', stopPlayer);
  await refresh();
  await reconcile();
}

const blank = () => { const d = new Date(Date.now() + 3600000); d.setMinutes(0, 0, 0); const p = toParts(d.toISOString()); return { title: '', note: '', date: p.date, time: p.time, repeat: 'none' }; };

async function refresh() { [items, voices] = await Promise.all([rRepo.list(), vRepo.list()]); loaded = true; if (!draft) render(); }

function playVoice(id, auto = false) {
  const v = voices.find((x) => x.id === id), src = v && safeAudio(v.audio);
  if (player) { player.pause(); player = null; }
  if (playingId === id && !auto) { playingId = ''; return render(); }
  if (!src) { toast('That voice message is not available.'); return; }
  playingId = id; player = new Audio(src);
  player.onended = () => { playingId = ''; player = null; if (!draft) render(); };
  player.play().catch(() => { playingId = ''; toast('Tap Play voice message to listen'); });
  if (!draft) render();
}

// Keep the phone's scheduled notifications in step with the reminders (runs on open, on every change, after sync).
async function reconcile() {
  [perm, exact] = [await native.permission(), await native.exactAllowed()];
  const all = await rRepo.list();
  voices = await vRepo.list();
  const res = await native.applySchedule(planSchedule(all, Date.now()));
  voiceState = voiceNative.available() ? await voiceNative.syncVoice(planVoiceAlarms(all, voices, Date.now())) : null;
  note = res.ok ? '' : res.reason === 'unavailable' ? '' : 'Could not schedule notifications: ' + res.reason;
  if (!draft) render();
}

async function handleAction({ action, rid }) {
  const r = rid && items.find((x) => x.id === rid);
  if (action === 'tap') { go('reminders'); const rr = rid && items.find((x) => x.id === rid); if (rr && rr.voice_id) setTimeout(() => playVoice(rr.voice_id, true), 500); return; }
  if (!r) return;
  if (action === 'snooze') { await rRepo.save(snooze(r, 10, Date.now())); toast('Snoozed for 10 minutes'); }
  if (action === 'done') { await rRepo.save(complete(r, Date.now())); toast('Reminder done'); }
}

const when = (iso) => new Date(iso).toLocaleString([], { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });

const voiceChip = (r, inline) => { const v = r.voice_id && voices.find((x) => x.id === r.voice_id); return v ? (inline ? '' : '<div class="chips wrap">') + `<button class="chip" data-play="${v.id}">${playingId === v.id ? 'Stop voice message' : 'Play voice message'}</button>` + (inline ? '' : '</div>') : ''; };

function row(r, now) {
  const st = statusOf(r, now), at = fireAt(r, now);
  return `<div class="card rem ${st}"><div class="row-between"><button class="grow hname" data-edit="${r.id}"><div class="t">${esc(r.title)}</div><div class="m">${st === 'overdue' ? 'Was due ' : st === 'snoozed' ? 'Snoozed until ' : ''}${esc(when(at))}${r.repeat !== 'none' ? ' \u00b7 ' + REPEAT_LABEL[r.repeat] : ''}</div>${r.note ? `<div class="m">${esc(r.note)}</div>` : ''}</button>` +
    (r.done ? '' : `<button class="hcheck" data-rdone="${r.id}" aria-label="Mark done">\u2713</button>`) + '</div>' +
    (r.done ? `<div class="m">Done ${esc(when(r.done_at))}</div>${voiceChip(r)}` : `<div class="chips wrap">${voiceChip(r, true)}<button class="chip" data-snz="${r.id}|10">Snooze 10 min</button><button class="chip" data-snz="${r.id}|60">1 hour</button><button class="chip" data-snz="${r.id}|tomorrow">Tomorrow 9:00</button></div>`) + '</div>';
}

function render() {
  if (!loaded) { root.innerHTML = skeleton(3); return; }
  if (draft) return;
  const now = Date.now(), g = groups(items, now);
  const permCard = perm === 'unavailable' ? '<div class="notice">Notifications work in the Android app. In a browser, reminders are saved but will not ring.</div>'
    : perm !== 'granted' ? '<div class="card"><h2>Allow notifications</h2><p class="m">ORBIT needs permission to remind you when the app is closed.</p><div class="row"><button class="btn btn-primary" data-allow>Allow notifications</button></div></div>'
    : exact === false ? '<div class="card"><h2>Exact timing is off</h2><p class="m">Reminders may arrive a few minutes late. Allow "Alarms and reminders" for ORBIT to make them exact.</p><div class="row"><button class="btn btn-ghost" data-exact>Open setting</button></div></div>' : '';
  const withVoice = items.filter((r) => !r.done && r.voice_id).length;
  const voiceCard = voiceState && voiceState.ok ? (voiceState.exact === false ? '<div class="notice">Voice messages may play a few minutes late. Allow "Alarms and reminders" for ORBIT in Android settings for exact timing.</div>' : (withVoice ? `<p class="m voice-ok">Voice playback ready for ${voiceState.count} reminder${voiceState.count === 1 ? '' : 's'}.</p>` : '')) : voiceState ? `<p class="msg msg-error">Voice playback problem: ${esc(voiceState.reason)}</p>` : '';
  root.innerHTML =
    '<header class="screen-header row-between"><div><button class="link" data-back>\u2039 Home</button><h1>Reminders</h1></div><span data-sync></span></header>' + permCard +
    (note ? `<p class="msg msg-error">${esc(note)}</p>` : '') + voiceCard +
    `<div class="seg"><button class="${tab === 'upcoming' ? 'is-selected' : ''}" data-tab="upcoming">Upcoming</button><button class="${tab === 'history' ? 'is-selected' : ''}" data-tab="history">History</button></div>` +
    (tab === 'upcoming'
      ? (g.overdue.length ? `<h2 class="section-title">Overdue</h2>${g.overdue.map((r) => row(r, now)).join('')}` : '') +
        (g.upcoming.length ? `<h2 class="section-title">Upcoming</h2>${g.upcoming.map((r) => row(r, now)).join('')}` : (g.overdue.length ? '' : '<div class="empty"><strong>No reminders</strong>Tap + and choose Set reminder.</div>'))
      : (g.history.length ? g.history.map((r) => row(r, now)).join('') : '<div class="empty"><strong>No history yet</strong>Completed reminders appear here.</div>')) +
    (perm === 'granted' ? '<div class="row"><button class="btn btn-ghost" data-test>Send a test reminder in 10 seconds</button>' + (voiceState && voiceState.ok && voices.length ? '<button class="btn btn-ghost" data-test-voice>Test voice in 10 seconds</button>' : '') + '</div>' : '') +
    '<button class="fab" data-new aria-label="New reminder">+</button>';
  bindBadges(root);
  $('[data-back]', root).onclick = () => go('home');
  $('[data-new]', root).onclick = () => openEditor(blank());
  root.querySelectorAll('[data-play]').forEach((b) => { b.onclick = () => playVoice(b.dataset.play); });
  root.querySelectorAll('[data-tab]').forEach((b) => { b.onclick = () => { tab = b.dataset.tab; render(); }; });
  const by = (id) => items.find((x) => x.id === id);
  root.querySelectorAll('[data-edit]').forEach((b) => { b.onclick = () => { const r = by(b.dataset.edit), p = toParts(r.due_at); openEditor({ ...r, date: p.date, time: p.time }); }; });
  root.querySelectorAll('[data-rdone]').forEach((b) => { b.onclick = async () => { const r = by(b.dataset.rdone); await rRepo.save(complete(r, Date.now())); toast(r.repeat === 'none' ? 'Reminder done' : 'Done. Next one is scheduled.', 'Undo', () => rRepo.save(r)); }; });
  root.querySelectorAll('[data-snz]').forEach((b) => {
    b.onclick = async () => {
      const [id, how] = b.dataset.snz.split('|'), r = by(id), now2 = Date.now();
      if (how === 'tomorrow') { const d = new Date(now2 + 86400000); d.setHours(9, 0, 0, 0); await rRepo.save({ ...r, snoozed_until: d.toISOString() }); } else await rRepo.save(snooze(r, Number(how), now2));
      toast('Snoozed');
    };
  });
  const allow = $('[data-allow]', root); if (allow) allow.onclick = async () => { perm = await native.requestPermission(); await reconcile(); };
  const ex = $('[data-exact]', root); if (ex) ex.onclick = () => native.openExactSettings();
  const tv = $('[data-test-voice]', root);
  if (tv) tv.onclick = async () => { const v = voices[0], a = v && safeAudio(v.audio); if (!a) return toast('Record a voice note first.'); const r = await voiceNative.testVoice(voiceFileName(v), a, 10); toast(r.ok ? 'Voice test in 10 seconds. You can close the app.' : 'Could not start: ' + r.reason); };
  const test = $('[data-test]', root); if (test) test.onclick = async () => { const r = await native.sendTest(10); toast(r.ok ? 'Test reminder coming in 10 seconds. You can close the app.' : 'Could not send: ' + r.reason); };
}

function openEditor(d) {
  draft = { ...d };
  root.innerHTML =
    `<header class="screen-header row-between"><div><button class="link" data-close>\u2039 Reminders</button><h1>${d.id ? 'Edit reminder' : 'New reminder'}</h1></div><span data-sync></span></header><div class="stack">` +
    `<input class="input" data-f="title" maxlength="100" placeholder="Remind me to\u2026" value="${esc(d.title)}" aria-label="Title">` +
    `<textarea class="input short" data-f="note" maxlength="300" placeholder="Message (optional)" aria-label="Message">${esc(d.note)}</textarea>` +
    `<div class="row"><label class="field grow"><span>Date</span><input class="input" type="date" data-f="date" value="${esc(d.date)}"></label><label class="field grow"><span>Time</span><input class="input" type="time" data-f="time" value="${esc(d.time)}"></label></div>` +
    `<label class="field"><span>Voice message (optional)</span><select class="input" data-f="voice_id"><option value="">None</option>${voices.map((v) => `<option value="${v.id}" ${v.id === d.voice_id ? 'selected' : ''}>${esc(v.name)}</option>`).join('')}</select><small class="m">${voices.length ? 'Plays when you open the reminder.' : 'Record one in Voice notes first.'}</small></label>` +
    `<div><div class="m">Repeat</div><div class="chips wrap">${REPEATS.map((x) => `<button type="button" class="chip ${x === d.repeat ? 'is-selected' : ''}" data-rep="${x}">${REPEAT_LABEL[x]}</button>`).join('')}</div></div>` +
    '<p class="msg" role="alert" hidden></p>' +
    `<div class="row"><button class="btn btn-primary" data-save>Save</button>${d.id ? '<button class="btn btn-ghost" data-del>Delete</button>' : ''}</div></div>`;
  bindBadges(root);
  const msg = (t) => { const m = $('.msg', root); m.textContent = t; m.className = 'msg msg-error'; m.hidden = !t; };
  $('[data-close]', root).onclick = () => { draft = null; render(); };
  root.querySelectorAll('[data-rep]').forEach((b) => { b.onclick = () => { draft.repeat = b.dataset.rep; root.querySelectorAll('[data-rep]').forEach((x) => x.classList.toggle('is-selected', x === b)); }; });
  let busy = false;
  $('[data-save]', root).onclick = async () => {
    if (busy) return;
    root.querySelectorAll('[data-f]').forEach((i) => { draft[i.dataset.f] = i.value.trim(); });
    const problem = validate(draft);
    if (problem) return msg(problem);
    busy = true;
    const { date, time, ...rec } = draft;
    const base = { ...rec, due_at: fromParts(date, time), repeat: draft.repeat, voice_id: draft.voice_id || null, done: false, done_at: null, snoozed_until: null, last_done_at: rec.last_done_at || null };
    await rRepo.save(d.id ? reschedule({ ...base }, base.due_at) : base);
    draft = null; busy = false; await refresh();
    if (perm !== 'granted' && perm !== 'unavailable') toast('Allow notifications so this can ring');
  };
  const del = $('[data-del]', root);
  if (del) del.onclick = async () => { if (!(await confirmDialog('Delete this reminder?'))) return; await rRepo.remove(d.id); draft = null; await refresh(); };
}
