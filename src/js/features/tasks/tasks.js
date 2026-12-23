import { $, esc, today } from '../../core/dom.js';
import { repo, uuid } from '../../core/repo.js';
import { store } from '../../core/storage.js';
import { onStatus } from '../../core/sync.js';
import { confirmDialog } from '../../ui/confirm.js';
import { bindBadges } from '../../ui/sync-badge.js';
import { toast } from '../../ui/toast.js';
import { enableDragSort } from '../../ui/dragsort.js';
import { completeTask } from './actions.js';
import { REPEATS, REPEAT_LABEL, isRecurring } from './recurrence.js';
import { SORTS, sortTasks, topPosition, applyVisibleOrder, swapId, positionChanges, groupByDay, historyStats, timesDone } from './logic.js';

const CATS = ['Work', 'Study', 'Personal'];
const PRI = ['low', 'medium', 'high'];
const tasks = repo('tasks');
const goalRepo = repo('goals');
let root, items = [], goals = [], status = 'pending', cat = 'All', pri = 'any', openId = null, adding = false, sort = store.get('tasks.sort', 'due') === 'order' ? 'order' : 'due';

export async function mountTasks(el) {
  root = el;
  onStatus((s) => { if (s === 'synced') refresh(); });
  document.addEventListener('orbit:data', (e) => { if (['goals', 'events', 'tasks'].includes(e.detail)) refresh(); });
  document.addEventListener('orbit:reset', () => { openId = null; adding = false; refresh(); });
  document.addEventListener('orbit:quick', (e) => { if (e.detail === 'task') { adding = true; render(); const i = $('[data-n=title]', root); if (i) i.focus(); } });
  await refresh();
}

async function refresh() {
  [items, goals] = await Promise.all([tasks.list(), goalRepo.list()]);
  goals = goals.filter((g) => g.status === 'active');
  render();
}
const goalOpts = (cur) => `<option value="">No goal</option>${goals.map((g) => `<option value="${g.id}" ${g.id === cur ? 'selected' : ''}>${esc(g.title)}</option>`).join('')}`;

const PBAR = { low: '\u25AE\u25AF\u25AF', medium: '\u25AE\u25AE\u25AF', high: '\u25AE\u25AE\u25AE' };
const label = (p) => p[0].toUpperCase() + p.slice(1);
const opts = (list, cur) => list.map((o) => `<option value="${o}" ${o === cur ? 'selected' : ''}>${label(o)}</option>`).join('');
const repeatOpts = (cur) => REPEATS.map((r) => `<option value="${r}" ${r === (cur || 'none') ? 'selected' : ''}>${REPEAT_LABEL[r]}</option>`).join('');
const chip = (attr, val, cur, text) => `<button class="chip ${val === cur ? 'is-selected' : ''}" data-${attr}="${val}">${text}</button>`;

const matchesFilters = (t) => (cat === 'All' || t.category === cat) && (pri === 'any' || t.priority === pri);
function visible() {
  return sortTasks(items.filter((t) => (status === 'all' || (status === 'overdue' ? !t.done && t.due_date && t.due_date < today() : (status === 'done') === t.done)) && matchesFilters(t)), sort);
}
const pendingIds = () => sortTasks(items.filter((t) => !t.done), 'order').map((t) => t.id);
const goalName = (t) => goals.find((g) => g.id === t.goal_id)?.title;
const find = (id) => items.find((t) => t.id === id);
const canDrag = () => sort === 'order' && status !== 'done' && !openId;

