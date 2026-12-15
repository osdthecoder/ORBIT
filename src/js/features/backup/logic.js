// Backup file rules: what goes in, what is accepted back, and how it merges. Pure functions, no DOM.
export const TABLES = ['notes', 'tasks', 'events', 'goals', 'milestones', 'habits', 'habit_logs', 'motivations', 'trackers', 'tracker_entries', 'vault_meta', 'vault_items', 'reminders', 'voice_notes'];
export const FORMAT = 1;
export const MAX_FILE_BYTES = 25 * 1024 * 1024;
export const MAX_ROWS_PER_TABLE = 20000;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// `data` = { table: [rows] } as read from this phone. Deleted rows are left out; the vault stays encrypted.
export function buildBackup(data, now = new Date()) {
  const tables = {};
  for (const t of TABLES) tables[t] = (data[t] || []).filter((r) => !r.deleted_at);
  return { app: 'OBSYRA ORBIT', format: FORMAT, exported_at: now.toISOString(), counts: Object.fromEntries(TABLES.map((t) => [t, tables[t].length])), tables };
}

export const backupFileName = (now = new Date()) => `orbit-backup-${now.toISOString().slice(0, 10)}.json`;

// Returns { ok:true, backup } or { ok:false, error }. Nothing from a bad file is ever written.
export function parseBackup(text) {
  if (typeof text !== 'string' || text.length === 0) return { ok: false, error: 'The file is empty.' };
  if (text.length > MAX_FILE_BYTES) return { ok: false, error: 'That file is too large to be an ORBIT backup.' };
  let b;
  try { b = JSON.parse(text); } catch { return { ok: false, error: 'That is not a valid backup file.' }; }
  if (!b || b.app !== 'OBSYRA ORBIT') return { ok: false, error: 'That file is not an ORBIT backup.' };
  if (b.format !== FORMAT) return { ok: false, error: 'This backup was made by a different version of ORBIT.' };
  if (!b.tables || typeof b.tables !== 'object' || Array.isArray(b.tables)) return { ok: false, error: 'The backup has no data.' };
  const clean = {};
  for (const [t, rows] of Object.entries(b.tables)) {
    if (!TABLES.includes(t)) return { ok: false, error: `The backup contains an unknown section (${String(t).slice(0, 30)}).` };
    if (!Array.isArray(rows)) return { ok: false, error: `The section ${t} is damaged.` };
    if (rows.length > MAX_ROWS_PER_TABLE) return { ok: false, error: `The section ${t} is too large.` };
    for (const r of rows) {
      if (!r || typeof r !== 'object' || !UUID.test(r.id || '') || Number.isNaN(Date.parse(r.updated_at))) return { ok: false, error: `The section ${t} contains a damaged item.` };
    }
    clean[t] = rows.filter((r) => !r.deleted_at);
  }
  return { ok: true, backup: { ...b, tables: clean } };
}

// For one table: which incoming rows to add, which replace older local rows, which to leave alone.
export function mergePlan(local, incoming) {
  const byId = new Map(local.map((r) => [r.id, r]));
  const add = [], update = [];
  let skip = 0;
  for (const r of incoming) {
    const l = byId.get(r.id);
    if (!l) add.push(r);
    else if (l.deleted_at || Date.parse(r.updated_at) > Date.parse(l.updated_at)) update.push(r);
    else skip++;
  }
  return { add, update, skip };
}

export const summary = (counts) => Object.entries(counts).filter(([, n]) => n > 0).map(([t, n]) => `${n} ${t.replace('_', ' ')}`).join(', ') || 'nothing';
