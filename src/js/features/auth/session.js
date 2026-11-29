import { store } from '../../core/storage.js';
import * as api from './api.js';

const KEY = 'session';
let current = store.get(KEY);

export const getSession = () => current;

export function setFromApi(d) {
  current = {
    access_token: d.access_token,
    refresh_token: d.refresh_token,
    expires_at: Math.floor(Date.now() / 1000) + (d.expires_in || 3600),
    user: { id: d.user.id, email: d.user.email, name: d.user.user_metadata?.display_name || '' },
  };
  store.set(KEY, current);
  return current;
}

export function clear() {
  current = null;
  store.remove(KEY);
}

// 'signed-in' | 'offline' (stored session kept, refresh not possible yet) | 'signed-out'
export async function restore() {
  if (!current) return 'signed-out';
  if (current.expires_at - 60 > Math.floor(Date.now() / 1000)) return 'signed-in';
  try {
    setFromApi(await api.refresh(current.refresh_token));
    return 'signed-in';
  } catch (e) {
    if (e.offline) return 'offline';
    clear();
    return 'signed-out';
  }
}

export async function signOut() {
  const token = current?.access_token;
  clear();
  if (token) await api.signOutRemote(token);
}
