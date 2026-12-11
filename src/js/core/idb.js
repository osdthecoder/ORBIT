// IndexedDB wrapper. Stores: notes, tasks, outbox. A test backend can replace it via setBackend().
const STORES = ['notes', 'tasks', 'events', 'goals', 'milestones', 'habits', 'habit_logs', 'motivations', 'trackers', 'tracker_entries', 'vault_meta', 'vault_items', 'reminders', 'voice_notes', 'outbox'];
let backend = null;
let dbp = null;

function open() {
  return new Promise((resolve, reject) => {
    const r = indexedDB.open('orbit', 8);
    r.onupgradeneeded = () => {
      for (const s of STORES) if (!r.result.objectStoreNames.contains(s)) r.result.createObjectStore(s, { keyPath: 'id' });
    };
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}

async function run(store, mode, fn) {
  dbp ||= open();
  const d = await dbp;
  return new Promise((resolve, reject) => {
    const t = d.transaction(store, mode);
    const req = fn(t.objectStore(store));
    t.oncomplete = () => resolve(req?.result);
    t.onerror = t.onabort = () => reject(t.error);
  });
}

const idb = {
  getAll: (s) => run(s, 'readonly', (o) => o.getAll()),
  get: (s, id) => run(s, 'readonly', (o) => o.get(id)),
  put: (s, v) => run(s, 'readwrite', (o) => o.put(v)),
  del: (s, id) => run(s, 'readwrite', (o) => o.delete(id)),
  clear: (s) => run(s, 'readwrite', (o) => o.clear()),
};

export const db = () => backend || idb;
export const setBackend = (b) => { backend = b; };
export const clearLocal = async () => { for (const s of STORES) await db().clear(s); };
