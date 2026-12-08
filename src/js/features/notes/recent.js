import { store } from '../../core/storage.js';

const KEY = 'recent.notes';
const MAX = 12;
export const recentIds = () => { const v = store.get(KEY, []); return Array.isArray(v) ? v : []; };
export function touchNote(id) {
  if (!id) return;
  store.set(KEY, [id, ...recentIds().filter((x) => x !== id)].slice(0, MAX));
}
// Notes in the order they were opened; notes never opened follow by last edit.
export function sortRecent(notes, ids) {
  const rank = new Map(ids.map((id, i) => [id, i]));
  return [...notes].sort((a, b) => (rank.has(a.id) ? rank.get(a.id) : 99) - (rank.has(b.id) ? rank.get(b.id) : 99) || b.updated_at.localeCompare(a.updated_at));
}
