// Prepares the generated Android project: permissions for reminders and voice, plus ORBIT's own voice component.
// Safe to run any number of times. If the voice files are missing it still adds the permissions and the build goes on without them.
import fs from 'node:fs';
import path from 'node:path';

export const PERMISSIONS = [
  'android.permission.POST_NOTIFICATIONS',     // show notifications (Android 13+)
  'android.permission.SCHEDULE_EXACT_ALARM',   // on-time reminders (Android 12+, the user can allow it)
  'android.permission.RECEIVE_BOOT_COMPLETED', // bring reminders back after a restart
  'android.permission.VIBRATE',
  'android.permission.RECORD_AUDIO',           // recording voice notes (only when you tap Record)
  'android.permission.MODIFY_AUDIO_SETTINGS',
];
export const NATIVE_PERMISSIONS = [
  'android.permission.FOREGROUND_SERVICE',                // play a voice message while the app is closed
  'android.permission.FOREGROUND_SERVICE_MEDIA_PLAYBACK',
  'android.permission.WAKE_LOCK',
];
export const JAVA_FILES = ['VoiceAlarmPlugin', 'VoiceAlarmReceiver', 'VoiceBootReceiver', 'VoicePlayService', 'MainActivity'];

export const components = (pkg) => `    <receiver android:name="${pkg}.VoiceAlarmReceiver" android:exported="false" />
    <receiver android:name="${pkg}.VoiceBootReceiver" android:exported="true">
        <intent-filter>
            <action android:name="android.intent.action.BOOT_COMPLETED" />
        </intent-filter>
    </receiver>
    <service android:name="${pkg}.VoicePlayService" android:exported="false" android:foregroundServiceType="mediaPlayback" />
`;

export function patchManifest(xml, opts = {}) {
  let out = xml;
  const added = [];
  for (const p of opts.native ? [...PERMISSIONS, ...NATIVE_PERMISSIONS] : PERMISSIONS) {
    if (out.includes(`android:name="${p}"`)) continue;
    const i = out.indexOf('<application');
    if (i < 0) throw new Error('No <application> tag found in AndroidManifest.xml');
    const lineStart = out.lastIndexOf('\n', i) + 1;
    out = out.slice(0, lineStart) + `    <uses-permission android:name="${p}" />\n` + out.slice(lineStart);
    added.push(p);
  }
  if (opts.native && !out.includes('VoiceAlarmReceiver')) {
    const end = out.indexOf('</application>');
    if (end < 0) throw new Error('No </application> tag found in AndroidManifest.xml');
    const lineStart = out.lastIndexOf('\n', end) + 1;
    out = out.slice(0, lineStart) + components(opts.pkg) + out.slice(lineStart);
    added.push('voice components');
  }
  return { xml: out, added };
}

export const missingTemplates = (root) => JAVA_FILES.filter((n) => !fs.existsSync(path.join(root, 'tools/android', n + '.java.txt')));

// Copies ORBIT's Android voice component into the generated project (MainActivity registers it).
export function installNative(root, pkg) {
  const dest = path.join(root, 'android/app/src/main/java', ...pkg.split('.'));
  fs.mkdirSync(dest, { recursive: true });
  for (const n of JAVA_FILES) {
    const src = fs.readFileSync(path.join(root, 'tools/android', n + '.java.txt'), 'utf8');
    fs.writeFileSync(path.join(dest, n + '.java'), src.replace(/__PACKAGE__/g, pkg));
  }
  return JAVA_FILES.map((n) => n + '.java');
}

// Everything the build does to the Android project. `native` = the voice component is switched on.
export function applyAll(root, native) {
  const manifest = path.join(root, 'android/app/src/main/AndroidManifest.xml');
  if (!fs.existsSync(manifest)) return { skipped: true };
  const cfg = JSON.parse(fs.readFileSync(path.join(root, 'capacitor.config.json'), 'utf8'));
  const missing = native ? missingTemplates(root) : [];
  const useNative = native && missing.length === 0;
  const installed = useNative ? installNative(root, cfg.appId) : [];
  const { xml, added } = patchManifest(fs.readFileSync(manifest, 'utf8'), { native: useNative, pkg: cfg.appId });
  fs.writeFileSync(manifest, xml);
  return { skipped: false, added, installed, missing, useNative };
}

if (process.argv[1] && process.argv[1].endsWith('patch-android.mjs')) {
  const native = fs.existsSync('tools/native-voice.on');
  const r = applyAll('.', native);
  if (r.skipped) console.log('patch-android: no Android project yet, nothing to do');
  else {
    if (native && r.missing.length) console.log('patch-android: WARNING voice files are missing (' + r.missing.join(', ') + '). Building WITHOUT the voice component. Upload the fix ZIP to restore them.');
    console.log('patch-android: voice component ' + (r.useNative ? 'ON' : 'OFF') + '; ' + (r.added.length ? 'added ' + r.added.join(', ') : 'nothing new to add') + (r.installed.length ? '; installed ' + r.installed.join(', ') : ''));
  }
}
