import { $, esc, today } from '../../core/dom.js';
import { addDays, parse } from '../../core/dates.js';
import { repo } from '../../core/repo.js';
import { dayId } from '../../core/ids.js';
import { onStatus } from '../../core/sync.js';
import { confirmDialog } from '../../ui/confirm.js';
import { bindBadges } from '../../ui/sync-badge.js';
import { skeleton } from '../../ui/skeleton.js';
import { clean, series, stats, fmtValue } from './logic.js';

const tRepo = repo('trackers'), eRepo = repo('tracker_entries');
const DAY = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
let root, trackers = [], entries = [], openId = null, creating = false, loaded = false, shown = false;

export async function mountTrackers(el) {
  root = el;
  render();
  onStatus((s) => { if (s === 'synced') refresh(); });
  document.addEventListener('orbit:data', (e) => { if (e.detail === 'trackers' || e.detail === 'tracker_entries') refresh(); });
  document.addEventListener('orbit:reset', () => { openId = null; creating = false; shown = false; refresh(true); });
  document.addEventListener('orbit:quick', (e) => { if (e.detail === 'tracker') { openId = null; creating = true; render(true); } });
  await refresh();
}

async function refresh(force = false) {
  [trackers, entries] = await Promise.all([tRepo.list(), eRepo.list()]);
  loaded = true;
  render(force);
}

async function setDay(tr, date, value) {
  const id = await dayId(tr.id, date);
  const old = entries.find((e) => e.id === id);
  if (!old && value === 0) return;
  await eRepo.save({ ...(old || {}), id, tracker_id: tr.id, date, value });
  await refresh(true);
}

function render(force = false) {
  const el = document.activeElement;
  if (!force && (openId || creating) && root.contains(el) && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) return;
  if (!loaded) { root.innerHTML = skeleton(3); return; }
  if (creating) return renderForm({ name: '', kind: 'number', unit: '', target: null, status: 'active' });
  const tr = openId && trackers.find((x) => x.id === openId);
  if (tr) return renderForm(tr);
  renderList();
}

function chart(week, target) {
  const max = Math.max(1, target || 0, ...week.map((d) => d.value));
  return `<div class="spark ${shown ? '' : 'first'}">${week.map((d) => `<div class="bcol"><div class="bar-track"><i style="height:${d.value > 0 ? Math.max(6, (d.value / max) * 100) : 0}%"></i></div><span>${DAY[parse(d.date).getDay()]}</span></div>`).join('')}</div>`;
}

function card(tr, t) {
  const s = stats(tr, entries, t), check = tr.kind === 'check';
  return `<div class="card trk"><div class="row-between"><button class="grow hname" data-open="${tr.id}"><div class="t">${esc(tr.name)}</div><div class="m">Today: ${esc(fmtValue(tr, s.today))}${tr.target ? ` of ${tr.target}${tr.unit ? ' ' + esc(tr.unit) : ''}` : ''}</div></button>` +
    (check ? `<button class="hcheck ${s.today > 0 ? 'on' : ''}" data-tcheck="${tr.id}" aria-label="Toggle today">\u2713</button>` : '') + '</div>' +
    (check ? '' : `<div class="row"><input class="input" type="number" inputmode="decimal" step="any" min="0" data-tin="${tr.id}" placeholder="Add ${esc(tr.unit || 'amount')}" aria-label="Amount to add"><button class="btn btn-primary" data-tadd="${tr.id}">Add</button></div>`) +
    (s.pct !== null ? `<div class="bar" role="progressbar" aria-valuenow="${s.pct}" aria-valuemin="0" aria-valuemax="100" aria-label="Daily target"><i style="width:${s.pct}%"></i></div>` : '') +
    chart(s.week, tr.target) +
    `<div class="stats">${check ? `<span>Streak <b>${s.streak}</b></span><span>This week <b>${s.weekTotal}</b></span>` : `<span>Week <b>${s.weekTotal}</b></span><span>Avg/day <b>${s.weekAvg}</b></span><span>Month <b>${s.monthTotal}</b></span>`}</div></div>`;
}

function renderList() {
  const t = today();
  const active = trackers.filter((x) => x.status === 'active');
  root.innerHTML =
    '<header class="screen-header row-between"><h1>Trackers</h1><span data-sync></span></header>' +
    (active.length ? active.map((x) => card(x, t)).join('')
      : '<div class="empty"><strong>Track anything</strong>Study hours, money spent, water, pages read, or a simple yes or no each day. Create your own tracker with +.</div>') +
    '<button class="fab" data-new aria-label="New tracker">+</button>';
  shown = true;
  bindBadges(root);
  $('[data-new]', root).onclick = () => { creating = true; render(true); };
  const by = (id) => trackers.find((x) => x.id === id);
  root.querySelectorAll('[data-open]').forEach((b) => { b.onclick = () => { openId = b.dataset.open; render(true); }; });
  root.querySelectorAll('[data-tcheck]').forEach((b) => { b.onclick = () => { const tr = by(b.dataset.tcheck); setDay(tr, t, stats(tr, entries, t).today > 0 ? 0 : 1); }; });
  root.querySelectorAll('[data-tadd]').forEach((b) => {
    b.onclick = () => {
      const tr = by(b.dataset.tadd), input = $(`[data-tin="${tr.id}"]`, root), v = clean(input.value);
      if (v === null || v === 0) return input.focus();
      setDay(tr, t, clean(stats(tr, entries, t).today + v));
    };
  });
}

