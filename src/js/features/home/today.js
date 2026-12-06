import { today } from '../../core/dom.js';
import { go } from '../../core/router.js';
import { repo } from '../../core/repo.js';
import { onStatus } from '../../core/sync.js';
import { todaySummary } from '../habits/logic.js';
import { eventsOn } from '../planner/logic.js';

const R = { tasks: repo('tasks'), events: repo('events'), habits: repo('habits'), logs: repo('habit_logs') };
let root;

export async function mountToday(el) {
  root = el;
  onStatus((s) => { if (s === 'synced') refresh(); });
  document.addEventListener('orbit:data', refresh);
  document.addEventListener('orbit:reset', refresh);
  await refresh();
}

async function refresh() {
  const t = today();
  const [tasks, events, habits, logs] = await Promise.all([R.tasks.list(), R.events.list(), R.habits.list(), R.logs.list()]);
  const h = todaySummary(habits, logs, t);
  const dueTasks = tasks.filter((x) => !x.done && x.due_date && x.due_date <= t).length;
  const tile = (n, l, to) => `<button class="tile" data-to="${to}"><b>${n}</b><span>${l}</span></button>`;
  root.innerHTML = `<div class="card"><h2>Today</h2><div class="tiles">${tile(h.due ? `${h.done}/${h.due}` : '\u2013', 'Habits', 'track')}${tile(dueTasks, 'Tasks due', 'tasks')}${tile(eventsOn(events, t).length, 'Events', 'planner')}</div></div>`;
  root.querySelectorAll('[data-to]').forEach((b) => { b.onclick = () => go(b.dataset.to); });
}
