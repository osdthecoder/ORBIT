import { $, esc, today } from '../../core/dom.js';
import { addDays, addMonths, weekStart, monthGrid, parse } from '../../core/dates.js';
import { repo } from '../../core/repo.js';
import { onStatus } from '../../core/sync.js';
import { confirmDialog } from '../../ui/confirm.js';
import { bindBadges } from '../../ui/sync-badge.js';
import { skeleton } from '../../ui/skeleton.js';
import { toggleDone } from '../tasks/actions.js';
import { eventsOn, tasksDueOn, validateEvent, duplicateOf, upcoming } from './logic.js';

const CATS = ['Work', 'Study', 'Personal'];
const evRepo = repo('events');
const taskRepo = repo('tasks');
let root, events = [], tasks = [], view = 'day', cursor = today(), draft = null, saving = false, loaded = false;

export async function mountPlanner(el) {
  root = el;
  render();
  onStatus((s) => { if (s === 'synced') refresh(); });
  document.addEventListener('orbit:data', (e) => { if (['events', 'tasks'].includes(e.detail)) refresh(); });
  document.addEventListener('orbit:reset', () => { draft = null; view = 'day'; cursor = today(); refresh(); });
  document.addEventListener('orbit:quick', (e) => { if (e.detail === 'event') openEditor({ title: '', description: '', category: 'Personal', start_date: cursor, start_time: '', end_date: '', end_time: '', task_id: null }); });
  await refresh();
}

async function refresh() {
  [events, tasks] = await Promise.all([evRepo.list(), taskRepo.list()]);
  loaded = true;
  if (!draft) render();
}

const fmtDay = (s, o) => parse(s).toLocaleDateString([], o);
function rangeLabel() {
  if (view === 'day') return fmtDay(cursor, { weekday: 'long', month: 'short', day: 'numeric' });
  if (view === 'month') return fmtDay(cursor, { month: 'long', year: 'numeric' });
  const a = weekStart(cursor);
  return `${fmtDay(a, { month: 'short', day: 'numeric' })} \u2013 ${fmtDay(addDays(a, 6), { month: 'short', day: 'numeric' })}`;
}
const move = (n) => { cursor = view === 'day' ? addDays(cursor, n) : view === 'week' ? addDays(cursor, 7 * n) : addMonths(cursor, n); render(); };
const taskOf = (e) => (e.task_id ? tasks.find((t) => t.id === e.task_id) : null);
const timeText = (e) => (e.start_time ? e.start_time + (e.end_time ? '\u2013' + e.end_time : '') : 'All day');

function eventRow(e) {
  const t = taskOf(e); const done = t?.done;
  return `<div class="item ${done ? 'done' : ''}"><button class="grow" data-edit="${e.id}"><div class="t">${esc(e.title)}</div><div class="m">${timeText(e)} \u00b7 ${esc(e.category)}${t ? ' \u00b7 Task: ' + (done ? 'done' : 'pending') : ''}</div></button></div>`;
}
function taskRow(t) {
  return `<div class="item ${t.done ? 'done' : ''}"><button class="check ${t.done ? 'on' : ''}" data-tdone="${t.id}" aria-label="Mark ${t.done ? 'not done' : 'done'}">${t.done ? '\u2713' : ''}</button><div class="grow"><div class="t">${esc(t.title)}</div><div class="m">Task due \u00b7 ${esc(t.category)}</div></div></div>`;
}

function dayView() {
  const ev = eventsOn(events, cursor), td = tasksDueOn(tasks, cursor);
  const up = upcoming(tasks, events, today());
  return (ev.length || td.length ? `<div class="card">${ev.map(eventRow).join('')}${td.map(taskRow).join('')}</div>`
    : '<div class="empty"><strong>Nothing planned</strong>Tap + to add an event for this day.</div>') +
    (up.length ? `<div class="card"><h2>Upcoming</h2>${up.map((u) => `<div class="item"><div class="grow"><div class="t">${esc(u.title)}</div><div class="m">${u.kind === 'task' ? 'Deadline' : 'Event'} \u00b7 ${fmtDay(u.date, { weekday: 'short', month: 'short', day: 'numeric' })}${u.time ? ' ' + u.time : ''}</div></div></div>`).join('')}</div>` : '');
}

