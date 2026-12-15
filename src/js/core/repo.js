import { db } from './idb.js';
import { syncNow } from './sync.js';
import * as session from '../features/auth/session.js';

export const uuid = () => (globalThis.crypto?.randomUUID
  ? crypto.randomUUID()
  : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => { const r = (Math.random() * 16) | 0; return (c === 'x' ? r : (r & 3) | 8).toString(16); }));

// Stores a row exactly as given (keeping its id and times) and queues it for sync. Used when restoring a backup.
export async function putRaw(table, rec) {
  await db().put(table, rec);
  await db().put('outbox', { id: table + ':' + rec.id, table, record_id: rec.id, payload: rec, ts: Date.now(), attempts: 0 });
  if (typeof document !== 'undefined') document.dispatchEvent(new CustomEvent('orbit:data', { detail: table }));
}

export function repo(table) {
  async function write(rec) {
    await db().put(table, rec);
    await db().put('outbox', { id: table + ':' + rec.id, table, record_id: rec.id, payload: rec, ts: Date.now(), attempts: 0 });
    if (typeof document !== 'undefined') document.dispatchEvent(new CustomEvent('orbit:data', { detail: table }));
    syncNow();
  }
  return {
    async list() { return (await db().getAll(table)).filter((r) => !r.deleted_at); },
    async save(rec) {
      const t = new Date().toISOString();
      const r = { ...rec, id: rec.id || uuid(), user_id: session.getSession()?.user?.id ?? null, created_at: rec.created_at || t, updated_at: t, deleted_at: null };
      await write(r);
      return r;
    },
    async remove(id) {
      const r = await db().get(table, id);
      if (r) { const t = new Date().toISOString(); await write({ ...r, deleted_at: t, updated_at: t }); }
    },
  };
}
