import { addDays } from '../../core/dates.js';

const r2 = (n) => Math.round(n * 100) / 100;

// Cleans typed numbers: finite, not negative, at most 2 decimals, capped. Returns null if unusable.
export const clean = (v) => { const n = Number(String(v).replace(',', '.')); return String(v).trim() !== '' && Number.isFinite(n) ? Math.min(1e6, Math.max(0, r2(n))) : null; };

export const valueOn = (entries, id, date) => entries.filter((e) => e.tracker_id === id && e.date === date && !e.deleted_at).reduce((s, e) => s + e.value, 0);

// The last `days` days ending on `end`, with zeros for days without entries.
export const series = (entries, id, end, days) => Array.from({ length: days }, (_, i) => {
  const date = addDays(end, i - (days - 1));
  return { date, value: valueOn(entries, id, date) };
});

export function stats(tr, entries, today) {
  const week = series(entries, tr.id, today, 7);
  const total = r2(week.reduce((s, d) => s + d.value, 0));
  const month = today.slice(0, 7);
  const monthTotal = r2(entries.filter((e) => e.tracker_id === tr.id && !e.deleted_at && e.date.startsWith(month) && e.date <= today).reduce((s, e) => s + e.value, 0));
  const todayV = week[6].value;
  let streak = 0;
  for (let i = 0, d = today; i < 400; i++, d = addDays(d, -1)) {
    if (valueOn(entries, tr.id, d) > 0) streak++; else if (d !== today) break;
  }
  return { week, today: todayV, weekTotal: total, weekAvg: r2(total / 7), best: Math.max(0, ...week.map((d) => d.value)), monthTotal, streak, pct: tr.target > 0 ? Math.min(100, Math.round((100 * todayV) / tr.target)) : null };
}

export const fmtValue = (tr, v) => (tr.kind === 'check' ? (v > 0 ? 'Done' : 'Not yet') : `${v}${tr.unit ? ' ' + tr.unit : ''}`);
