// How the app presents "who am I": signed in to an account, or just using this phone. Pure functions.
export const greeting = (hour, name) => (hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening') + (name ? ', ' + name : '');

export function accountView(sess) {
  if (!sess || !sess.user) return { signedIn: false, name: 'This phone', detail: 'Not signed in. Your data is saved on this phone only.', letter: 'O', first: '' };
  const first = (sess.user.name || '').trim().split(/\s+/)[0] || '';
  return { signedIn: true, name: first || 'Your account', detail: sess.user.email || '', letter: (first || sess.user.email || '?')[0].toUpperCase(), first };
}
