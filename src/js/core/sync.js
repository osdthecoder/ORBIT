// Offline-first sync: local writes go to an outbox (one entry per record, so repeated edits collapse),
// then are upserted to Supabase by record id (so retries can never create duplicates).
import { db } from './idb.js';
import { SUPABASE_URL, SUPABASE_ANON_KEY, isConfigured } from './config.js';
import { store } from './storage.js';
import * as session from '../features/auth/session.js';

export const TABLES = ['notes', 'tasks', 'events', 'goals', 'milestones', 'habits', 'habit_logs', 'motivations', 'trackers', 'tracker_entries', 'vault_meta', 'vault_items', 'reminders', 'voice_notes'];
let status = 'local';
let busy = false;
let timer = null;
let delay = 5000;
const listeners = new Set();

export const getStatus = () => status;
export function onStatus(fn) { listeners.add(fn); fn(status); return () => listeners.delete(fn); }
const setStatus = (s) => { status = s; listeners.forEach((f) => f(s)); };

function schedule() {
  clearTimeout(timer);
  timer = setTimeout(syncNow, delay);
  delay = Math.min(delay * 2, 300000);
}

const base = () => SUPABASE_URL.replace(/\/$/, '') + '/rest/v1/';
const headers = (extra = {}) => ({
  apikey: SUPABASE_ANON_KEY, Authorization: 'Bearer ' + session.getSession().access_token,
  'Content-Type': 'application/json', ...extra,
});

async function push() {
  let failed = false;
  const out = (await db().getAll('outbox')).sort((a, b) => a.ts - b.ts);
  for (const o of out) {
    const payload = { ...o.payload, user_id: session.getSession().user.id };
    const res = await fetch(base() + o.table + '?on_conflict=id', {
      method: 'POST', headers: headers({ Prefer: 'resolution=merge-duplicates,return=minimal' }), body: JSON.stringify(payload),
    });
    if (res.ok) await db().del('outbox', o.id);
    else { failed = true; await db().put('outbox', { ...o, attempts: (o.attempts || 0) + 1, error: res.status }); }
  }
  return failed;
}

async function pull() {
  let failed = false;
  for (const t of TABLES) {
    let since = store.get('pull.' + t, '1970-01-01T00:00:00Z');
    for (;;) {
      const res = await fetch(`${base()}${t}?select=*&updated_at=gt.${encodeURIComponent(since)}&order=updated_at.asc&limit=500`, { headers: headers() });
      if (!res.ok) { failed = true; break; }
      const rows = await res.json();
      for (const r of rows) {
        const local = await db().get(t, r.id);
        const pending = (await db().get('outbox', t + ':' + r.id)) != null;
        if (!pending && (!local || Date.parse(local.updated_at) < Date.parse(r.updated_at))) await db().put(t, r);
      }
      if (rows.length) since = rows[rows.length - 1].updated_at;
      store.set('pull.' + t, since);
      if (rows.length < 500) break;
    }
  }
  return failed;
}

export async function syncNow() {
  if (busy) return;
  const s = session.getSession();
  if (!isConfigured() || !s) return setStatus('local');
  busy = true;
  try {
    const st = await session.restore();
    if (st === 'offline') throw new Error('offline');
    if (st === 'signed-out') return setStatus('failed');
    const f1 = await push();
    const f2 = await pull();
    const left = await db().getAll('outbox');
    if (f1 || f2 || left.some((o) => o.error)) { setStatus('failed'); schedule(); }
    else { setStatus(left.length ? 'pending' : 'synced'); delay = 5000; }
  } catch {
    setStatus('pending');
    schedule();
  } finally { busy = false; }
}

export const pendingCount = async () => (await db().getAll('outbox')).length;

export function startSync() {
  syncNow();
  if (typeof window !== 'undefined') {
    window.addEventListener('online', () => { delay = 5000; syncNow(); });
    setInterval(syncNow, 60000);
  }
}
