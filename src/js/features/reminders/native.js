// Bridge to Android's notification system (Capacitor Local Notifications). In a normal browser everything reports "unavailable".
const cap = () => (typeof window !== 'undefined' ? window.Capacitor : undefined);
const plugin = () => cap() && cap().Plugins && cap().Plugins.LocalNotifications;
export const available = () => !!plugin() && !!(cap().isNativePlatform ? cap().isNativePlatform() : true);
const CHANNEL = 'orbit-reminders';
const EVERY = { daily: 'day', weekly: 'week', monthly: 'month' };

export async function permission() {
  if (!available()) return 'unavailable';
  try { return (await plugin().checkPermissions()).display; } catch { return 'unavailable'; }
}
export async function requestPermission() {
  if (!available()) return 'unavailable';
  try { return (await plugin().requestPermissions()).display; } catch { return 'denied'; }
}
export async function exactAllowed() {
  const p = plugin();
  if (!available() || !p.checkExactNotificationSetting) return null;
  try { return (await p.checkExactNotificationSetting()).exact_alarm === 'granted'; } catch { return null; }
}
export async function openExactSettings() {
  const p = plugin();
  if (available() && p.changeExactNotificationSetting) { try { await p.changeExactNotificationSetting(); } catch { /* ignore */ } }
}

export async function setup(onAction) {
  const p = plugin();
  if (!available()) return;
  try {
    if (p.createChannel) await p.createChannel({ id: CHANNEL, name: 'Reminders', description: 'ORBIT reminders', importance: 4, visibility: 1, vibration: true });
    if (p.registerActionTypes) await p.registerActionTypes({ types: [{ id: 'REMINDER', actions: [{ id: 'snooze', title: 'Snooze 10 min' }, { id: 'done', title: 'Done' }] }] });
    if (p.addListener) await p.addListener('localNotificationActionPerformed', (e) => onAction({ action: e.actionId, rid: e.notification && e.notification.extra && e.notification.extra.rid }));
  } catch { /* notifications stay best-effort */ }
}

// Replaces everything scheduled with the current plan.
export async function applySchedule(plan) {
  const p = plugin();
  if (!available()) return { ok: false, reason: 'unavailable' };
  try {
    const pending = await p.getPending();
    if (pending && pending.notifications && pending.notifications.length) await p.cancel({ notifications: pending.notifications.map((n) => ({ id: n.id })) });
    if (!plan.length) return { ok: true, count: 0 };
    await p.schedule({ notifications: plan.map((n) => ({
      id: n.id, title: n.title, body: n.body, channelId: CHANNEL, actionTypeId: 'REMINDER', extra: n.extra,
      schedule: { at: n.at, allowWhileIdle: true, ...(EVERY[n.repeat] ? { every: EVERY[n.repeat] } : {}) },
    })) });
    return { ok: true, count: plan.length };
  } catch (e) { return { ok: false, reason: String(e && e.message || e) }; }
}

// A one-off check: shows a notification a few seconds from now.
export async function sendTest(seconds = 10) {
  const p = plugin();
  if (!available()) return { ok: false, reason: 'unavailable' };
  try {
    await p.schedule({ notifications: [{ id: 2147483000, title: 'ORBIT test reminder', body: 'If you can see this, reminders work.', channelId: CHANNEL, schedule: { at: new Date(Date.now() + seconds * 1000), allowWhileIdle: true } }] });
    return { ok: true };
  } catch (e) { return { ok: false, reason: String(e && e.message || e) }; }
}
