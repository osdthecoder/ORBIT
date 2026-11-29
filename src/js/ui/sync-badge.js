import { onStatus } from '../core/sync.js';

const LABEL = { synced: 'Synced', pending: 'Pending', failed: 'Failed', local: 'Local only' };

export function bindBadges(root) {
  root.querySelectorAll('[data-sync]').forEach((el) => {
    let off = null;
    off = onStatus((s) => {
      if (!el.isConnected) return off && off();
      el.className = 'sync sync-' + (s === 'local' ? 'pending' : s);
      el.textContent = LABEL[s];
    });
  });
}
