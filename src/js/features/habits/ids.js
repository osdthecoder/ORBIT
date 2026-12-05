// One log per habit per day. The id is derived from habit + date, so the same day can never be saved twice,
// even from two phones or after an offline retry.
export async function logId(habitId, date) {
  const bytes = new TextEncoder().encode(habitId + '|' + date);
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)).slice(0, 16);
  h[6] = (h[6] & 0x0f) | 0x50;
  h[8] = (h[8] & 0x3f) | 0x80;
  const x = [...h].map((b) => b.toString(16).padStart(2, '0')).join('');
  return `${x.slice(0, 8)}-${x.slice(8, 12)}-${x.slice(12, 16)}-${x.slice(16, 20)}-${x.slice(20)}`;
}
