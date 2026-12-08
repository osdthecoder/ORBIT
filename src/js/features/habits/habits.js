import { $, esc, today } from '../../core/dom.js';
import { addDays } from '../../core/dates.js';
import { repo } from '../../core/repo.js';
import { onStatus } from '../../core/sync.js';
import { confirmDialog, notice } from '../../ui/confirm.js';
import { bindBadges } from '../../ui/sync-badge.js';
import { skeleton } from '../../ui/skeleton.js';
import { logId } from './ids.js';
import { tipOfTheDay } from './tips.js';
import { DAY_LABELS, ALL_DAYS, scheduledOn, completions, streaks, missedYesterday, stageOf, weekStrip, todaySummary } from './logic.js';

const habitRepo = repo('habits'), logRepo = repo('habit_logs');
const C = 213.6; // ring circumference (r = 34)
let root, habits = [], logs = [], openId = null, creating = false, loaded = false, pop = '', ringShown = false;

export async function mountHabits(el) {
  root = el;
  render();
  onStatus((s) => { if (s === 'synced') refresh(); });
  document.addEventListener('orbit:data', (e) => { if (e.detail === 'habits' || e.detail === 'habit_logs') refresh(); });
  document.addEventListener('orbit:reset', () => { openId = null; creating = false; ringShown = false; refresh(true); });
  document.addEventListener('orbit:quick', (e) => { if (e.detail === 'habit') { openId = null; creating = true; render(true); } });
  await refresh();
}

async function refresh(force = false) {
  [habits, logs] = await Promise.all([habitRepo.list(), logRepo.list()]);
  loaded = true;
  render(force);
}

const NEW = () => ({ title: '', identity: '', cue: '', place_time: '', tiny_version: '', reward: '', days: [...ALL_DAYS], start_date: today(), target_days: 21, status: 'active' });

async function toggle(h, date, tiny = false) {
  const id = await logId(h.id, date);
  const old = logs.find((l) => l.id === id);
  const done = tiny ? true : !(old && old.done);
  await logRepo.save({ ...(old || {}), id, habit_id: h.id, date, done, tiny: done && tiny });
  pop = done ? h.id + date : '';
  await refresh(true);
  if (done && !old?.done && completions(h, logs) === h.target_days) {
    await notice(`${h.target_days} days!`, h.target_days === 21
      ? 'You completed your first 21 days. Research suggests habits take about 66 days on average to feel automatic, so keep the chain going.'
      : 'You reached 66 days. This habit has had time to become part of who you are.');
  }
}

function render(force = false) {
  const el = document.activeElement;
  if (!force && (openId || creating) && root.contains(el) && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) return;
  if (!loaded) { root.innerHTML = skeleton(3); return; }
  if (creating) return renderForm(NEW());
  const h = openId && habits.find((x) => x.id === openId);
  if (h) return renderForm(h);
  renderList();
}

function card(h, t) {
  const n = completions(h, logs), { current, longest } = streaks(h, logs, t);
  const sched = scheduledOn(h, t), doneToday = logs.some((l) => l.habit_id === h.id && l.date === t && l.done);
  const dots = h.target_days === 21 ? `<div class="pdots" aria-label="${n} of 21 days">${Array.from({ length: 21 }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</div>`
    : `<div class="bar" role="progressbar" aria-valuenow="${Math.min(n, 66)}" aria-valuemin="0" aria-valuemax="66"><i style="width:${Math.min(100, (n / 66) * 100)}%"></i></div>`;
  const wk = weekStrip(h, logs, t).map((d) => `<button class="wd ${d.done ? 'on' : ''} ${d.scheduled ? '' : 'rest'} ${pop === h.id + d.date ? 'pop' : ''}" data-wd="${h.id}|${d.date}" ${d.editable ? '' : 'disabled'} aria-label="${DAY_LABELS[d.day]} ${d.done ? 'done' : 'not done'}"><span>${DAY_LABELS[d.day][0]}</span></button>`).join('');
  const nudge = !doneToday && missedYesterday(h, logs, t) ? `<p class="nudge">Never miss twice. ${h.tiny_version ? 'Do just the tiny version today: ' + esc(h.tiny_version) : 'Even a tiny version keeps the chain alive.'}</p>` : '';
  return `<div class="card habit"><div class="row-between"><button class="grow hname" data-open="${h.id}"><div class="t">${esc(h.title)}</div><div class="m">${h.identity ? 'I am becoming someone who ' + esc(h.identity) : esc(h.cue ? 'After I ' + h.cue : '')}</div></button>` +
    (sched ? `<button class="hcheck ${doneToday ? 'on' : ''} ${pop === h.id + t ? 'pop' : ''}" data-hcheck="${h.id}" aria-label="${doneToday ? 'Undo today' : 'Mark today done'}">\u2713</button>` : '<span class="m">Rest day</span>') + '</div>' +
    `<div class="stats"><span>Streak <b>${current}</b></span><span>Best <b>${longest}</b></span><span>Day <b>${Math.min(n, h.target_days)}</b> / ${h.target_days}</span></div>${dots}<div class="wk7">${wk}</div>${nudge}` +
    (!doneToday && sched && h.tiny_version ? `<button class="link" data-tiny="${h.id}">I only did the tiny version: ${esc(h.tiny_version)}</button>` : '') + '</div>';
}

