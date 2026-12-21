import { $, esc, fmt } from '../../core/dom.js';
import { repo, uuid } from '../../core/repo.js';
import { onStatus } from '../../core/sync.js';
import { confirmDialog } from '../../ui/confirm.js';
import { toast } from '../../ui/toast.js';
import { bindBadges } from '../../ui/sync-badge.js';
import { resizeToDataUrl } from '../motivation/photo.js';
import { touchNote } from './recent.js';
import { VIEWS, MAX_IMAGES, normalize, blankNote, filterNotes, progress, addItem, toggleItem, setItemText, removeItem, linesToChecklist, hasLines, addImage, removeImage, canAddImage, isEmpty, snippet } from './logic.js';

const CATS = ['Work', 'Study', 'Personal'];
const LABEL = { Favourites: '\u2605 Favourites' };
const notes = repo('notes');
let root, items = [], q = '', view = 'All', editing = null, timer = null;

export async function mountNotes(el) {
  root = el;
  onStatus((s) => { if (s === 'synced' && !editing) refresh(); });
  document.addEventListener('orbit:reset', () => { editing = null; q = ''; view = 'All'; refresh(); });
  document.addEventListener('orbit:quick', (e) => { if (e.detail === 'note') openEditor(blankNote()); });
  document.addEventListener('orbit:open-note', (e) => { const n = items.find((x) => x.id === e.detail); if (n) openEditor(n); });
  await refresh();
}

async function refresh() {
  items = await notes.list();
  if (!editing) renderList();
}

function renderList() {
  const shown = filterNotes(items, { q, view });
  const card = (n) => {
    const p = progress(n);
    return `<div class="item"><button class="grow" data-open="${n.id}"><div class="t">${n.pinned ? '<span class="pin">Pinned</span> ' : ''}${n.favorite ? '<span class="star" aria-label="Favourite">\u2605</span> ' : ''}${esc(n.title || 'Untitled')}</div><div class="m">${esc(snippet(n))}</div><div class="m">${p.total ? `\u2611 ${p.done}/${p.total} \u00b7 ` : ''}${esc(n.category)} \u00b7 ${fmt(n.updated_at)}${n.tags.length ? ' \u00b7 ' + n.tags.map((x) => '#' + esc(x)).join(' ') : ''}</div></button>${n.images[0] ? `<img class="note-thumb" src="${n.images[0]}" alt="">` : ''}</div>`;
  };
  const emptyText = items.length ? (view === 'Archived' ? ['Nothing archived', 'Archived notes appear here.'] : ['No matching notes', 'Try another search or filter.']) : ['No notes yet', 'Tap + to write your first note.'];
  root.innerHTML =
    '<header class="screen-header row-between"><h1>Notes</h1><span data-sync></span></header>' +
    `<input class="input" data-q type="search" placeholder="Search notes and checklists" value="${esc(q)}" aria-label="Search notes">` +
    `<div class="chips">${VIEWS.map((c) => `<button class="chip ${c === view ? 'is-selected' : ''}" data-view="${c}">${LABEL[c] || c}</button>`).join('')}</div>` +
    (shown.length ? `<div class="card">${shown.map(card).join('')}</div>` : `<div class="empty"><strong>${emptyText[0]}</strong>${emptyText[1]}</div>`) +
    '<button class="fab" data-new aria-label="New note">+</button>';
  bindBadges(root);
  $('[data-new]', root).onclick = () => openEditor(blankNote());
  const input = $('[data-q]', root);
  input.oninput = () => { q = input.value; const pos = input.selectionStart; renderList(); const n = $('[data-q]', root); n.focus(); n.setSelectionRange(pos, pos); };
  root.querySelectorAll('[data-view]').forEach((b) => { b.onclick = () => { view = b.dataset.view; renderList(); }; });
  root.querySelectorAll('[data-open]').forEach((b) => { b.onclick = () => openEditor(items.find((n) => n.id === b.dataset.open)); });
}

