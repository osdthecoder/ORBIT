// Only one sound at a time, and none once you leave it. Screens are hidden, not unloaded, so without this a
// recording keeps playing after you close it or switch to another feature.
export function stopAllAudio(doc = document) {
  doc.querySelectorAll('audio').forEach((a) => { try { a.pause(); } catch { /* ignore */ } });
  doc.dispatchEvent(new CustomEvent('orbit:stop-audio'));
}

export function startAudioGuard(doc = document) {
  // Starting one player pauses every other one.
  doc.addEventListener('play', (e) => {
    if (!(e.target && e.target.tagName === 'AUDIO')) return;
    doc.querySelectorAll('audio').forEach((a) => { if (a !== e.target) { try { a.pause(); } catch { /* ignore */ } } });
    doc.dispatchEvent(new CustomEvent('orbit:other-audio'));
  }, true);
  // Leaving the app stops playback too.
  doc.addEventListener('visibilitychange', () => { if (doc.hidden) stopAllAudio(doc); });
}
