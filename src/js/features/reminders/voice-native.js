// Bridge to ORBIT's own Android component (VoiceAlarm) that plays a reminder's voice message at the right time,
// even with the app closed. In a browser, or if the component is switched off, everything reports "unavailable".
const cap = () => (typeof window !== 'undefined' ? window.Capacitor : undefined);
const plugin = () => cap() && cap().Plugins && cap().Plugins.VoiceAlarm;
export const available = () => !!plugin() && !!(cap().isNativePlatform ? cap().isNativePlatform() : true);
const base64Of = (dataUrl) => dataUrl.slice(dataUrl.indexOf(',') + 1);

async function ensureFiles(files) {
  const p = plugin();
  for (const [name, dataUrl] of Object.entries(files)) {
    const { exists } = await p.hasFile({ name });
    if (!exists) await p.saveAudio({ name, base64: base64Of(dataUrl) });
  }
}

// Makes the phone's voice alarms match the plan: writes missing files, sets alarms, removes unused files.
export async function syncVoice({ alarms, files }) {
  if (!available()) return { ok: false, reason: 'unavailable' };
  const p = plugin();
  try {
    await ensureFiles(files);
    const res = await p.schedule({ alarms: JSON.stringify(alarms) });
    await p.cleanup({ keep: JSON.stringify(Object.keys(files)) });
    return { ok: true, count: res.count, exact: res.exact };
  } catch (e) { return { ok: false, reason: String((e && e.message) || e) }; }
}

// One voice alarm a few seconds from now, to check the whole chain.
export async function testVoice(file, dataUrl, seconds = 10) {
  if (!available()) return { ok: false, reason: 'unavailable' };
  const p = plugin();
  try {
    await ensureFiles({ [file]: dataUrl });
    await p.schedule({ alarms: JSON.stringify([{ id: 'orbit-voice-test', at: Date.now() + seconds * 1000, file, title: 'ORBIT voice test', repeat: 'none', day: 0 }]) });
    return { ok: true };
  } catch (e) { return { ok: false, reason: String((e && e.message) || e) }; }
}
