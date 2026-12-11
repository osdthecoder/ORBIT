// Sound helpers. Recordings are stored as small text (base64) so they sync like everything else.
export const MAX_SECONDS = 60;
export const MAX_AUDIO_CHARS = 900000;        // library and reminders (about 650 KB of sound)
export const MAX_VAULT_AUDIO_CHARS = 450000;  // vault entries are encrypted first, which makes them larger
export const MAX_UPLOAD_BYTES = 650000;

const SAFE = /^data:audio\/(webm|ogg|mp4|mpeg|mp3|wav|x-wav|wave|aac|x-m4a|m4a|opus|3gpp|amr)(;codecs=[A-Za-z0-9.,=-]+)?;base64,[A-Za-z0-9+/=]+$/;
// Only well-formed audio data URLs are ever used as a player source.
export const safeAudio = (s, max = MAX_AUDIO_CHARS) => (typeof s === 'string' && s.length <= max && SAFE.test(s) ? s : '');

export const pickMime = (MR) => ['audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus', 'audio/mp4'].find((m) => MR && MR.isTypeSupported && MR.isTypeSupported(m)) || '';
export const fmtDuration = (s) => { const n = Math.max(0, Math.round(s || 0)); return `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`; };
export const sizeKB = (dataUrl) => Math.round((dataUrl.length * 0.75) / 1024);
export const cleanName = (s, fallback) => (String(s || '').replace(/\s+/g, ' ').trim().slice(0, 60) || fallback);
export const defaultName = (d = new Date()) => 'Voice note ' + d.toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });

export function checkUpload(file) {
  if (!file) return 'Choose an audio file.';
  if (!String(file.type).startsWith('audio/')) return 'That is not an audio file. Try mp3, m4a, wav, ogg or aac.';
  if (file.size > MAX_UPLOAD_BYTES) return 'That file is too large (' + Math.round(file.size / 1024) + ' KB). The limit is about ' + Math.round(MAX_UPLOAD_BYTES / 1024) + ' KB, roughly a minute of voice.';
  return '';
}

export async function blobToDataUrl(blob) {
  const u8 = new Uint8Array(await blob.arrayBuffer());
  let s = '';
  for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode(...u8.subarray(i, i + 0x8000));
  return `data:${blob.type || 'audio/webm'};base64,${btoa(s)}`;
}

export function audioDuration(dataUrl) {
  return new Promise((ok) => {
    try { const a = new Audio(); a.preload = 'metadata'; a.onloadedmetadata = () => ok(Number.isFinite(a.duration) ? a.duration : 0); a.onerror = () => ok(-1); a.src = dataUrl; } catch { ok(0); }
  });
}

// Recorder state machine: idle -> recording <-> paused -> review. Seconds only count while recording.
export function reduce(st, ev, max = MAX_SECONDS) {
  switch (ev.t) {
    case 'start': return st.phase === 'idle' ? { phase: 'recording', seconds: 0 } : st;
    case 'pause': return st.phase === 'recording' ? { ...st, phase: 'paused' } : st;
    case 'resume': return st.phase === 'paused' ? { ...st, phase: 'recording' } : st;
    case 'tick': { if (st.phase !== 'recording') return st; const seconds = st.seconds + 1; return seconds >= max ? { phase: 'review', seconds: max } : { ...st, seconds }; }
    case 'stop': return st.phase === 'recording' || st.phase === 'paused' ? { ...st, phase: 'review' } : st;
    case 'discard': return { phase: 'idle', seconds: 0 };
    default: return st;
  }
}

export const micMessage = (e) => (e && (e.name === 'NotAllowedError' || e.name === 'SecurityError')
  ? 'Microphone is blocked. Allow it in Android Settings > Apps > ORBIT > Permissions > Microphone.'
  : e && e.name === 'NotFoundError' ? 'No microphone was found on this device.' : 'Could not start the microphone. Please try again.');
