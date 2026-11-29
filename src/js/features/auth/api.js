// Minimal Supabase Auth (GoTrue) REST client. No SDK, so there is nothing extra to bundle.
import { SUPABASE_URL, SUPABASE_ANON_KEY } from '../../core/config.js';

export class AuthError extends Error {
  constructor(message, status = 0, offline = false) {
    super(message);
    this.status = status;
    this.offline = offline;
  }
}

async function call(path, { method = 'POST', body, token } = {}) {
  const headers = { apikey: SUPABASE_ANON_KEY, 'Content-Type': 'application/json' };
  if (token) headers.Authorization = 'Bearer ' + token;
  let res;
  try {
    res = await fetch(SUPABASE_URL.replace(/\/$/, '') + '/auth/v1' + path, {
      method, headers, body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new AuthError('No internet connection. Check your network and try again.', 0, true);
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new AuthError(data.msg || data.error_description || data.message || 'Request failed', res.status);
  return data;
}

export const signUp = (email, password, name) =>
  call('/signup', { body: { email, password, data: name ? { display_name: name } : undefined } });
export const signIn = (email, password) => call('/token?grant_type=password', { body: { email, password } });
export const refresh = (refresh_token) => call('/token?grant_type=refresh_token', { body: { refresh_token } });
export const recover = (email) => call('/recover', { body: { email } });
export const resend = (email) => call('/resend', { body: { type: 'signup', email } });
export const verify = (type, email, token) => call('/verify', { body: { type, email, token } });
export const updatePassword = (password, token) => call('/user', { method: 'PUT', body: { password }, token });
export const signOutRemote = (token) => call('/logout', { token }).catch(() => {});
