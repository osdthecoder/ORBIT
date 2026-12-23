// Task ordering and history. Pure functions.
import { localDay, addDays, parse } from '../../core/dates.js';

const PRI = ['low', 'medium', 'high'];
export const SORTS = { due: 'Due date', order: 'My order' };

export function sortTasks(items, mode) {
  const byDue = (a, b) => (a.done - b.done) || (a.due_date || '9999').localeCompare(b.due_date || '9999') || PRI.indexOf(b.priority) - PRI.indexOf(a.priority);
  const byOrder = (a, b) => (a.done - b.done) || ((a.position || 0) - (b.position || 0)) || String(b.created_at || '').localeCompare(String(a.created_at || ''));
  return [...items].sort(mode === 'order' ? byOrder : byDue);
}

// A position that puts a new task at the top of "My order".
export const topPosition = (items) => Math.min(0, ...items.map((t) => t.position || 0)) - 1;

// Put the shown tasks in a new order while every hidden task keeps its slot. Returns all ids in the final order.
export function applyVisibleOrder(allIds, visibleOld, visibleNew) {
  const set = new Set(visibleOld); const queue = [...visibleNew];
  return allIds.map((id) => (set.has(id) ? queue.shift() : id));
}
export const swapId = (ids, id, dir) => { const i = ids.indexOf(id), j = i + dir; if (i < 0 || j < 0 || j >= ids.length) return ids; const o = [...ids]; [o[i], o[j]] = [o[j], o[i]]; return o; };
// Only tasks whose position really changes need saving.
export const positionChanges = (tasks, orderedIds) => orderedIds.map((id, i) => ({ id, position: i + 1 })).filter((p) => (tasks.find((t) => t.id === p.id) || {}).position !== p.position);

// History: finished tasks grouped by the day they were finished.
export const doneDay = (t) => localDay(t.completed_at || t.updated_at);
export function groupByDay(done, today) {
  const label = (d) => (d === today ? 'Today' : d === addDays(today, -1) ? 'Yesterday' : parse(d).toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' }));
  const groups = new Map();
  for (const t of [...done].sort((a, b) => String(b.completed_at || b.updated_at).localeCompare(String(a.completed_at || a.updated_at)))) { const d = doneDay(t); if (!groups.has(d)) groups.set(d, []); groups.get(d).push(t); }
  return [...groups].map(([day, tasks]) => ({ day, label: label(day), tasks }));
}
export function historyStats(done, today) {
  const n = (days) => done.filter((t) => doneDay(t) > addDays(today, -days)).length;
  return { week: n(7), month: n(30), total: done.length };
}
export const timesDone = (t, all) => all.filter((x) => x.source_id === t.id && x.done).length;
