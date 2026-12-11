// Adds the Android permissions reminders need to the generated AndroidManifest.xml. Safe to run any number of times.
import fs from 'node:fs';

export const PERMISSIONS = [
  'android.permission.POST_NOTIFICATIONS',     // show notifications (Android 13+)
  'android.permission.SCHEDULE_EXACT_ALARM',   // on-time reminders (Android 12+, the user can allow it)
  'android.permission.RECEIVE_BOOT_COMPLETED', // bring reminders back after a restart
  'android.permission.VIBRATE',
  'android.permission.RECORD_AUDIO',           // recording voice notes (only when you tap Record)
  'android.permission.MODIFY_AUDIO_SETTINGS',
];

export function patchManifest(xml) {
  let out = xml;
  const added = [];
  for (const p of PERMISSIONS) {
    if (out.includes(`android:name="${p}"`)) continue;
    const i = out.indexOf('<application');
    if (i < 0) throw new Error('No <application> tag found in AndroidManifest.xml');
    const lineStart = out.lastIndexOf('\n', i) + 1;
    out = out.slice(0, lineStart) + `    <uses-permission android:name="${p}" />\n` + out.slice(lineStart);
    added.push(p);
  }
  return { xml: out, added };
}

if (process.argv[1] && process.argv[1].endsWith('patch-android.mjs')) {
  const file = 'android/app/src/main/AndroidManifest.xml';
  if (!fs.existsSync(file)) { console.log('patch-android: no Android project yet, nothing to do'); process.exit(0); }
  const { xml, added } = patchManifest(fs.readFileSync(file, 'utf8'));
  fs.writeFileSync(file, xml);
  console.log(added.length ? 'patch-android: added ' + added.join(', ') : 'patch-android: permissions already present');
}
