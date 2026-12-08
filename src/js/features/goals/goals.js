import { $, esc, today } from '../../core/dom.js';
import { parse, daysBetween } from '../../core/dates.js';
import { repo } from '../../core/repo.js';
import { go } from '../../core/router.js';
import { onStatus } from '../../core/sync.js';
import { confirmDialog } from '../../ui/confirm.js';
import { bindBadges } from '../../ui/sync-badge.js';
import { skeleton } from '../../ui/skeleton.js';
import { toggleDone } from '../tasks/actions.js';
import { safePhoto } from '../motivation/logic.js';
import { liveProgress, progress, health, HEALTH_LABEL } from './logic.js';

const motRepo = repo('motivations'), goalRepo = repo('goals'), msRepo = repo('milestones'), taskRepo = repo('tasks');
let root, whys = [], goals = [], milestones = [], tasks = [], tab = 'active', openId = null, creating = false, loaded = false;

export async function mountGoals(el) {
  root = el;
  render();
  onStatus((s) => { if (s === 'synced') refresh(); });
  document.addEventListener('orbit:data', (e) => { if (['goals', 'milestones', 'tasks', 'motivations'].includes(e.detail)) refresh(); });
  document.addEventListener('orbit:reset', () => { openId = null; creating = false; tab = 'active'; refresh(); });
  document.addEventListener('orbit:quick', (e) => { if (e.detail === 'goal') { openId = null; creating = true; render(true); } });
  await refresh();
}

async function refresh(force = false) {
  [goals, milestones, tasks, whys] = await Promise.all([goalRepo.list(), msRepo.list(), taskRepo.list(), motRepo.list()]);
  loaded = true;
  render(force);
}

const pct = (g) => progress(g, milestones, tasks);
const NEW = () => ({ title: '', description: '', start_date: today(), target_date: null, status: 'active', progress_mode: 'milestones', manual_progress: 0, progress_snapshot: null, completed_at: null, archived_at: null });
const bar = (n) => `<div class="bar" role="progressbar" aria-valuenow="${n}" aria-valuemin="0" aria-valuemax="100" aria-label="Progress"><i style="width:${n}%"></i></div>`;
const due = (g) => {
  if (!g.target_date) return 'No target date';
  const n = daysBetween(today(), g.target_date);
  return 'Target ' + parse(g.target_date).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' }) + (g.status === 'active' ? (n < 0 ? ` \u00b7 ${-n} d late` : n === 0 ? ' \u00b7 today' : ` \u00b7 in ${n} d`) : '');
};

// Skip re-rendering while the person is typing in an open goal, so background sync never wipes their text.
function render(force = false) {
  const el = document.activeElement;
  if (!force && (openId || creating) && root.contains(el) && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) return;
  if (!loaded) { root.innerHTML = skeleton(3); return; }
  if (creating) return renderDetail(NEW());
  const g = openId && goals.find((x) => x.id === openId);
  if (g) return renderDetail(g);
  renderList();
}

function renderList() {
  const shown = goals.filter((g) => g.status === tab).sort((a, b) => (a.target_date || '9999').localeCompare(b.target_date || '9999'));
  const count = (s) => goals.filter((g) => g.status === s).length;
  const chip = (s, l) => `<button class="chip ${tab === s ? 'is-selected' : ''}" data-tab="${s}">${l} (${count(s)})</button>`;
  root.innerHTML =
    '<header class="screen-header row-between"><div><button class="link" data-back>\u2039 Home</button><h1>Goals</h1></div><span data-sync></span></header>' +
    `<div class="chips">${chip('active', 'Active')}${chip('completed', 'Completed')}${chip('archived', 'Archived')}</div>` +
    (shown.length ? shown.map((g) => { const p = pct(g), h = health(g, p, today()); return `<button class="card goal-card" data-open="${g.id}" style="display:block;width:100%;text-align:left;color:inherit;font:inherit"><div class="t"><b>${esc(g.title)}</b><span class="tag ${h}">${HEALTH_LABEL[h]}</span></div>${bar(p)}<div class="m">${p}% \u00b7 ${esc(due(g))}</div></button>`; }).join('')
      : `<div class="empty"><strong>${tab === 'active' ? 'No active goals' : 'Nothing here yet'}</strong>${tab === 'active' ? 'Tap + to set your first goal.' : 'Goals you ' + tab.replace('ed', 'e') + ' appear here.'}</div>`) +
    '<button class="fab" data-new aria-label="New goal">+</button>';
  bindBadges(root);
  $('[data-back]', root).onclick = () => go('home');
  $('[data-new]', root).onclick = () => { creating = true; render(); };
  root.querySelectorAll('[data-tab]').forEach((b) => { b.onclick = () => { tab = b.dataset.tab; render(); }; });
  root.querySelectorAll('[data-open]').forEach((b) => { b.onclick = () => { openId = b.dataset.open; render(); }; });
}

