import { addDays, parse } from '../../core/dates.js';

export const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']; // index = Date.getDay()
export const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];
export const scheduledOn = (h, day) => h.days.includes(parse(day).getDay());
const doneDays = (h, logs) => new Set(logs.filter((l) => l.habit_id === h.id && l.done && l.date >= h.start_date).map((l) => l.date));

// Total completed days since the habit started. A missed day never resets this.
export const completions = (h, logs) => doneDays(h, logs).size;

// Streak = consecutive scheduled days done. Rest days are skipped; today does not break a streak until it has passed.
export function streaks(h, logs, today) {
  const done = doneDays(h, logs);
  let longest = 0, run = 0, current = 0;
  for (let d = h.start_date; d <= today; d = addDays(d, 1)) {
    if (!scheduledOn(h, d)) continue;
    if (done.has(d)) { run++; longest = Math.max(longest, run); } else if (d !== today) run = 0;
  }
  for (let d = today; d >= h.start_date; d = addDays(d, -1)) {
    if (!scheduledOn(h, d)) continue;
    if (done.has(d)) current++; else if (d !== today) break;
  }
  return { current, longest };
}

// "Never miss twice": yesterday was a scheduled miss and today is scheduled and still open.
export function missedYesterday(h, logs, today) {
  const y = addDays(today, -1);
  if (y < h.start_date || !scheduledOn(h, y) || !scheduledOn(h, today)) return false;
  const done = doneDays(h, logs);
  return !done.has(y) && !done.has(today);
}

export function stageOf(n, target) {
  if (n >= 66) return 'Automatic zone: this habit is likely part of you now.';
  if (n >= 21) return n >= target ? '21 days done. Keep going toward 66 for a habit that runs on autopilot.' : 'First milestone passed. Keep going.';
  if (n >= 7) return 'One week in. The hardest part is behind you.';
  return n === 0 ? 'Day one is a vote for who you want to become.' : 'Good start. Keep the chain light and never miss twice.';
}

export function weekStrip(h, logs, today) {
  const done = doneDays(h, logs);
  return Array.from({ length: 7 }, (_, i) => {
    const date = addDays(today, i - 6);
    return { date, day: parse(date).getDay(), scheduled: scheduledOn(h, date), done: done.has(date), editable: date >= h.start_date };
  });
}

export function todaySummary(habits, logs, today) {
  const due = habits.filter((h) => h.status === 'active' && h.start_date <= today && scheduledOn(h, today));
  const done = due.filter((h) => logs.some((l) => l.habit_id === h.id && l.date === today && l.done));
  return { due: due.length, done: done.length };
}