function openEditor(note) {
  editing = normalize(note);
  touchNote(note.id);
  root.innerHTML =
    '<header class="screen-header row-between"><div><button class="link" data-close>\u2039 Notes</button><h1>Note</h1></div><span data-sync></span></header>' +
    '<div class="stack">' +
    `<input class="input" data-f="title" maxlength="120" placeholder="Title" value="${esc(editing.title)}" aria-label="Title">` +
    `<textarea class="input" data-f="body" placeholder="Write something\u2026" aria-label="Note text">${esc(editing.body)}</textarea>` +
    '<div class="card stack" data-cl-card></div><div class="card stack" data-img-card></div>' +
    `<select class="input" data-f="category" aria-label="Category">${CATS.map((c) => `<option ${c === editing.category ? 'selected' : ''}>${c}</option>`).join('')}</select>` +
    `<input class="input" data-f="tags" maxlength="120" placeholder="Tags, separated by commas" value="${esc(editing.tags.join(', '))}" aria-label="Tags">` +
    `<div class="row"><button class="btn btn-ghost" data-pin>${editing.pinned ? 'Unpin' : 'Pin'}</button><button class="btn btn-ghost" data-fav>${editing.favorite ? '\u2605 Favourite' : '\u2606 Favourite'}</button><button class="btn btn-ghost" data-arch>${editing.archived ? 'Unarchive' : 'Archive'}</button>${editing.id ? '<button class="btn btn-ghost" data-del>Delete</button>' : ''}</div>` +
    `<p class="saved" data-saved>${editing.id ? 'Saved \u00b7 ' + fmt(editing.updated_at) : 'Autosaves as you type.'}</p></div>`;
  bindBadges(root);

  const read = () => {
    editing.title = $('[data-f=title]', root).value.trim();
    editing.body = $('[data-f=body]', root).value;
    editing.category = $('[data-f=category]', root).value;
    editing.tags = $('[data-f=tags]', root).value.split(',').map((x) => x.trim().replace(/^#/, '')).filter(Boolean).slice(0, 10);
  };
  const save = async () => {
    clearTimeout(timer); timer = null; read();
    if (!editing.id && isEmpty(editing)) return null;
    editing = normalize(await notes.save(editing));
    const s = $('[data-saved]', root); if (s) s.textContent = 'Saved \u00b7 ' + fmt(editing.updated_at);
    return editing;
  };
  const later = () => { clearTimeout(timer); timer = setTimeout(save, 600); };
  root.querySelectorAll('[data-f]').forEach((i) => { i.oninput = i.onchange = later; });
  $('[data-f=body]', root).addEventListener('input', () => { const l = $('[data-lines]', root); if (l) l.hidden = !hasLines($('[data-f=body]', root).value); });

  // ----- checklist
  function drawChecklist() {
    const c = $('[data-cl-card]', root), p = progress(editing);
    c.innerHTML =
      `<div class="row-between"><h2>Checklist${p.total ? ` <span class="m">${p.done}/${p.total}</span>` : ''}</h2><button class="link" data-lines ${hasLines($('[data-f=body]', root).value) ? '' : 'hidden'}>Turn my lines into a checklist</button></div>` +
      editing.checklist.map((it) => `<div class="item ${it.done ? 'done' : ''}"><button class="check ${it.done ? 'on' : ''}" data-cl-toggle="${it.id}" aria-label="${it.done ? 'Untick' : 'Tick'} item">${it.done ? '\u2713' : ''}</button><input class="input ci" data-cl-text="${it.id}" maxlength="200" value="${esc(it.text)}" aria-label="Checklist item"><button class="link" data-cl-del="${it.id}" aria-label="Remove item">\u00d7</button></div>`).join('') +
      '<div class="row"><input class="input grow" data-cl-new maxlength="200" placeholder="Add an item" aria-label="New checklist item"><button class="btn btn-ghost" data-cl-add>Add</button></div>';
    const add = () => { const i = $('[data-cl-new]', c); const next = addItem(editing.checklist, uuid(), i.value); if (next === editing.checklist) return i.focus(); editing.checklist = next; later(); drawChecklist(); const n = $('[data-cl-new]', root); if (n) n.focus(); };
    $('[data-cl-add]', c).onclick = add;
    $('[data-cl-new]', c).onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); add(); } };
    c.querySelectorAll('[data-cl-toggle]').forEach((b) => { b.onclick = () => { editing.checklist = toggleItem(editing.checklist, b.dataset.clToggle); later(); drawChecklist(); }; });
    c.querySelectorAll('[data-cl-text]').forEach((i) => { i.oninput = () => { editing.checklist = setItemText(editing.checklist, i.dataset.clText, i.value); later(); }; });
    c.querySelectorAll('[data-cl-del]').forEach((b) => { b.onclick = () => { editing.checklist = removeItem(editing.checklist, b.dataset.clDel); later(); drawChecklist(); }; });
    $('[data-lines]', c).onclick = async () => {
      if (!(await confirmDialog('Move each line of your text into the checklist? The text box will be emptied.', 'Move lines'))) return;
      const box = $('[data-f=body]', root);
      editing.checklist = linesToChecklist(box.value, editing.checklist, uuid); box.value = ''; later(); drawChecklist();
    };
  }
  // ----- pictures
  function drawImages() {
    const c = $('[data-img-card]', root);
    c.innerHTML =
      `<div class="row-between"><h2>Pictures <span class="m">${editing.images.length}/${MAX_IMAGES}</span></h2><button class="btn btn-ghost" data-img-add ${canAddImage(editing) ? '' : 'disabled'}>Add picture</button></div><input type="file" accept="image/*" data-file hidden>` +
      (editing.images.length ? `<div class="thumbs">${editing.images.map((u, i) => `<div class="thumb"><img src="${u}" alt="Note picture ${i + 1}"><button class="x" data-img-del="${i}" aria-label="Remove picture ${i + 1}">\u00d7</button></div>`).join('')}</div>` : `<p class="m">Add up to ${MAX_IMAGES} pictures. They are shrunk on your phone.</p>`) +
      '<p class="msg" role="alert" hidden></p>';
    const msg = (t) => { const m = $('.msg', c); m.textContent = t; m.className = 'msg msg-error'; m.hidden = !t; };
    const file = $('[data-file]', c);
    $('[data-img-add]', c).onclick = () => file.click();
    file.onchange = async () => { try { editing = addImage(editing, await resizeToDataUrl(file.files[0])); later(); drawImages(); } catch (e) { msg(e.message); } };
    c.querySelectorAll('[data-img-del]').forEach((b) => { b.onclick = () => { editing = removeImage(editing, Number(b.dataset.imgDel)); later(); drawImages(); }; });
  }
  drawChecklist(); drawImages();

  // ----- actions
  $('[data-pin]', root).onclick = async () => { editing.pinned = !editing.pinned; await save(); $('[data-pin]', root).textContent = editing.pinned ? 'Unpin' : 'Pin'; };
  $('[data-fav]', root).onclick = async () => { editing.favorite = !editing.favorite; await save(); $('[data-fav]', root).textContent = editing.favorite ? '\u2605 Favourite' : '\u2606 Favourite'; };
  $('[data-arch]', root).onclick = async () => {
    editing.archived = !editing.archived;
    const saved = await save();
    if (!saved) { editing.archived = false; return; }
    const now = saved.archived;
    editing = null; await refresh();
    toast(now ? 'Note archived' : 'Note restored', 'Undo', async () => { await notes.save({ ...saved, archived: !now }); await refresh(); });
  };
  $('[data-close]', root).onclick = async () => { await save(); editing = null; await refresh(); };
  const del = $('[data-del]', root);
  if (del) del.onclick = async () => {
    if (!(await confirmDialog('Delete this note? This cannot be undone.'))) return;
    clearTimeout(timer); await notes.remove(editing.id); editing = null; await refresh();
  };
}
