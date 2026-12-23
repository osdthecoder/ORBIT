import { daysBetween } from '../../core/dates.js';

const clamp = (n) => Math.max(0, Math.min(100, Math.round(Number(n) || 0)));

// Live progress: manual value, or milestones plus linked tasks done / total.
export function liveProgress(goal, milestones, tasks) {
  if (goal.progress_mode === 'manual') return clamp(goal.manual_progress);
  const ms = milestones.filter((m) => m.goal_id === goal.id);
  const ts = tasks.filter((t) => t.goal_id === goal.id && (!t.repeat || t.repeat === 'none') && !t.source_id);
  const total = ms.length + ts.length;
  return total ? clamp((100 * (ms.filter((m) => m.done).length + ts.filter((t) => t.done).length)) / total) : 0;
}

// Completed and archived goals keep the progress they had when they were closed.
export function progress(goal, milestones, tasks) {
  if (goal.status !== 'active' && goal.progress_snapshot != null) return goal.progress_snapshot;
  return liveProgress(goal, milestones, tasks);
}

// 'completed' | 'archived' | 'overdue' | 'behind' | 'ontrack'
export function health(goal, pct, today) {
  if (goal.status === 'completed') return 'completed';
  if (goal.status === 'archived') return 'archived';
  if (goal.target_date && goal.target_date < today) return 'overdue';
  if (goal.start_date && goal.target_date && goal.target_date > goal.start_date) {
    const elapsed = daysBetween(goal.start_date, today);
    const expected = clamp((100 * elapsed) / daysBetween(goal.start_date, goal.target_date));
    if (elapsed > 0 && pct < expected - 25) return 'behind';
  }
  return 'ontrack';
}

export const HEALTH_LABEL = { completed: 'Completed', archived: 'Archived', overdue: 'Overdue', behind: 'Behind schedule', ontrack: 'On track' };
