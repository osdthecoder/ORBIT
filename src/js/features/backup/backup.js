import { $, esc } from '../../core/dom.js';
import { db } from '../../core/idb.js';
import { putRaw } from '../../core/repo.js';
import { syncNow, pendingCount, getStatus, onStatus } from '../../core/sync.js';
import { confirmDialog } from '../../ui/confirm.js';
import { TABLES, buildBackup, backupFileName, parseBackup, mergePlan, summary, MAX_FILE_BYTES } from './logic.js';
import { shareFile } from './files.js';

const LABEL = { synced: 'Everything is synced.', pending: 'Changes are waiting to sync.', failed: 'Some changes could not sync yet. ORBIT keeps retrying.', local: 'Not signed in: your data stays on this phone.' };

export function mountBackup(root) {
  let msg = '', kind = 'info';
  const say = (t, k = 'info') => { msg = t; kind = k; draw(); };
  const status = async () => ({ s: getStatus(), n: await pendingCount() });

  async function draw() {
    const { s, n } = await status();
    root.innerHTML =
      '<div class="card"><h2>Your data</h2>' +
      `<p class="m">Sync: <b>${esc(LABEL[s] || '')}</b>${n ? ` ${n} change${n === 1 ? '' : 's'} waiting.` : ''}</p><div class="row"><button class="btn btn-ghost" data-sync>Sync now</button></div>` +
      '<p class="m" style="margin-top:16px">A backup is one file with all your notes, tasks, goals, habits, voice notes and the encrypted vault. Keep it somewhere safe (it includes your private text and pictures).</p>' +
      '<div class="row"><button class="btn btn-primary" data-export>Export backup</button><button class="btn btn-ghost" data-import>Restore from backup</button></div><input type="file" accept="application/json,.json" data-file hidden>' +
      `<p class="msg ${msg ? 'msg-' + kind : ''}" role="status" ${msg ? '' : 'hidden'}>${esc(msg)}</p></div>`;
    $('[data-sync]', root).onclick = async () => { say('Syncing\u2026'); await syncNow(); say(''); };
    $('[data-export]', root).onclick = doExport;
    const file = $('[data-file]', root);
    $('[data-import]', root).onclick = () => file.click();
    file.onchange = () => doImport(file.files[0]);
  }

  async function doExport() {
    try {
      const data = {};
      for (const t of TABLES) data[t] = await db().getAll(t);
      const b = buildBackup(data);
      const how = await shareFile(backupFileName(), JSON.stringify(b));
      say(how === 'shared' ? 'Backup ready. Choose where to save it.' : 'Backup downloaded.', 'info');
    } catch (e) { say('Could not make the backup: ' + (e.message || e), 'error'); }
  }

  async function doImport(f) {
    if (!f) return;
    if (f.size > MAX_FILE_BYTES) return say('That file is too large to be an ORBIT backup.', 'error');
    const parsed = parseBackup(await f.text());
    if (!parsed.ok) return say(parsed.error, 'error');
    const counts = Object.fromEntries(Object.entries(parsed.backup.tables).map(([t, r]) => [t, r.length]));
    if (!(await confirmDialog(`Restore ${summary(counts)} from this backup? Items already on this phone are kept; only missing or older ones are added or updated.`, 'Restore'))) return;
    let added = 0, updated = 0, skipped = 0;
    for (const [t, rows] of Object.entries(parsed.backup.tables)) {
      const plan = mergePlan(await db().getAll(t), rows);
      for (const r of [...plan.add, ...plan.update]) await putRaw(t, r);
      added += plan.add.length; updated += plan.update.length; skipped += plan.skip;
    }
    say(`Restored: ${added} added, ${updated} updated, ${skipped} already up to date.`, 'info');
    syncNow();
  }

  onStatus(() => { if (root.isConnected !== false) draw(); });
  draw();
}
