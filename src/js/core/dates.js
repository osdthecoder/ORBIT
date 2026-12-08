// Calendar-date helpers working on 'YYYY-MM-DD' strings in the phone's local time.
const pad = (n) => String(n).padStart(2, '0');
export const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parse = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
export const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return ymd(d); };
export const addMonths = (s, n) => { const d = parse(s); d.setDate(1); d.setMonth(d.getMonth() + n); return ymd(d); };
export const weekStart = (s) => addDays(s, -((parse(s).getDay() + 6) % 7)); // Monday
export const daysBetween = (a, b) => Math.round((parse(b) - parse(a)) / 86400000);
export const monthGrid = (s) => { const f = ymd(new Date(parse(s).getFullYear(), parse(s).getMonth(), 1)); const st = weekStart(f); return Array.from({ length: 42 }, (_, i) => addDays(st, i)); };
export const localDay = (iso) => ymd(new Date(iso)); // calendar day of a timestamp, in the phone's local time
