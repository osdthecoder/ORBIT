import { $, esc } from '../../core/dom.js';
import { repo } from '../../core/repo.js';
import { go } from '../../core/router.js';
import { onStatus } from '../../core/sync.js';
import { confirmDialog } from '../../ui/confirm.js';
import { bindBadges } from '../../ui/sync-badge.js';
import { skeleton } from '../../ui/skeleton.js';
import { safePhoto, pickPrimary, validate } from './logic.js';
import { resizeToDataUrl } from './photo.js';

const mRepo = repo('motivations'), gRepo = repo('goals');
let root, items = [], goals = [], openId = null, creating = false, loaded = false;

export async function mountMotivation(el) {
  root = el;
  render();
  onStatus((s) => { if (s === 'synced') refresh(); });
  document.addEventListener('orbit:data', (e) => { if (e.detail === 'motivations' || e.detail === 'goals') refresh(); });
  document.addEventListener('orbit:reset', () => { openId = null; creating = false; refresh(true); });
  document.addEventListener('orbit:quick', (e) => { if (e.detail === 'motivation') { openId = null; creating = true; render(true); } });
  await refresh();
}

async function refresh(force = false) {
  [items, goals] = await Promise.all([mRepo.list(), gRepo.list()]);
  goals = goals.filter((g) => g.status === 'active');
  loaded = true;
  render(force);
}

function render(force = false) {
  const el = document.activeElement;
  if (!force && (openId || creating) && root.contains(el) && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) return;
  if (!loaded) { root.innerHTML = skeleton(3); return; }
  if (creating) return renderForm({ title: '', message: '', photo: '', goal_id: null, is_primary: !items.length });
  const m = openId && items.find((x) => x.id === openId);
  if (m) return renderForm(m);
  renderList();
}

function renderList() {
  const primary = pickPrimary(items);
  root.innerHTML =
    '<header class="screen-header row-between"><div><button class="link" data-back>\u2039 Home</button><h1>Motivation</h1></div><span data-sync></span></header>' +
    '<button class="btn btn-primary btn-block" data-add>Add photo and words</button>' +
    (items.length ? items.map((m) => {
      const p = safePhoto(m.photo);
      return `<button class="card mot-card" data-open="${m.id}">${p ? `<img class="mot-thumb" src="${p}" alt="">` : '<div class="mot-thumb mot-empty" aria-hidden="true"></div>'}<div class="mot-body"><div class="t">${esc(m.title || 'My motivation')}${primary && primary.id === m.id ? '<span class="tag">On Home</span>' : ''}</div><div class="m">${esc((m.message || '').slice(0, 110))}</div></div></button>`;
    }).join('')
      : '<div class="empty"><strong>What keeps you going?</strong>Add a photo of a person or thing that motivates you, and write why in your own words. It will greet you on Home.</div>') +
    '<button class="fab" data-new aria-label="Add motivation">+</button>';
  bindBadges(root);
  $('[data-back]', root).onclick = () => go('home');
  $('[data-new]', root).onclick = () => { creating = true; render(true); };
  root.querySelectorAll('[data-add]').forEach((b) => { b.onclick = () => { creating = true; render(true); }; });
  root.querySelectorAll('[data-open]').forEach((b) => { b.onclick = () => { openId = b.dataset.open; render(true); }; });
}

function renderForm(m) {
  const isNew = !m.id, draft = { ...m };
  const preview = () => (safePhoto(draft.photo) ? `<img class="mot-hero" src="${safePhoto(draft.photo)}" alt="Your motivation photo">` : '<div class="mot-hero mot-empty" aria-hidden="true"><span>No photo yet</span></div>');
  root.innerHTML =
    `<header class="screen-header row-between"><div><button class="link" data-close>\u2039 Motivation</button><h1>${isNew ? 'New motivation' : 'Motivation'}</h1></div><span data-sync></span></header><div class="stack">` +
    `<div data-preview>${preview()}</div>` +
    '<div class="row"><button class="btn btn-ghost" data-pick>Choose photo</button><button class="btn btn-ghost" data-nophoto>Remove photo</button></div>' +
    '<input type="file" accept="image/*" data-file hidden>' +
    `<label class="field"><span>Who or what is it?</span><input class="input" data-f="title" maxlength="60" placeholder="My family, my dream, my future self" value="${esc(m.title)}"></label>` +
    `<label class="field"><span>Why does it keep you going? (your own words)</span><textarea class="input" data-f="message" maxlength="400" placeholder="Write it for the hard days">${esc(m.message)}</textarea></label>` +
    `<label class="field"><span>Linked goal (optional)</span><select class="input" data-f="goal_id"><option value="">No goal</option>${goals.map((g) => `<option value="${g.id}" ${g.id === m.goal_id ? 'selected' : ''}>${esc(g.title)}</option>`).join('')}</select></label>` +
    `<div class="chips"><button type="button" class="chip ${draft.is_primary ? 'is-selected' : ''}" data-primary>Show on Home</button></div>` +
    '<p class="msg" role="alert" hidden></p>' +
    `<div class="row"><button class="btn btn-primary" data-save>Save</button>${isNew ? '' : '<button class="btn btn-ghost" data-del>Delete</button>'}</div></div>`;
  bindBadges(root);
  const msg = (t) => { const x = $('.msg', root); x.textContent = t; x.className = 'msg msg-error'; x.hidden = !t; };
  $('[data-close]', root).onclick = () => { openId = null; creating = false; render(true); };
  const file = $('[data-file]', root);
  $('[data-pick]', root).onclick = () => file.click();
  file.onchange = async () => {
    msg('');
    try { draft.photo = await resizeToDataUrl(file.files[0]); $('[data-preview]', root).innerHTML = preview(); } catch (e) { msg(e.message); }
  };
  $('[data-nophoto]', root).onclick = () => { draft.photo = ''; $('[data-preview]', root).innerHTML = preview(); };
  $('[data-primary]', root).onclick = (e) => { draft.is_primary = !draft.is_primary; e.currentTarget.classList.toggle('is-selected', draft.is_primary); };
  let busy = false;
  $('[data-save]', root).onclick = async () => {
    if (busy) return;
    root.querySelectorAll('[data-f]').forEach((i) => { draft[i.dataset.f] = i.value.trim(); });
    draft.goal_id = draft.goal_id || null;
    const problem = validate(draft);
    if (problem) return msg(problem);
    busy = true;
    if (draft.is_primary) for (const o of items.filter((x) => x.is_primary && x.id !== draft.id)) await mRepo.save({ ...o, is_primary: false });
    await mRepo.save({ ...draft, photo: draft.photo || null });
    creating = false; openId = null; busy = false; await refresh(true);
  };
  const del = $('[data-del]', root);
  if (del) del.onclick = async () => {
    if (!(await confirmDialog('Delete this motivation and its photo? This cannot be undone.'))) return;
    await mRepo.remove(m.id); openId = null; await refresh(true);
  };
}
