import { esc, today } from '../../core/dom.js';
import { repo } from '../../core/repo.js';
import { go } from '../../core/router.js';
import { onStatus } from '../../core/sync.js';
import { toast } from '../../ui/toast.js';
import { completeTask } from '../tasks/actions.js';
import { progress, health, HEALTH_LABEL } from '../goals/logic.js';
import { eventsOn } from '../planner/logic.js';
import { addDays, parse, localDay } from '../../core/dates.js';
import { recentIds, sortRecent } from '../notes/recent.js';
import { groups, complete, fireAt } from '../reminders/logic.js';
import { snippet } from '../notes/logic.js';
import { loadLayout } from './customize.js';
import { sizeOf } from './layout.js';

const R = { tasks: repo('tasks'), events: repo('events'), goals: repo('goals'), ms: repo('milestones'), notes: repo('notes'), reminders: repo('reminders') };
const N = { s: 3, l: 6 };
let roots;

export function mountWidgets(r) {
  roots = r;
  const again = () => refresh();
  onStatus((s) => { if (s === 'synced') again(); });
  document.addEventListener('orbit:data', again);
  document.addEventListener('orbit:layout', again);
  document.addEventListener('orbit:reset', again);
  return refresh();
}

const limit = (id) => N[sizeOf(loadLayout(), id)];
const head = (title, link, to) => `<div class="row-between"><h2>${title}</h2>${link ? `<button class="link" data-go="${to}">${link}</button>` : ''}</div>`;
const empty = (t) => `<p class="m">${t}</p>`;
const wire = (el) => el.querySelectorAll('[data-go]').forEach((b) => { b.onclick = () => go(b.dataset.go); });

async function refresh() {
  const t = today();
  const [tasks, events, goals, ms, notes, reminders] = await Promise.all(Object.values(R).map((x) => x.list()));
  const lay = loadLayout();

  if (!lay.hidden.includes('reminders') && roots.reminders) {
    const now = Date.now(), g = groups(reminders, now), list = [...g.overdue, ...g.upcoming].slice(0, limit('reminders'));
    roots.reminders.innerHTML = `<div class="card widget">${head('Upcoming reminders', 'All', 'reminders')}${list.map((x) => `<div class="wrow"><button class="check" data-w-rdone="${x.id}" aria-label="Mark reminder done"></button><button class="grow" data-go="reminders"><div class="t">${esc(x.title)}</div><div class="m">${g.overdue.includes(x) ? 'Overdue \u00b7 ' : ''}${esc(fireAt(x, now).toLocaleString([], { weekday: 'short', hour: 'numeric', minute: '2-digit', month: 'short', day: 'numeric' }))}</div></button></div>`).join('') || empty('No reminders. Tap + to set one.')}</div>`;
    roots.reminders.querySelectorAll('[data-w-rdone]').forEach((b) => { b.onclick = async () => { const r = reminders.find((x) => x.id === b.dataset.wRdone); await R.reminders.save(complete(r, Date.now())); toast('Reminder done', 'Undo', () => R.reminders.save(r)); }; });
    wire(roots.reminders);
  }

  if (!lay.hidden.includes('tasks')) {
    const pending = tasks.filter((x) => !x.done).sort((a, b) => (a.due_date || '9999').localeCompare(b.due_date || '9999'));
    const doneToday = tasks.filter((x) => x.done && localDay(x.completed_at || x.updated_at) === t).length;
    const rows = pending.slice(0, limit('tasks')).map((x) => `<div class="wrow"><button class="check" data-w-done="${x.id}" aria-label="Complete task"></button><button class="grow" data-go="tasks"><div class="t">${esc(x.title)}</div><div class="m">${x.due_date && x.due_date < t ? 'Overdue \u00b7 ' : ''}${x.due_date ? esc(x.due_date) : 'No date'} \u00b7 ${x.priority}</div></button></div>`).join('');
    roots.tasks.innerHTML = `<div class="card widget">${head('My tasks', 'All', 'tasks')}<p class="m">${pending.length} pending \u00b7 ${doneToday} done today</p>${rows || empty('Nothing pending. Nice.')}</div>`;
    roots.tasks.querySelectorAll('[data-w-done]').forEach((b) => {
      b.onclick = async () => {
        const task = tasks.find((x) => x.id === b.dataset.wDone);
        const res = await completeTask(R.tasks, task);
        toast(res.recurring ? 'Done. Next one is scheduled.' : 'Task completed', 'Undo', () => res.undo());
      };
    });
    wire(roots.tasks);
  }

  if (!lay.hidden.includes('events')) {
    const upcoming = [];
    for (let i = 0; i < 14 && upcoming.length < limit('events'); i++) {
      const d = addDays(t, i);
      eventsOn(events, d).filter((e) => e.start_date === d).forEach((e) => upcoming.push({ ...e, on: d }));
    }
    roots.events.innerHTML = `<div class="card widget">${head('Upcoming events', 'Planner', 'planner')}${upcoming.slice(0, limit('events')).map((e) => `<div class="wrow"><button class="grow" data-go="planner"><div class="t">${esc(e.title)}</div><div class="m">${parse(e.on).toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' })} \u00b7 ${e.start_time ? esc(e.start_time) : 'All day'}</div></button></div>`).join('') || empty('No events in the next two weeks.')}</div>`;
    wire(roots.events);
  }

  if (!lay.hidden.includes('goals')) {
    const active = goals.filter((g) => g.status === 'active').sort((a, b) => (a.target_date || '9999').localeCompare(b.target_date || '9999')).slice(0, limit('goals'));
    roots.goals.innerHTML = `<div class="card widget">${head('Goals', 'All', 'goals')}${active.map((g) => { const p = progress(g, ms, tasks), h = health(g, p, t); return `<button class="wrow" data-go="goals" style="width:100%;color:inherit;font:inherit;background:none;border-left:0;border-right:0;border-bottom:0"><div class="grow"><div class="t">${esc(g.title)}<span class="tag ${h}">${HEALTH_LABEL[h]}</span></div><div class="bar" role="progressbar" aria-valuenow="${p}" aria-valuemin="0" aria-valuemax="100"><i style="width:${p}%"></i></div></div><span class="m">${p}%</span></button>`; }).join('') || empty('No active goals yet.')}</div>`;
    wire(roots.goals);
  }

  if (!lay.hidden.includes('notes')) {
    const recent = sortRecent(notes.filter((n) => !n.archived), recentIds()).slice(0, limit('notes'));
    roots.notes.innerHTML = `<div class="card widget">${head('Recent notes', 'All', 'notes')}${recent.map((n) => `<div class="wrow"><button class="grow" data-note="${n.id}"><div class="t">${esc(n.title || 'Untitled')}</div><div class="m">${esc(snippet(n, 70))}</div></button></div>`).join('') || empty('No notes yet.')}</div>`;
    roots.notes.querySelectorAll('[data-note]').forEach((b) => { b.onclick = () => { go('notes'); setTimeout(() => document.dispatchEvent(new CustomEvent('orbit:open-note', { detail: b.dataset.note })), 0); }; });
    wire(roots.notes);
  }
}