function renderDetail(g) {
  const isNew = !g.id, active = g.status === 'active';
  const ms = milestones.filter((m) => m.goal_id === g.id).sort((a, b) => (a.position || 0) - (b.position || 0));
  const linked = tasks.filter((t) => t.goal_id === g.id);
  const free = tasks.filter((t) => !t.goal_id && !t.done);
  const p = isNew ? 0 : pct(g), h = health(g, p, today());
  root.innerHTML =
    `<header class="screen-header row-between"><div><button class="link" data-close>\u2039 Goals</button><h1>${isNew ? 'New goal' : 'Goal'}</h1></div><span data-sync></span></header><div class="stack">` +
    (isNew ? '' : `<div class="card"><div class="t"><b>${p}%</b><span class="tag ${h}">${HEALTH_LABEL[h]}</span></div>${bar(p)}<div class="m">${esc(due(g))}${g.status !== 'active' ? ' \u00b7 progress kept from when it was closed' : ''}</div></div>`) +
    (() => { const w = isNew ? null : whys.find((x) => x.goal_id === g.id); return w ? `<div class="card mot-card">${safePhoto(w.photo) ? `<img class="mot-thumb" src="${safePhoto(w.photo)}" alt="">` : ''}<div class="mot-body"><div class="m">Your why \u00b7 ${esc(w.title)}</div><div class="t">${esc(w.message)}</div></div></div>` : ''; })() +
    `<input class="input" data-f="title" maxlength="120" placeholder="Goal title" value="${esc(g.title)}" aria-label="Title">` +
    `<textarea class="input short" data-f="description" maxlength="500" placeholder="Why does this matter? (optional)" aria-label="Description">${esc(g.description)}</textarea>` +
    `<div class="row"><label class="field grow"><span>Start</span><input class="input" type="date" data-f="start_date" value="${esc(g.start_date || '')}"></label><label class="field grow"><span>Target date</span><input class="input" type="date" data-f="target_date" value="${esc(g.target_date || '')}"></label></div>` +
    `<label class="field"><span>Progress is based on</span><select class="input" data-f="progress_mode"><option value="milestones" ${g.progress_mode === 'milestones' ? 'selected' : ''}>Milestones and linked tasks</option><option value="manual" ${g.progress_mode === 'manual' ? 'selected' : ''}>A number I set</option></select></label>` +
    (g.progress_mode === 'manual' ? `<label class="field"><span>Progress: <b data-mp>${g.manual_progress}</b>%</span><input class="input" type="range" min="0" max="100" step="5" data-f="manual_progress" value="${g.manual_progress}"></label>` : '') +
    '<p class="msg" role="alert" hidden></p>' +
    (isNew ? '<div class="row"><button class="btn btn-primary" data-create>Create goal</button></div>' : '') + '</div>' +
    (isNew ? '' :
      `<div class="card"><h2>Milestones</h2>${ms.length ? ms.map((m) => `<div class="item ${m.done ? 'done' : ''}"><button class="check ${m.done ? 'on' : ''}" data-mdone="${m.id}" aria-label="Toggle milestone">${m.done ? '\u2713' : ''}</button><div class="grow t">${esc(m.title)}</div><button class="link" data-mdel="${m.id}">Remove</button></div>`).join('') : '<p class="m">Break this goal into smaller steps.</p>'}<div class="row"><input class="input" data-mnew maxlength="120" placeholder="Add a milestone" aria-label="New milestone" style="flex:1"><button class="btn btn-ghost" data-madd>Add</button></div></div>` +
      `<div class="card"><h2>Linked tasks</h2>${linked.length ? linked.map((t) => `<div class="item ${t.done ? 'done' : ''}"><button class="check ${t.done ? 'on' : ''}" data-tdone="${t.id}" aria-label="Toggle task">${t.done ? '\u2713' : ''}</button><div class="grow t">${esc(t.title)}</div><button class="link" data-tunlink="${t.id}">Unlink</button></div>`).join('') : '<p class="m">Link tasks so finishing them moves this goal forward.</p>'}${free.length ? `<div class="row"><select class="input" data-tlink aria-label="Link a task"><option value="">Link a task\u2026</option>${free.map((t) => `<option value="${t.id}">${esc(t.title)}</option>`).join('')}</select></div>` : ''}</div>` +
      '<div class="row">' + (active ? '<button class="btn btn-primary" data-complete>Mark complete</button><button class="btn btn-ghost" data-archive>Archive</button>' : '<button class="btn btn-primary" data-restore>Restore to active</button>') + '<button class="btn btn-ghost" data-del>Delete</button></div>');
  bindBadges(root);
  wireDetail(g, isNew, linked);
}

