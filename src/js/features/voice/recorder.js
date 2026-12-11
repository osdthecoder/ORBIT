import { $ } from '../../core/dom.js';
import { MAX_SECONDS, reduce, pickMime, blobToDataUrl, fmtDuration, safeAudio, micMessage } from './audio.js';

// A small recording panel. Recording only ever starts when the person taps Record.
export function createRecorder(root, { max = MAX_SECONDS, limit, onDone, onCancel }) {
  let st = { phase: 'idle', seconds: 0 }, stream = null, mr = null, chunks = [], timer = null, url = '', error = '';
  const release = () => { clearInterval(timer); timer = null; if (stream) { stream.getTracks().forEach((t) => t.stop()); stream = null; } };

  function draw() {
    const err = error ? `<p class="msg msg-error" role="alert">${error}</p>` : '';
    if (st.phase === 'idle') root.innerHTML = `<div class="card stack rec"><p class="m">Recording starts only when you tap Record. Up to ${max} seconds.</p>${err}<div class="row"><button class="btn btn-primary" data-rec-start>Record</button><button class="btn btn-ghost" data-rec-cancel>Cancel</button></div></div>`;
    else if (st.phase === 'recording' || st.phase === 'paused') root.innerHTML = `<div class="card stack rec"><div class="rec-time ${st.phase}" aria-live="off">${fmtDuration(st.seconds)} <small>/ ${fmtDuration(max)}</small></div><p class="m">${st.phase === 'paused' ? 'Paused' : 'Recording\u2026'}</p><div class="row">${st.phase === 'paused' ? '<button class="btn btn-ghost" data-rec-resume>Resume</button>' : '<button class="btn btn-ghost" data-rec-pause>Pause</button>'}<button class="btn btn-primary" data-rec-stop>Stop</button></div></div>`;
    else root.innerHTML = `<div class="card stack rec"><p class="m">Listen, then keep it or record again (${fmtDuration(st.seconds)}).</p>${err}${url ? `<audio controls preload="metadata" src="${url}"></audio>` : ''}<div class="row"><button class="btn btn-primary" data-rec-use ${url ? '' : 'disabled'}>Use this recording</button><button class="btn btn-ghost" data-rec-again>Record again</button><button class="btn btn-ghost" data-rec-cancel>Cancel</button></div></div>`;
    const on = (sel, fn) => { const b = $(sel, root); if (b) b.onclick = fn; };
    on('[data-rec-start]', start); on('[data-rec-pause]', pause); on('[data-rec-resume]', resume); on('[data-rec-stop]', stop);
    on('[data-rec-cancel]', cancel); on('[data-rec-again]', again);
    on('[data-rec-use]', () => { const s = st.seconds; release(); onDone(url, s); });
  }

  async function start() {
    error = '';
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch (e) { error = micMessage(e); return draw(); }
    const mime = pickMime(globalThis.MediaRecorder);
    chunks = [];
    mr = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
    mr.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
    mr.onstop = finish;
    mr.start(1000);
    st = reduce(st, { t: 'start' }, max);
    timer = setInterval(() => { st = reduce(st, { t: 'tick' }, max); if (st.phase === 'review') { stopRecorder(); return; } draw(); }, 1000);
    draw();
  }
  const pause = () => { if (mr && mr.pause) mr.pause(); st = reduce(st, { t: 'pause' }, max); draw(); };
  const resume = () => { if (mr && mr.resume) mr.resume(); st = reduce(st, { t: 'resume' }, max); draw(); };
  function stopRecorder() { clearInterval(timer); if (mr && mr.state !== 'inactive') mr.stop(); else finish(); }
  function stop() { st = reduce(st, { t: 'stop' }, max); stopRecorder(); }
  async function finish() {
    release();
    st = { ...st, phase: 'review' };
    try {
      const blob = new Blob(chunks, { type: (mr && mr.mimeType) || 'audio/webm' });
      const data = await blobToDataUrl(blob);
      url = safeAudio(data, limit);
      error = url ? '' : 'That recording is too large. Record a shorter one.';
    } catch { url = ''; error = 'Could not save that recording. Please try again.'; }
    draw();
  }
  function again() { url = ''; error = ''; st = reduce(st, { t: 'discard' }, max); draw(); }
  function cancel() { release(); if (mr && mr.state && mr.state !== 'inactive') { mr.onstop = null; mr.stop(); } onCancel && onCancel(); }
  document.addEventListener('visibilitychange', () => { if (document.hidden && (st.phase === 'recording' || st.phase === 'paused')) stop(); });
  draw();
  return { destroy: cancel };
}
