// Repeating tasks: when the next one is due. Pure functions on 'YYYY-MM-DD' dates.
import { addDays, parse, ymd } from '../../core/dates.js';

export const REPEATS = ['none', 'daily', 'weekdays', 'weekly', 'monthly'];
export const REPEAT_LABEL = { none: 'Once', daily: 'Every day', weekdays: 'Weekdays', weekly: 'Every week', monthly: 'Every month' };
export const isRecurring = (t) => !!t.repeat && t.repeat !== 'none';

const monthly = (start, after) => {
  const s = parse(start), day = s.getDate();
  for (let n = 1; n < 1200; n++) {
    const d = new Date(s.getFullYear(), s.getMonth() + n, 1);
    d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()));
    if (ymd(d) > after) return ymd(d);
  }
  return after;
};

// The next due date. Done early: the one after this due date. Done late: the next one after today (no backlog).
export function nextDue(due, repeat, today) {
  const start = due || today, after = due && due > today ? due : today;
  if (repeat === 'daily') return addDays(after, 1);
  if (repeat === 'weekdays') { let d = addDays(after, 1); while ([0, 6].includes(parse(d).getDay())) d = addDays(d, 1); return d; }
  if (repeat === 'weekly') { let d = start; for (let i = 0; i < 2000 && d <= after; i++) d = addDays(d, 7); return d; }
  if (repeat === 'monthly') return monthly(start, after);
  return due || null;
}
