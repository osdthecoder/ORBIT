// One place that finishes a task, so completion is always recorded the same way.
import { today } from '../../core/dom.js';
import { nextDue, isRecurring } from './recurrence.js';

export const withDone = (t, done) => ({ ...t, done, completed_at: done ? new Date().toISOString() : null });

// Finishing a repeating task keeps it open for its next date; the finished one is saved as a done copy (its history).
export function planRecurring(t, todayYmd) {
  const { id, created_at, updated_at, ...rest } = t;
  return {
    next: { ...t, due_date: nextDue(t.due_date, t.repeat, todayYmd), subtasks: (t.subtasks || []).map((s) => ({ ...s, done: false })), done: false, completed_at: null },
    history: { ...rest, done: true, completed_at: new Date().toISOString(), repeat: 'none', source_id: t.id, position: 0 },
  };
}

// Returns { recurring, undo }. undo puts everything back exactly as it was.
export async function completeTask(taskRepo, t, todayYmd = today()) {
  if (isRecurring(t) && !t.done) {
    const { next, history } = planRecurring(t, todayYmd);
    const h = await taskRepo.save(history);
    await taskRepo.save(next);
    return { recurring: true, undo: async () => { await taskRepo.remove(h.id); await taskRepo.save(t); } };
  }
  await taskRepo.save(withDone(t, !t.done));
  return { recurring: false, undo: () => taskRepo.save(t) };
}
export const toggleDone = completeTask;