function row(t) {
  const subs = t.subtasks || [];
  const overdue = !t.done && t.due_date && t.due_date < today();
  const n = isRecurring(t) ? timesDone(t, items) : 0;
  const history = t.done && t.source_id;
  let html = `<div class="item ${t.done ? 'done' : ''}" data-row="${t.id}">${canDrag() && !t.done ? '<span class="drag" data-drag aria-label="Drag to reorder" role="button">\u2630</span>' : ''}<button class="check ${t.done ? 'on' : ''}" data-done="${t.id}" ${history ? 'disabled' : ''} aria-label="Mark ${t.done ? 'not done' : 'done'}">${t.done ? '\u2713' : ''}</button>` +
    `<button class="grow" data-open="${t.id}"><div class="t">${esc(t.title)}</div><div class="m"><span class="pri" aria-hidden="true">${PBAR[t.priority]}</span> ${label(t.priority)} \u00b7 ${esc(t.category)}${t.due_date ? ' \u00b7 ' + (overdue ? 'Overdue ' : 'Due ') + esc(t.due_date) : ''}${isRecurring(t) ? ` \u00b7 \u21BB ${REPEAT_LABEL[t.repeat]}${n ? ` \u00b7 done ${n}\u00d7` : ''}` : ''}${subs.length ? ` \u00b7 ${subs.filter((s) => s.done).length}/${subs.length} steps` : ''}${goalName(t) ? ' \u00b7 ' + esc(goalName(t)) : ''}</div></button></div>`;
  if (openId === t.id) {
    html += `<div class="stack" data-edit="${t.id}"><input class="input" data-f="title" maxlength="140" value="${esc(t.title)}" aria-label="Task title">` +
      `<div class="row"><select class="input" data-f="priority" aria-label="Priority">${opts(PRI, t.priority)}</select><select class="input" data-f="category" aria-label="Category">${opts(CATS, t.category)}</select></div>` +
      `<input class="input" type="date" data-f="due_date" value="${esc(t.due_date || '')}" aria-label="Due date">` +
      (history ? '' : `<label class="field"><span>Repeat</span><select class="input" data-f="repeat" aria-label="Repeat">${repeatOpts(t.repeat)}</select></label>`) +
      `<select class="input" data-f="goal_id" aria-label="Goal">${goalOpts(t.goal_id)}</select>` +
      subs.map((s) => `<div class="item ${s.done ? 'done' : ''}"><button class="check ${s.done ? 'on' : ''}" data-sdone="${s.id}" aria-label="Toggle step">${s.done ? '\u2713' : ''}</button><div class="grow t">${esc(s.title)}</div><button class="link" data-sdel="${s.id}">Remove</button></div>`).join('') +
      '<div class="row"><input class="input" data-sub maxlength="120" placeholder="Add a step" aria-label="New step"><button class="btn btn-ghost" data-sadd>Add</button></div>' +
      `<div class="row">${sort === 'order' && !t.done ? '<button class="btn btn-ghost" data-up>Move up</button><button class="btn btn-ghost" data-down>Move down</button>' : ''}<button class="btn btn-ghost" data-del>Delete task</button></div></div>`;
  }
  return html;
}

function historyHtml(list) {
  const st = historyStats(list, today());
  if (!list.length) return '<div class="empty"><strong>No finished tasks yet</strong>Tasks you complete appear here, newest first.</div>';
  return `<p class="m">${st.week} done this week \u00b7 ${st.month} in the last 30 days \u00b7 ${st.total} in total</p>` +
    groupByDay(list, today()).map((g) => `<h2 class="section-title">${g.label}</h2><div class="card">${g.tasks.map(row).join('')}</div>`).join('');
}

function render() {
  const list = visible();
  root.innerHTML =
    '<header class="screen-header row-between"><h1>Tasks</h1><span data-sync></span></header>' +
    `<div class="chips">${chip('status', 'pending', status, 'Pending')}${chip('status', 'overdue', status, 'Overdue')}${chip('status', 'done', status, 'History')}${chip('status', 'all', status, 'All')}</div>` +
    `<div class="chips">${['All', ...CATS].map((c) => chip('cat', c, cat, c)).join('')}<span class="sep" aria-hidden="true"></span>${['any', ...PRI].map((p) => chip('pri', p, pri, p === 'any' ? 'Any priority' : label(p))).join('')}</div>` +
    (status === 'done' ? '' : `<div class="chips"><span class="m sortlabel">Sort</span>${Object.entries(SORTS).map(([k, v]) => chip('sort', k, sort, v)).join('')}</div>`) +
    (adding ? `<div class="card stack" data-add><input class="input" data-n="title" maxlength="140" placeholder="What needs doing?" aria-label="New task"><div class="row"><select class="input" data-n="priority" aria-label="Priority">${opts(PRI, 'medium')}</select><select class="input" data-n="category" aria-label="Category">${opts(CATS, 'Personal')}</select></div><input class="input" type="date" data-n="due_date" aria-label="Due date"><label class="field"><span>Repeat</span><select class="input" data-n="repeat" aria-label="Repeat">${repeatOpts('none')}</select></label><select class="input" data-n="goal_id" aria-label="Goal">${goalOpts(null)}</select><div class="row"><button class="btn btn-primary" data-create>Add task</button><button class="btn btn-ghost" data-cancel>Cancel</button></div></div>` : '') +
    (status === 'done' ? historyHtml(list)
      : list.length ? `<div class="card" data-list>${list.map(row).join('')}</div>`
        : `<div class="empty"><strong>${items.length ? 'Nothing here' : 'No tasks yet'}</strong>${items.length ? 'Change the filters to see more.' : 'Tap + to add your first task.'}</div>`) +
    '<button class="fab" data-new aria-label="New task">+</button>';
  bind(list);
}