function wireDetail(g, isNew, linked) {
  const msg = (t) => { const m = $('.msg', root); m.textContent = t; m.className = 'msg msg-error'; m.hidden = !t; };
  $('[data-close]', root).onclick = () => { openId = null; creating = false; render(); };
  const read = () => {
    const o = {};
    root.querySelectorAll('[data-f]').forEach((i) => { o[i.dataset.f] = i.value; });
    return { ...g, ...o, title: (o.title || '').trim(), target_date: o.target_date || null, manual_progress: Number(o.manual_progress ?? g.manual_progress) || 0 };
  };
  const bad = (n) => (!n.title ? 'Add a title.' : n.target_date && n.start_date && n.target_date < n.start_date ? 'The target date cannot be before the start date.' : '');
  if (isNew) {
    let busy = false;
    $('[data-create]', root).onclick = async () => {
      if (busy) return;
      const n = read(); const problem = bad(n);
      if (problem) return msg(problem);
      busy = true;
      const saved = await goalRepo.save(n);
      creating = false; openId = saved.id; busy = false; await refresh();
    };
    root.querySelectorAll('[data-f]').forEach((i) => { if (i.dataset.f === 'progress_mode') i.onchange = () => { Object.assign(g, read()); renderDetail(g); }; });
    return;
  }
  root.querySelectorAll('[data-f]').forEach((i) => {
    if (i.dataset.f === 'manual_progress') i.oninput = () => { $('[data-mp]', root).textContent = i.value; };
    i.onchange = async () => {
      const n = read(); const problem = bad(n);
      if (problem) return msg(problem);
      await goalRepo.save(n);
      await refresh(true);
    };
  });
  const toggle = (sel, find, save) => root.querySelectorAll(sel).forEach((b) => { b.onclick = () => save(find(b)); });
  toggle('[data-mdone]', (b) => milestones.find((m) => m.id === b.dataset.mdone), (m) => msRepo.save({ ...m, done: !m.done }));
  toggle('[data-tdone]', (b) => tasks.find((t) => t.id === b.dataset.tdone), (t) => toggleDone(taskRepo, t));
  toggle('[data-tunlink]', (b) => tasks.find((t) => t.id === b.dataset.tunlink), (t) => taskRepo.save({ ...t, goal_id: null }));
  const link = $('[data-tlink]', root);
  if (link) link.onchange = () => { const t = tasks.find((x) => x.id === link.value); if (t) taskRepo.save({ ...t, goal_id: g.id }); };
  const add = async () => {
    const i = $('[data-mnew]', root); const title = i.value.trim().slice(0, 120);
    if (!title) return i.focus();
    const pos = milestones.filter((m) => m.goal_id === g.id).length;
    await msRepo.save({ goal_id: g.id, title, done: false, position: pos });
    await refresh(true);
  };
  $('[data-madd]', root).onclick = add;
  $('[data-mnew]', root).onkeydown = (e) => { if (e.key === 'Enter') add(); };
  root.querySelectorAll('[data-mdel]').forEach((b) => { b.onclick = async () => { if (await confirmDialog('Remove this milestone?', 'Remove')) await msRepo.remove(b.dataset.mdel); }; });
  const close = (patch) => goalRepo.save({ ...g, ...patch, progress_snapshot: liveProgress(g, milestones, tasks) });
  const on = (sel, fn) => { const b = $(sel, root); if (b) b.onclick = fn; };
  on('[data-complete]', () => close({ status: 'completed', completed_at: new Date().toISOString() }));
  on('[data-archive]', async () => { if (await confirmDialog('Archive this goal? Its progress is kept and you can restore it later.', 'Archive')) await close({ status: 'archived', archived_at: new Date().toISOString() }); });
  on('[data-restore]', () => goalRepo.save({ ...g, status: 'active', completed_at: null }));
  on('[data-del]', async () => {
    if (!(await confirmDialog('Delete this goal and its milestones? Linked tasks are kept. This cannot be undone.'))) return;
    for (const m of milestones.filter((x) => x.goal_id === g.id)) await msRepo.remove(m.id);
    for (const t of linked) await taskRepo.save({ ...t, goal_id: null });
    await goalRepo.remove(g.id); openId = null; await refresh();
  });
}
