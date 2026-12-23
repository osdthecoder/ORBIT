// Drag-to-reorder for a list: grab a handle, move your finger, let go. Rows make room as you go.
export const moveIndex = (arr, from, to) => { const o = [...arr]; const [x] = o.splice(from, 1); o.splice(to, 0, x); return o; };

// Where the dragged row would land: `mids` are the rows' centres, `center` is the dragged row's current centre.
export function targetIndex(mids, from, center) {
  let to = from;
  mids.forEach((m, i) => { if (i > from && center > m) to = Math.max(to, i); if (i < from && center < m) to = Math.min(to, i); });
  return to;
}

export function enableDragSort(container, { rowSelector, handleSelector, idOf, onDone }) {
  container.querySelectorAll(handleSelector).forEach((h) => {
    h.addEventListener('pointerdown', (e) => {
      const rows = [...container.querySelectorAll(rowSelector)], row = h.closest(rowSelector), from = rows.indexOf(row);
      if (from < 0) return;
      e.preventDefault();
      if (h.setPointerCapture) h.setPointerCapture(e.pointerId);
      const rects = rows.map((r) => r.getBoundingClientRect()), mids = rects.map((r) => r.top + r.height / 2), height = rects[from].height, startY = e.clientY;
      let to = from;
      row.classList.add('dragging');
      const move = (ev) => {
        const dy = ev.clientY - startY;
        row.style.transform = `translateY(${dy}px)`;
        to = targetIndex(mids, from, mids[from] + dy);
        rows.forEach((r, i) => { if (i === from) return; const shift = from < to && i > from && i <= to ? -height : from > to && i < from && i >= to ? height : 0; r.style.transition = 'transform 0.15s'; r.style.transform = shift ? `translateY(${shift}px)` : ''; });
      };
      const end = (ev) => {
        h.removeEventListener('pointermove', move); h.removeEventListener('pointerup', end); h.removeEventListener('pointercancel', end);
        rows.forEach((r) => { r.style.transform = ''; r.style.transition = ''; r.classList.remove('dragging'); });
        if (ev.type === 'pointerup' && to !== from) onDone(moveIndex(rows.map(idOf), from, to));
      };
      h.addEventListener('pointermove', move); h.addEventListener('pointerup', end); h.addEventListener('pointercancel', end);
    });
  });
}
