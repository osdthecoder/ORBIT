import { addDays, localDay } from '../../core/dates.js';
import { scheduledOn } from '../habits/logic.js';
import { progress } from '../goals/logic.js';

export const daysFor = (range) => (range === 'month' ? 28 : 7);

// Tasks completed per day over the last `days` days (zero-filled). Uses the recorded completion time, else the last edit.
export function tasksByDay(tasks, end, days) {
  const counts = new Map();
  for (const t of tasks) if (t.done) { const d = localDay(t.completed_at || t.updated_at); counts.set(d, (counts.get(d) || 0) + 1); }
  return Array.from({ length: days }, (_, i) => { const date = addDays(end, i - (days - 1)); return { date, value: counts.get(date) || 0 }; });
}

export function bucket(series, size) {
  const out = [];
  for (let i = 0; i < series.length; i += size) out.push({ date: series[i].date, value: series.slice(i, i + size).reduce((s, d) => s + d.value, 0) });
  return out;
}

// Share of scheduled days (inside the range, after the habit started) that were completed. null if nothing was due.
export function habitConsistency(h, logs, from, to) {
  const done = new Set(logs.filter((l) => l.habit_id === h.id && l.done).map((l) => l.date));
  let due = 0, hit = 0;
  for (let d = from > h.start_date ? from : h.start_date; d <= to; d = addDays(d, 1)) {
    if (!scheduledOn(h, d)) continue;
    due++;
    if (done.has(d)) hit++;
  }
  return due ? { due, hit, pct: Math.round((100 * hit) / due) } : null;
}

export function summarize({ tasks, habits, logs, goals, milestones, entries }, end, days) {
  const from = addDays(end, -(days - 1));
  const series = tasksByDay(tasks, end, days);
  const hab = habits.filter((h) => h.status === 'active').map((h) => ({ h, c: habitConsistency(h, logs, from, end) })).filter((x) => x.c);
  const active = goals.filter((g) => g.status === 'active').map((g) => ({ g, pct: progress(g, milestones, tasks) }));
  const trackerDays = new Set(entries.filter((e) => !e.deleted_at && e.value > 0 && e.date >= from && e.date <= end).map((e) => e.date)).size;
  const totalDue = hab.reduce((s, x) => s + x.c.due, 0), totalHit = hab.reduce((s, x) => s + x.c.hit, 0);
  return {
    from, series,
    tasksDone: series.reduce((s, d) => s + d.value, 0),
    habits: hab,
    habitPct: totalDue ? Math.round((100 * totalHit) / totalDue) : null,
    goals: active,
    goalAvg: active.length ? Math.round(active.reduce((s, x) => s + x.pct, 0) / active.length) : null,
    trackerDays,
  };
}