function renderList() {
  const t = today(), tip = tipOfTheDay(t);
  const active = habits.filter((h) => h.status === 'active'), archived = habits.filter((h) => h.status === 'archived');
  const { due, done } = todaySummary(habits, logs, t);
  const off = C * (1 - (due ? done / due : 0));
  root.innerHTML =
    '<header class="screen-header row-between"><h1>Habits</h1><span data-sync></span></header>' +
    `<div class="card today-card"><svg class="ring ${ringShown ? '' : 'first'}" viewBox="0 0 80 80" style="--c:${C}"><circle class="ring-bg" cx="40" cy="40" r="34"/><circle class="ring-fg" cx="40" cy="40" r="34" stroke-dasharray="${C}" stroke-dashoffset="${off}" transform="rotate(-90 40 40)"/></svg><div><div class="t">${due ? `${done} of ${due} done today` : 'No habits due today'}</div><div class="m">${due && done === due ? 'All done. That is a vote for your future self.' : 'Small and consistent beats big and rare.'}</div></div></div>` +
    `<div class="card tip"><div class="m">Idea of the day \u00b7 inspired by Atomic Habits</div><div class="t">${esc(tip.t)}</div><div class="m">${esc(tip.d)}</div></div>` +
    (active.length ? active.map((h) => card(h, t)).join('')
      : '<div class="empty"><strong>Build your first habit</strong>Pick one small habit and show up for 21 days. Research suggests about 66 days to feel automatic, so ORBIT tracks both.</div>') +
    (archived.length ? `<p class="m">${archived.length} archived. Open one from Archived below.</p><div class="card">${archived.map((h) => `<div class="item"><button class="grow" data-open="${h.id}"><div class="t">${esc(h.title)}</div><div class="m">${completions(h, logs)} days done</div></button></div>`).join('')}</div>` : '') +
    '<button class="fab" data-new aria-label="New habit">+</button>';
  ringShown = true;
  bindBadges(root);
  $('[data-new]', root).onclick = () => { creating = true; render(true); };
  const by = (id) => habits.find((h) => h.id === id);
  root.querySelectorAll('[data-open]').forEach((b) => { b.onclick = () => { openId = b.dataset.open; render(true); }; });
  root.querySelectorAll('[data-hcheck]').forEach((b) => { b.onclick = () => toggle(by(b.dataset.hcheck), t); });
  root.querySelectorAll('[data-tiny]').forEach((b) => { b.onclick = () => toggle(by(b.dataset.tiny), t, true); });
  root.querySelectorAll('[data-wd]').forEach((b) => { b.onclick = () => { const [id, date] = b.dataset.wd.split('|'); toggle(by(id), date); }; });
}

const field = (k, label, ph, v, hint) => `<label class="field"><span>${label}</span><input class="input" data-f="${k}" maxlength="120" placeholder="${ph}" value="${esc(v)}">${hint ? `<small class="m">${hint}</small>` : ''}</label>`;

