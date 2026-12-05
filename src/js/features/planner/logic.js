import { addDays } from '../../core/dates.js';

export const eventEnd = (e) => e.end_date || e.start_date;

export const eventsOn = (events, day) => events
  .filter((e) => e.start_date <= day && day <= eventEnd(e))
  .sort((a, b) => (a.start_time || '').localeCompare(b.start_time || '') || a.title.localeCompare(b.title));

export const tasksDueOn = (tasks, day) => tasks.filter((t) => t.due_date === day).sort((a, b) => a.done - b.done);

export function validateEvent(d) {
  if (!d.title.trim()) return 'Add a title.';
  if (!d.start_date) return 'Choose a start date.';
  const end = d.end_date || d.start_date;
  if (end < d.start_date) return 'The end date cannot be before the start date.';
  if (d.end_time && !d.start_time) return 'Add a start time as well.';
  if (d.start_time && d.end_time && end === d.start_date && d.end_time < d.start_time) return 'The end time cannot be before the start time.';
  return '';
}

// Returns a message when saving would create a duplicate, otherwise ''.
export function duplicateOf(events, d) {
  const others = events.filter((e) => e.id !== d.id);
  if (d.task_id && others.some((e) => e.task_id === d.task_id)) return 'This task is already scheduled. Edit that event instead.';
  const same = others.some((e) => e.title.trim().toLowerCase() === d.title.trim().toLowerCase() && e.start_date === d.start_date && (e.start_time || '') === (d.start_time || ''));
  return same ? 'An identical event already exists at that time.' : '';
}

// Pending deadlines and upcoming events from `from` for `days` days, soonest first.
export function upcoming(tasks, events, from, days = 14, limit = 6) {
  const to = addDays(from, days);
  const items = [
    ...tasks.filter((t) => !t.done && t.due_date && t.due_date >= from && t.due_date <= to).map((t) => ({ kind: 'task', date: t.due_date, title: t.title })),
    ...events.filter((e) => e.start_date >= from && e.start_date <= to).map((e) => ({ kind: 'event', date: e.start_date, title: e.title, time: e.start_time })),
  ];
  return items.sort((a, b) => a.date.localeCompare(b.date) || (a.time || '').localeCompare(b.time || '')).slice(0, limit);
}
