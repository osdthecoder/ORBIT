export const MIN_PASSWORD = 8;
export const MAX_ATTEMPTS = 5;

export function passwordProblem(pw, confirm) {
  if (pw.length < MIN_PASSWORD) return `Use at least ${MIN_PASSWORD} characters.`;
  if (!/[A-Za-z]/.test(pw) || !/\d/.test(pw)) return 'Include at least one letter and one number.';
  if (confirm !== undefined && pw !== confirm) return 'The two passwords do not match.';
  return '';
}

// Wrong guesses slow down: after 5 misses, wait 30 seconds, then 60, 120... (this phone only).
export const waitSeconds = (fails) => (fails < MAX_ATTEMPTS ? 0 : Math.min(600, 30 * 2 ** (Math.floor(fails / MAX_ATTEMPTS) - 1)));

export const snippet = (s, n = 80) => (s.length > n ? s.slice(0, n) + '\u2026' : s);
