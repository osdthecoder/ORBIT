export const isEmail = (v) => v.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);

export function passwordIssue(v) {
  if (v.length < 8) return 'Use at least 8 characters.';
  if (!/[A-Za-z]/.test(v) || !/\d/.test(v)) return 'Include at least one letter and one number.';
  return '';
}

export const cleanName = (v) => v.replace(/\s+/g, ' ').trim().slice(0, 60);
export const isCode = (v) => /^\d{6,8}$/.test(v);