function renderForm(tr) {
  const isNew = !tr.id, draft = { ...tr }, t = today(), s = isNew ? null : stats(tr, entries, t);
  const days = isNew ? [] : series(entries, tr.id, t, 14).reverse();
  root.innerHTML =
    `<header class="screen-header row-between"><div><button class="link" data-close>\u2039 Trackers</button><h1>${isNew ? 'New tracker' : 'Tracker'}</h1></div><span data-sync></span></header><div class="stack">` +
    (isNew ? '' : `<div class="card"><div class="stats"><span>Week <b>${s.weekTotal}</b></span><span>Avg/day <b>${s.weekAvg}</b></span><span>Best <b>${s.best}</b></span></div></div>`) +
    `<label class="field"><span>Name</span><input class="input" data-f="name" maxlength="60" placeholder="Study hours, Water, Money spent" value="${esc(tr.name)}"></label>` +
    (isNew ? `<div><div class="m">Type</div><div class="chips"><button type="button" class="chip is-selected" data-kind="number">A number</button><button type="button" class="chip" data-kind="check">Yes or no</button></div></div>` : '') +
    `<div data-numfields ${tr.kind === 'check' ? 'hidden' : ''}><label class="field"><span>Unit (optional)</span><input class="input" data-f="unit" maxlength="16" placeholder="hours, glasses, $" value="${esc(tr.unit)}"></label><label class="field"><span>Daily target (optional)</span><input class="input" type="number" inputmode="decimal" min="0" step="any" data-f="target" value="${tr.target ?? ''}"></label></div>` +
    '<p class="msg" role="alert" hidden></p>' +
    `<div class="row"><button class="btn btn-primary" data-save>${isNew ? 'Create tracker' : 'Save changes'}</button>${isNew ? '' : '<button class="btn btn-ghost" data-arch>Archive</button><button class="btn btn-ghost" data-del>Delete</button>'}</div></div>` +
    (isNew ? '' : `<div class="card"><h2>Last 14 days</h2>${days.map((d) => `<div class="item"><div class="grow"><div class="t">${parse(d.date).toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' })}</div></div>${tr.kind === 'check' ? `<button class="check ${d.value > 0 ? 'on' : ''}" data-day="${d.date}" aria-label="Toggle day">${d.value > 0 ? '\u2713' : ''}</button>` : `<input class="input day-in" type="number" inputmode="decimal" step="any" min="0" data-day="${d.date}" value="${d.value || ''}" placeholder="0" aria-label="Value">`}</div>`).join('')}</div>`);
  bindBadges(root);
  const msg = (x) => { const m = $('.msg', root); m.textContent = x; m.className = 'msg msg-error'; m.hidden = !x; };
  $('[data-close]', root).onclick = () => { openId = null; creating = false; render(true); };
  root.querySelectorAll('[data-kind]').forEach((b) => { b.onclick = () => { draft.kind = b.dataset.kind; root.querySelectorAll('[data-kind]').forEach((x) => x.classList.toggle('is-selected', x === b)); $('[data-numfields]', root).hidden = draft.kind === 'check'; }; });
  let busy = false;
  $('[data-save]', root).onclick = async () => {
    if (busy) return;
    root.querySelectorAll('[data-f]').forEach((i) => { draft[i.dataset.f] = i.value.trim(); });
    if (!draft.name) return msg('Give your tracker a name.');
    const target = draft.kind === 'check' || draft.target === '' || draft.target == null ? null : clean(draft.target);
    if (draft.target !== '' && draft.target != null && draft.kind !== 'check' && target === null) return msg('The target must be a number.');
    busy = true;
    await tRepo.save({ ...draft, unit: draft.kind === 'check' ? '' : draft.unit, target });
    creating = false; openId = null; busy = false; await refresh(true);
  };
  root.querySelectorAll('[data-day]').forEach((el) => {
    if (tr.kind === 'check') el.onclick = () => setDay(tr, el.dataset.day, el.classList.contains('on') ? 0 : 1);
    else el.onchange = () => { const v = el.value.trim() === '' ? 0 : clean(el.value); if (v === null) return msg('Enter a number.'); setDay(tr, el.dataset.day, v); };
  });
  const arch = $('[data-arch]', root), del = $('[data-del]', root);
  if (arch) arch.onclick = async () => { if (await confirmDialog('Archive this tracker? Your history is kept.', 'Archive')) { await tRepo.save({ ...tr, status: 'archived' }); openId = null; await refresh(true); } };
  if (del) del.onclick = async () => {
    if (!(await confirmDialog('Delete this tracker and its history? This cannot be undone.'))) return;
    for (const e of entries.filter((x) => x.tracker_id === tr.id)) await eRepo.remove(e.id);
    await tRepo.remove(tr.id); openId = null; await refresh(true);
  };
}
