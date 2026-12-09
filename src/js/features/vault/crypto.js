// Vault encryption: everything is encrypted on the phone with a key made from the password.
// The password and key are never stored or sent. Lose the password and the data cannot be recovered.
const enc = new TextEncoder(), dec = new TextDecoder();
export const ITERATIONS = 210000;
const VERIFY = 'orbit-vault-ok';

export const toB64 = (u8) => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode(...u8.subarray(i, i + 0x8000)); return btoa(s); };
export const fromB64 = (b) => Uint8Array.from(atob(b), (c) => c.charCodeAt(0));

export async function deriveKey(password, saltB64, iterations = ITERATIONS) {
  const base = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: fromB64(saltB64), iterations, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}

// "iv.ciphertext" in base64. A fresh random IV every time.
export async function encryptText(key, text) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(text)));
  return toB64(iv) + '.' + toB64(ct);
}

export async function decryptText(key, packed) {
  const [iv, ct] = String(packed).split('.');
  if (!iv || !ct) throw new Error('bad data');
  return dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromB64(iv) }, key, fromB64(ct)));
}

export async function createVault(password) {
  const salt = toB64(crypto.getRandomValues(new Uint8Array(16)));
  const key = await deriveKey(password, salt, ITERATIONS);
  return { key, meta: { salt, iterations: ITERATIONS, verifier: await encryptText(key, VERIFY) } };
}

// Returns the key if the password is right, otherwise null.
export async function unlockVault(meta, password) {
  try {
    const key = await deriveKey(password, meta.salt, meta.iterations);
    return (await decryptText(key, meta.verifier)) === VERIFY ? key : null;
  } catch { return null; }
}