function weekView() {
  const start = weekStart(cursor);
  return '<div class="card">' + Array.from({ length: 7 }, (_, i) => {
    const d = addDays(start, i), ev = eventsOn(events, d), td = tasksDueOn(tasks, d), all = [...ev.map((e) => ({ t: e.title, done: taskOf(e)?.done, ev: true })), ...td.map((t) => ({ t: t.title, done: t.done }))];
    return `<div class="item"><button class="wk-day ${d === today() ? 'today' : ''}" data-day="${d}">${fmtDay(d, { weekday: 'short' })}<b>${parse(d).getDate()}</b></button><div class="grow">${all.length ? all.slice(0, 3).map((x) => `<div class="m ${x.done ? 'done' : ''}">${x.ev ? '\u25CF' : '\u25CB'} ${esc(x.t)}</div>`).join('') + (all.length > 3 ? `<div class="m">+${all.length - 3} more</div>` : '') : '<div class="m">Free</div>'}</div></div>`;
  }).join('') + '</div>';
}

function monthView() {
  const month = parse(cursor).getMonth();
  const head = ['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d) => `<span class="cal-h">${d}</span>`).join('');
  const cells = monthGrid(cursor).map((d) => {
    const dots = [...eventsOn(events, d).map(() => 'ev'), ...tasksDueOn(tasks, d).map((t) => (t.done ? 'done' : 'todo'))].slice(0, 4);
    return `<button class="cell ${parse(d).getMonth() === month ? '' : 'dim'} ${d === today() ? 'today' : ''} ${d === cursor ? 'sel' : ''}" data-day="${d}" aria-label="${fmtDay(d, { dateStyle: 'full' })}"><span>${parse(d).getDate()}</span><span class="dots-row">${dots.map((k) => `<i class="d-${k}"></i>`).join('')}</span></button>`;
  }).join('');
  return `<div class="card"><div class="cal">${head}${cells}</div><p class="m legend"><i class="d-ev"></i> Event <i class="d-todo"></i> Task due <i class="d-done"></i> Done</p></div>`;
}

function render() {
  if (!loaded) { root.innerHTML = skeleton(3); return; }
  const seg = (v, l) => `<button class="chip ${view === v ? 'is-selected' : ''}" data-view="${v}">${l}</button>`;
  root.innerHTML =
    '<header class="screen-header row-between"><h1>Planner</h1><span data-sync></span></header>' +
    `<div class="chips">${seg('day', 'Day')}${seg('week', 'Week')}${seg('month', 'Month')}</div>` +
    `<div class="row-between nav-row"><button class="btn btn-ghost" data-prev aria-label="Previous">\u2039</button><button class="link" data-today>${esc(rangeLabel())}</button><button class="btn btn-ghost" data-next aria-label="Next">\u203A</button></div>` +
    (view === 'day' ? dayView() : view === 'week' ? weekView() : monthView()) +
    '<button class="fab" data-new aria-label="New event">+</button>';
  bindBadges(root);
  root.querySelectorAll('[data-view]').forEach((b) => { b.onclick = () => { view = b.dataset.view; render(); }; });
  $('[data-prev]', root).onclick = () => move(-1);
  $('[data-next]', root).onclick = () => move(1);
  $('[data-today]', root).onclick = () => { cursor = today(); render(); };
  root.querySelectorAll('[data-day]').forEach((b) => { b.onclick = () => { cursor = b.dataset.day; view = 'day'; render(); }; });
  root.querySelectorAll('[data-tdone]').forEach((b) => { b.onclick = async () => { const t = tasks.find((x) => x.id === b.dataset.tdone); await toggleDone(taskRepo, t); }; });
  root.querySelectorAll('[data-edit]').forEach((b) => { b.onclick = () => openEditor(events.find((e) => e.id === b.dataset.edit)); });
  $('[data-new]', root).onclick = () => openEditor({ title: '', description: '', category: 'Personal', start_date: cursor, start_time: '', end_date: '', end_time: '', task_id: null });
}

function openEditor(ev) {
  draft = { ...ev };
  const choices = tasks.filter((t) => !t.done || t.id === draft.task_id);
  root.innerHTML =
    `<header class="screen-header row-between"><div><button class="link" data-cancel>\u2039 Planner</button><h1>${draft.id ? 'Edit event' : 'New event'}</h1></div><span data-sync></span></header>` +
    '<div class="stack">' +
    `<input class="input" data-f="title" maxlength="120" placeholder="Event title" value="${esc(draft.title)}" aria-label="Title">` +
    `<textarea class="input short" data-f="description" maxlength="500" placeholder="Description (optional)" aria-label="Description">${esc(draft.description)}</textarea>` +
    `<select class="input" data-f="category" aria-label="Category">${CATS.map((c) => `<option ${c === draft.category ? 'selected' : ''}>${c}</option>`).join('')}</select>` +
    `<div class="row"><label class="field grow"><span>Starts</span><input class="input" type="date" data-f="start_date" value="${esc(draft.start_date)}"></label><label class="field grow"><span>Time</span><input class="input" type="time" data-f="start_time" value="${esc(draft.start_time || '')}"></label></div>` +
    `<div class="row"><label class="field grow"><span>Ends</span><input class="input" type="date" data-f="end_date" value="${esc(draft.end_date || '')}"></label><label class="field grow"><span>Time</span><input class="input" type="time" data-f="end_time" value="${esc(draft.end_time || '')}"></label></div>` +
    `<label class="field"><span>Linked task</span><select class="input" data-f="task_id"><option value="">None</option>${choices.map((t) => `<option value="${t.id}" ${t.id === draft.task_id ? 'selected' : ''}>${esc(t.title)}</option>`).join('')}</select></label>` +
    '<p class="msg" role="alert" hidden></p>' +
    `<div class="row"><button class="btn btn-primary" data-save>Save</button>${draft.id ? '<button class="btn btn-ghost" data-del>Delete</button>' : ''}</div></div>`;
  bindBadges(root);
  const msg = (t) => { const m = $('.msg', root); m.textContent = t; m.className = 'msg msg-error'; m.hidden = !t; };
  const read = () => {
    root.querySelectorAll('[data-f]').forEach((i) => { draft[i.dataset.f] = i.value; });
    draft.title = draft.title.trim();
    ['start_time', 'end_date', 'end_time', 'task_id'].forEach((k) => { draft[k] = draft[k] || null; });
  };
  $('[data-f=task_id]', root).onchange = (e) => {
    const t = tasks.find((x) => x.id === e.target.value);
    const title = $('[data-f=title]', root);
    if (t && !title.value.trim()) title.value = t.title;
    if (t && t.due_date) $('[data-f=start_date]', root).value = t.due_date;
  };
  $('[data-cancel]', root).onclick = () => { draft = null; render(); };
  $('[data-save]', root).onclick = async () => {
    if (saving) return;
    read();
    const problem = validateEvent(draft) || duplicateOf(events, draft);
    if (problem) return msg(problem);
    saving = true;
    try { await evRepo.save(draft); draft = null; events = await evRepo.list(); render(); } finally { saving = false; }
  };
  const del = $('[data-del]', root);
  if (del) del.onclick = async () => {
    if (!(await confirmDialog('Delete this event? This cannot be undone.'))) return;
    await evRepo.remove(draft.id); draft = null; events = await evRepo.list(); render();
  };
}