// Save the new order of the shown tasks; tasks hidden by a filter keep their place.
async function applyOrder(visibleNew, visibleOld) {
  const all = pendingIds();
  const final = applyVisibleOrder(all, visibleOld, visibleNew);
  for (const c of positionChanges(items, final)) await tasks.save({ ...find(c.id), position: c.position });
  await refresh();
}

function bind(list) {
  bindBadges(root);
  root.querySelectorAll('[data-status]').forEach((b) => { b.onclick = () => { status = b.dataset.status; render(); }; });
  root.querySelectorAll('[data-cat]').forEach((b) => { b.onclick = () => { cat = b.dataset.cat; render(); }; });
  root.querySelectorAll('[data-pri]').forEach((b) => { b.onclick = () => { pri = b.dataset.pri; render(); }; });
  root.querySelectorAll('[data-sort]').forEach((b) => { b.onclick = () => { sort = b.dataset.sort; store.set('tasks.sort', sort); render(); }; });
  $('[data-new]', root).onclick = () => { adding = true; render(); const i = $('[data-n=title]', root); if (i) i.focus(); };
  const cancel = $('[data-cancel]', root); if (cancel) cancel.onclick = () => { adding = false; render(); };
  const create = $('[data-create]', root);
  if (create) create.onclick = async () => {
    const v = (k) => $(`[data-n=${k}]`, root).value;
    if (!v('title').trim()) return $('[data-n=title]', root).focus();
    const repeat = v('repeat') || 'none';
    await tasks.save({ title: v('title').trim(), priority: v('priority'), category: v('category'), due_date: v('due_date') || (repeat !== 'none' ? today() : null), repeat, position: sort === 'order' ? topPosition(items) : 0, source_id: null, goal_id: v('goal_id') || null, done: false, subtasks: [] });
    adding = false; await refresh();
  };
  root.querySelectorAll('[data-open]').forEach((b) => { b.onclick = () => { openId = openId === b.dataset.open ? null : b.dataset.open; render(); }; });
  root.querySelectorAll('[data-done]').forEach((b) => {
    b.onclick = async () => {
      const t = find(b.dataset.done);
      const res = await completeTask(tasks, t);
      await refresh();
      if (!t.done) toast(res.recurring ? 'Done. The next one is scheduled.' : 'Task completed', 'Undo', async () => { await res.undo(); await refresh(); });
    };
  });
  if (canDrag() && list.length > 1) {
    const container = $('[data-list]', root);
    if (container) enableDragSort(container, { rowSelector: '.item[data-row]', handleSelector: '[data-drag]', idOf: (r) => r.dataset.row, onDone: (ids) => applyOrder(ids, list.filter((t) => !t.done).map((t) => t.id)) });
  }
  const ed = $('[data-edit]', root);
  if (!ed) return;
  const t = find(ed.dataset.edit);
  ed.querySelectorAll('[data-f]').forEach((i) => {
    i.onchange = async () => {
      const k = i.dataset.f; const val = k === 'title' ? i.value.trim() : (i.value || null);
      if (k === 'title' && !val) return render();
      const patch = { [k]: val };
      if (k === 'repeat') { patch.repeat = val || 'none'; if (patch.repeat !== 'none' && !t.due_date) patch.due_date = today(); }
      await tasks.save({ ...t, ...patch }); await refresh();
    };
  });
  const saveSubs = async (subtasks) => { await tasks.save({ ...t, subtasks }); await refresh(); };
  $('[data-sadd]', ed).onclick = () => { const v = $('[data-sub]', ed).value.trim(); if (v) saveSubs([...(t.subtasks || []), { id: uuid(), title: v.slice(0, 120), done: false }]); };
  ed.querySelectorAll('[data-sdone]').forEach((b) => { b.onclick = () => saveSubs(t.subtasks.map((s) => (s.id === b.dataset.sdone ? { ...s, done: !s.done } : s))); });
  ed.querySelectorAll('[data-sdel]').forEach((b) => { b.onclick = () => saveSubs(t.subtasks.filter((s) => s.id !== b.dataset.sdel)); });
  const move = (dir) => { const ids = list.filter((x) => !x.done).map((x) => x.id); const next = swapId(ids, t.id, dir); if (next !== ids) applyOrder(next, ids); };
  const up = $('[data-up]', ed), down = $('[data-down]', ed);
  if (up) up.onclick = () => move(-1);
  if (down) down.onclick = () => move(1);
  $('[data-del]', ed).onclick = async () => {
    if (!(await confirmDialog('Delete this task and its steps? This cannot be undone.'))) return;
    await tasks.remove(t.id); openId = null; await refresh();
  };
}
