import { esc, today } from '../../core/dom.js';
import { parse } from '../../core/dates.js';
import { repo } from '../../core/repo.js';
import { onStatus } from '../../core/sync.js';
import { bindBadges } from '../../ui/sync-badge.js';
import { skeleton } from '../../ui/skeleton.js';
import { health, HEALTH_LABEL } from '../goals/logic.js';
import { daysFor, bucket, summarize } from './logic.js';

const R = { tasks: repo('tasks'), habits: repo('habits'), logs: repo('habit_logs'), goals: repo('goals'), milestones: repo('milestones'), entries: repo('tracker_entries') };
const DAY = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
let root, range = 'week', data = null, shown = false;

export async function mountInsights(el) {
  root = el;
  render();
  onStatus((s) => { if (s === 'synced') refresh(); });
  document.addEventListener('orbit:data', refresh);
  document.addEventListener('orbit:reset', () => { shown = false; refresh(); });
  await refresh();
}

async function refresh() {
  const [tasks, habits, logs, goals, milestones, entries] = await Promise.all(Object.values(R).map((r) => r.list()));
  data = { tasks, habits, logs, goals, milestones, entries };
  render();
}

const bar = (n) => `<div class="bar" role="progressbar" aria-valuenow="${n}" aria-valuemin="0" aria-valuemax="100"><i style="width:${n}%"></i></div>`;
const tile = (n, l) => `<div class="tile"><b>${n}</b><span>${l}</span></div>`;

function render() {
  if (!data) { root.innerHTML = skeleton(3); return; }
  const t = today(), days = daysFor(range), s = summarize(data, t, days);
  const bars = range === 'week' ? s.series : bucket(s.series, 7);
  const max = Math.max(1, ...bars.map((b) => b.value));
  const label = (b, i) => (range === 'week' ? DAY[parse(b.date).getDay()] : 'W' + (i + 1));
  const any = data.tasks.length || data.habits.length || data.goals.length || data.entries.length;
  root.innerHTML =
    '<header class="screen-header row-between"><h1>Insights</h1><span data-sync></span></header>' +
    `<div class="seg"><button class="${range === 'week' ? 'is-selected' : ''}" data-range="week">Last 7 days</button><button class="${range === 'month' ? 'is-selected' : ''}" data-range="month">Last 28 days</button></div>` +
    (!any ? '<div class="empty"><strong>Nothing to show yet</strong>Complete a task, check in a habit or add a goal, and your real numbers appear here.</div>' :
      `<div class="card"><div class="tiles">${tile(s.tasksDone, 'Tasks done')}${tile(s.habitPct === null ? '\u2013' : s.habitPct + '%', 'Habit consistency')}${tile(s.goalAvg === null ? '\u2013' : s.goalAvg + '%', 'Goal progress')}</div><p class="m insight-note">${s.trackerDays} day${s.trackerDays === 1 ? '' : 's'} with tracker entries</p></div>` +
      `<div class="card"><h2>Tasks completed</h2><div class="spark ${shown ? '' : 'first'}">${bars.map((b, i) => `<div class="bcol"><div class="bar-track"><i style="height:${b.value ? Math.max(6, (b.value / max) * 100) : 0}%"></i></div><span>${label(b, i)}</span></div>`).join('')}</div></div>` +
      `<div class="card"><h2>Habits</h2>${s.habits.length ? s.habits.map((x) => `<div class="wrow"><div class="grow"><div class="t">${esc(x.h.title)}</div>${bar(x.c.pct)}<div class="m">${x.c.hit} of ${x.c.due} scheduled days</div></div><span class="m">${x.c.pct}%</span></div>`).join('') : '<p class="m">No habits due in this period.</p>'}</div>` +
      `<div class="card"><h2>Goals</h2>${s.goals.length ? s.goals.map((x) => { const h = health(x.g, x.pct, t); return `<div class="wrow"><div class="grow"><div class="t">${esc(x.g.title)}<span class="tag ${h}">${HEALTH_LABEL[h]}</span></div>${bar(x.pct)}</div><span class="m">${x.pct}%</span></div>`; }).join('') : '<p class="m">No active goals.</p>'}</div>` +
      '<p class="m insight-note">These are your real numbers. ORBIT does not invent a productivity score.</p>');
  shown = true;
  bindBadges(root);
  root.querySelectorAll('[data-range]').forEach((b) => { b.onclick = () => { range = b.dataset.range; shown = false; render(); }; });
}
