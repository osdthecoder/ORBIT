// Reminder rules: when it fires next, snooze, done, history. Pure functions, no DOM and no Android code.
import { ymd } from '../../core/dates.js';
import { safeAudio } from '../voice/audio.js';

export const REPEATS = ['none', 'daily', 'weekly', 'monthly'];
export const REPEAT_LABEL = { none: 'Once', daily: 'Every day', weekly: 'Every week', monthly: 'Every month' };
const pad = (n) => String(n).padStart(2, '0');

export const toParts = (iso) => { const d = new Date(iso); return { date: ymd(d), time: `${pad(d.getHours())}:${pad(d.getMinutes())}` }; };
export const fromParts = (date, time) => new Date(`${date}T${time || '09:00'}`).toISOString();

// Same day-of-month as the start, clamped for short months (31st -> 28th, 29th, 30th).
function addMonthsClamped(start, n) {
  const d = new Date(start.getFullYear(), start.getMonth() + n, 1, start.getHours(), start.getMinutes());
  const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  d.setDate(Math.min(start.getDate(), last));
  return d;
}

// The first time on or after `nowMs` this reminder is due (for one-time reminders: its own time).
export function nextOccurrence(dueIso, repeat, nowMs) {
  const start = new Date(dueIso);
  if (repeat === 'none' || start.getTime() > nowMs) return start;
  if (repeat === 'monthly') { for (let n = 1; n < 2400; n++) { const d = addMonthsClamped(start, n); if (d.getTime() > nowMs) return d; } return start; }
  const step = repeat === 'weekly' ? 7 : 1, d = new Date(start);
  const k = Math.max(1, Math.ceil((nowMs - start.getTime()) / (step * 86400000)));
  d.setDate(d.getDate() + k * step);
  while (d.getTime() <= nowMs) d.setDate(d.getDate() + step);
  return d;
}

export const notifId = (id) => { let h = 7; for (const c of id) h = (Math.imul(h, 31) + c.charCodeAt(0)) | 0; return (Math.abs(h) % 2147483646) + 1; };

export function fireAt(r, nowMs) {
  if (r.snoozed_until && Date.parse(r.snoozed_until) > nowMs) return new Date(r.snoozed_until);
  return nextOccurrence(r.due_at, r.repeat, nowMs);
}

export const isActive = (r) => !r.done && !r.deleted_at;

// 'overdue' = a one-time reminder whose time has passed and is not done.
export function statusOf(r, nowMs) {
  if (r.done) return 'done';
  if (r.snoozed_until && Date.parse(r.snoozed_until) > nowMs) return 'snoozed';
  return r.repeat === 'none' && Date.parse(r.due_at) <= nowMs ? 'overdue' : 'upcoming';
}

export function groups(list, nowMs) {
  const act = list.filter(isActive);
  const by = (a, b) => fireAt(a, nowMs) - fireAt(b, nowMs);
  return {
    overdue: act.filter((r) => statusOf(r, nowMs) === 'overdue').sort((a, b) => Date.parse(a.due_at) - Date.parse(b.due_at)),
    upcoming: act.filter((r) => statusOf(r, nowMs) !== 'overdue').sort(by),
    history: list.filter((r) => r.done).sort((a, b) => (b.done_at || '').localeCompare(a.done_at || '')),
  };
}

export function complete(r, nowMs) {
  const stamp = new Date(nowMs).toISOString();
  if (r.repeat === 'none') return { ...r, done: true, done_at: stamp, snoozed_until: null };
  // Done early (before this occurrence fired)? Skip it and move to the one after. Done late? Next one after now.
  const after = Math.max(nowMs, Date.parse(r.due_at));
  return { ...r, due_at: nextOccurrence(r.due_at, r.repeat, after).toISOString(), last_done_at: stamp, snoozed_until: null };
}
export const snooze = (r, minutes, nowMs) => ({ ...r, snoozed_until: new Date(nowMs + minutes * 60000).toISOString() });
export const reschedule = (r, dueIso) => ({ ...r, due_at: dueIso, snoozed_until: null, done: false, done_at: null });

// The phone-side notifications for the current reminders. Always in the future; repeating ones carry their interval.
export function planSchedule(list, nowMs) {
  return list.filter(isActive).map((r) => ({ r, at: fireAt(r, nowMs) })).filter((x) => x.at.getTime() > nowMs).map(({ r, at }) => {
    const snoozed = r.snoozed_until && Date.parse(r.snoozed_until) > nowMs;
    const n = { id: notifId(r.id), title: r.title || 'Reminder', body: r.note || 'Tap to open ORBIT', at, extra: { rid: r.id }, repeat: snoozed ? 'none' : r.repeat };
    return n;
  });
}

export function validate(d) {
  if (!d.title.trim()) return 'Add a title.';
  if (!d.date) return 'Choose a date.';
  if (!d.time) return 'Choose a time.';
  return '';
}

// ---- Voice playback (runs on the phone even when the app is closed) ----
const EXT = { webm: 'webm', ogg: 'ogg', mpeg: 'mp3', mp3: 'mp3', mp4: 'm4a', 'x-m4a': 'm4a', m4a: 'm4a', aac: 'm4a', wav: 'wav', 'x-wav': 'wav', wave: 'wav', '3gpp': '3gp', amr: 'amr', opus: 'ogg' };
export const extFor = (mime) => EXT[String(mime || '').replace(/^audio\//, '').split(';')[0]] || 'bin';
// A new file name whenever the recording changes, so a replaced recording is never played from an old file.
export const voiceFileName = (v) => `${String(v.id).replace(/[^A-Za-z0-9-]/g, '')}-${Date.parse(v.updated_at) || 0}.${extFor(v.mime)}`;

// Which reminders should also play a voice message, and the files those need.
export function planVoiceAlarms(list, voices, nowMs) {
  const byId = new Map(voices.map((v) => [v.id, v]));
  const alarms = [], files = {};
  for (const n of planSchedule(list, nowMs)) {
    const r = list.find((x) => x.id === n.extra.rid), v = r && r.voice_id && byId.get(r.voice_id);
    const audio = v && !v.deleted_at && safeAudio(v.audio);
    if (!audio) continue;
    const file = voiceFileName(v);
    files[file] = audio;
    alarms.push({ id: r.id, at: n.at.getTime(), file, title: r.title || 'Reminder', repeat: n.repeat, day: new Date(r.due_at).getDate() });
  }
  return { alarms, files };
}
