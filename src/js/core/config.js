// Public values only. The anon/publishable key is designed to be public; Row Level Security protects the data.
// NEVER put a service_role or secret key in this file or anywhere in this repository.
export const SUPABASE_URL = '';       // e.g. 'https://abcdxyz.supabase.co'
export const SUPABASE_ANON_KEY = '';  // the "anon public" (or "publishable") key

export const isConfigured = () =>
  /^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/i.test(SUPABASE_URL) && SUPABASE_ANON_KEY.length > 20;