function renderForm(h) {
  const isNew = !h.id, t = today();
  const n = isNew ? 0 : completions(h, logs), s = isNew ? { current: 0, longest: 0 } : streaks(h, logs, t);
  root.innerHTML =
    `<header class="screen-header row-between"><div><button class="link" data-close>\u2039 Habits</button><h1>${isNew ? 'New habit' : 'Habit'}</h1></div><span data-sync></span></header><div class="stack">` +
    (isNew ? '<div class="card tip"><div class="t">Design it before you start</div><div class="m">Four ideas from Atomic Habits: make it obvious, attractive, easy and satisfying. The boxes below walk you through them.</div></div>'
      : `<div class="card"><div class="stats"><span>Done <b>${n}</b></span><span>Streak <b>${s.current}</b></span><span>Best <b>${s.longest}</b></span></div><div class="m">${esc(stageOf(n, h.target_days))}</div></div>`) +
    field('title', 'Habit', 'Read 10 pages', h.title) +
    field('identity', 'I am becoming someone who\u2026', 'reads every day', h.identity, 'Identity beats goals: every rep is a vote for who you are.') +
    field('cue', 'After I\u2026 (cue)', 'pour my morning coffee', h.cue, 'Stack it on something you already do. Makes it obvious.') +
    field('place_time', 'Where and when', '7:30 am at my desk', h.place_time) +
    field('tiny_version', 'Tiny version (2 minutes)', 'Read one page', h.tiny_version, 'Makes it easy. Use it on bad days so you never miss twice.') +
    field('reward', 'Reward', 'Tick it and enjoy my coffee', h.reward, 'Makes it satisfying.') +
    `<div><div class="m">Days</div><div class="chips wrap" data-days>${ALL_DAYS.map((d) => `<button type="button" class="chip ${h.days.includes(d) ? 'is-selected' : ''}" data-day="${d}">${DAY_LABELS[d]}</button>`).join('')}</div></div>` +
    `<div><div class="m">Challenge length</div><div class="chips"><button type="button" class="chip ${h.target_days === 21 ? 'is-selected' : ''}" data-target="21">21 days</button><button type="button" class="chip ${h.target_days === 66 ? 'is-selected' : ''}" data-target="66">66 days</button></div><small class="m">21 days is a strong first milestone. A 2009 study found habits took about 66 days on average (anywhere from 18 to 254), so a missed day never resets your progress here.</small></div>` +
    '<p class="msg" role="alert" hidden></p>' +
    `<div class="row"><button class="btn btn-primary" data-save>${isNew ? 'Start my challenge' : 'Save changes'}</button>${isNew ? '' : `<button class="btn btn-ghost" data-arch>${h.status === 'active' ? 'Archive' : 'Restore'}</button><button class="btn btn-ghost" data-del>Delete</button>`}</div></div>`;
  bindBadges(root);
  const draft = { ...h, days: [...h.days] };
  const msg = (x) => { const m = $('.msg', root); m.textContent = x; m.className = 'msg msg-error'; m.hidden = !x; };
  $('[data-close]', root).onclick = () => { openId = null; creating = false; render(true); };
  root.querySelectorAll('[data-day]').forEach((b) => { b.onclick = () => { const d = Number(b.dataset.day); draft.days = draft.days.includes(d) ? draft.days.filter((x) => x !== d) : [...draft.days, d].sort(); b.classList.toggle('is-selected'); }; });
  root.querySelectorAll('[data-target]').forEach((b) => { b.onclick = () => { draft.target_days = Number(b.dataset.target); root.querySelectorAll('[data-target]').forEach((x) => x.classList.toggle('is-selected', x === b)); }; });
  let busy = false;
  $('[data-save]', root).onclick = async () => {
    if (busy) return;
    root.querySelectorAll('[data-f]').forEach((i) => { draft[i.dataset.f] = i.value.trim(); });
    if (!draft.title) return msg('Give your habit a name.');
    if (!draft.days.length) return msg('Choose at least one day.');
    busy = true;
    await habitRepo.save(draft);
    creating = false; openId = null; busy = false;
    await refresh(true);
  };
  const arch = $('[data-arch]', root), del = $('[data-del]', root);
  if (arch) arch.onclick = async () => {
    if (h.status === 'active' && !(await confirmDialog('Archive this habit? Your history is kept.', 'Archive'))) return;
    await habitRepo.save({ ...h, status: h.status === 'active' ? 'archived' : 'active' }); openId = null; await refresh(true);
  };
  if (del) del.onclick = async () => {
    if (!(await confirmDialog('Delete this habit and its history? This cannot be undone.'))) return;
    for (const l of logs.filter((x) => x.habit_id === h.id)) await logRepo.remove(l.id);
    await habitRepo.remove(h.id); openId = null; await refresh(true);
  };
}
