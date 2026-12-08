import { $, esc, fmt } from '../../core/dom.js';
import { repo } from '../../core/repo.js';
import { onStatus } from '../../core/sync.js';
import { confirmDialog } from '../../ui/confirm.js';
import { bindBadges } from '../../ui/sync-badge.js';
import { touchNote } from './recent.js';

const CATS = ['Work', 'Study', 'Personal'];
const notes = repo('notes');
let root, items = [], q = '', cat = 'All', editing = null, timer = null;

export async function mountNotes(el) {
  root = el;
  onStatus((s) => { if (s === 'synced' && !editing) refresh(); });
  document.addEventListener('orbit:reset', () => { editing = null; q = ''; cat = 'All'; refresh(); });
  document.addEventListener('orbit:quick', (e) => { if (e.detail === 'note') openEditor({ title: '', body: '', category: 'Personal', tags: [], pinned: false }); });
  document.addEventListener('orbit:open-note', (e) => { const n = items.find((x) => x.id === e.detail); if (n) openEditor(n); });
  await refresh();
}

async function refresh() {
  items = await notes.list();
  if (!editing) renderList();
}

function renderList() {
  const t = q.toLowerCase();
  const shown = items
    .filter((n) => (cat === 'All' || n.category === cat) && (!t || (n.title + ' ' + n.body + ' ' + n.tags.join(' ')).toLowerCase().includes(t)))
    .sort((a, b) => (b.pinned - a.pinned) || b.updated_at.localeCompare(a.updated_at));
  root.innerHTML =
    '<header class="screen-header row-between"><h1>Notes</h1><span data-sync></span></header>' +
    `<input class="input" data-q type="search" placeholder="Search notes" value="${esc(q)}" aria-label="Search notes">` +
    `<div class="chips">${['All', ...CATS].map((c) => `<button class="chip ${c === cat ? 'is-selected' : ''}" data-cat="${c}">${c}</button>`).join('')}</div>` +
    (shown.length
      ? `<div class="card">${shown.map((n) => `<div class="item"><button class="grow" data-open="${n.id}"><div class="t">${n.pinned ? '<span class="pin">Pinned</span> ' : ''}${esc(n.title || 'Untitled')}</div><div class="m">${esc((n.body || '').slice(0, 90))}</div><div class="m">${esc(n.category)} \u00b7 ${fmt(n.updated_at)}${n.tags.length ? ' \u00b7 ' + n.tags.map((x) => '#' + esc(x)).join(' ') : ''}</div></button></div>`).join('')}</div>`
      : `<div class="empty"><strong>${items.length ? 'No matching notes' : 'No notes yet'}</strong>${items.length ? 'Try another search or category.' : 'Tap + to write your first note.'}</div>`) +
    '<button class="fab" data-new aria-label="New note">+</button>';
  bindBadges(root);
  $('[data-new]', root).onclick = () => openEditor({ title: '', body: '', category: 'Personal', tags: [], pinned: false });
  const input = $('[data-q]', root);
  input.oninput = () => { q = input.value; const pos = input.selectionStart; renderList(); const n = $('[data-q]', root); n.focus(); n.setSelectionRange(pos, pos); };
  root.querySelectorAll('[data-cat]').forEach((b) => { b.onclick = () => { cat = b.dataset.cat; renderList(); }; });
  root.querySelectorAll('[data-open]').forEach((b) => { b.onclick = () => openEditor(items.find((n) => n.id === b.dataset.open)); });
}

function openEditor(note) {
  editing = { ...note };
  touchNote(note.id);
  root.innerHTML =
    '<header class="screen-header row-between"><div><button class="link" data-close>\u2039 Notes</button><h1>Note</h1></div><span data-sync></span></header>' +
    '<div class="stack">' +
    `<input class="input" data-f="title" maxlength="120" placeholder="Title" value="${esc(editing.title)}" aria-label="Title">` +
    `<textarea class="input" data-f="body" placeholder="Write something\u2026" aria-label="Note text">${esc(editing.body)}</textarea>` +
    `<select class="input" data-f="category" aria-label="Category">${CATS.map((c) => `<option ${c === editing.category ? 'selected' : ''}>${c}</option>`).join('')}</select>` +
    `<input class="input" data-f="tags" maxlength="120" placeholder="Tags, separated by commas" value="${esc(editing.tags.join(', '))}" aria-label="Tags">` +
    `<div class="row"><button class="btn btn-ghost" data-pin>${editing.pinned ? 'Unpin' : 'Pin note'}</button>${editing.id ? '<button class="btn btn-ghost" data-del>Delete</button>' : ''}</div>` +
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
    if (!editing.id && !editing.title && !editing.body) return;
    editing = await notes.save(editing);
    const s = $('[data-saved]', root); if (s) s.textContent = 'Saved \u00b7 ' + fmt(editing.updated_at);
  };
  root.querySelectorAll('[data-f]').forEach((i) => { i.oninput = i.onchange = () => { clearTimeout(timer); timer = setTimeout(save, 600); }; });
  $('[data-pin]', root).onclick = async () => { editing.pinned = !editing.pinned; await save(); $('[data-pin]', root).textContent = editing.pinned ? 'Unpin' : 'Pin note'; };
  $('[data-close]', root).onclick = async () => { await save(); editing = null; await refresh(); };
  const del = $('[data-del]', root);
  if (del) del.onclick = async () => {
    if (!(await confirmDialog('Delete this note? This cannot be undone.'))) return;
    clearTimeout(timer); await notes.remove(editing.id); editing = null; await refresh();
  };
}
