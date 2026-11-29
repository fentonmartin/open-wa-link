// Core logic for WA Link. No DOM and no network calls, so it runs in the
// browser and in Node for tests. Nothing here sends data anywhere.

export const MESSAGE_MAX = 273;

// Country code used when a number starts with a local trunk prefix "0".
export const DEFAULT_COUNTRY_CODE = '62';

// Keep digits only, convert a local leading 0 to the country code, then check the length.
// Returns { ok, value } or { ok: false, error }.
export function normalizeNumber(raw) {
  const digits = String(raw ?? '').replace(/\D/g, '');
  if (!digits) return { ok: false, error: 'Enter a phone number.' };
  // Check the international 00 prefix before any conversion, otherwise it is never seen.
  if (digits.startsWith('00')) {
    return { ok: false, error: 'Use international format without 00, for example 62812....' };
  }
  let value = digits;
  if (value.startsWith('0')) value = DEFAULT_COUNTRY_CODE + value.slice(1);
  if (value.length < 9 || value.length > 15) {
    return { ok: false, error: 'The number must be 9 to 15 digits including the country code.' };
  }
  return { ok: true, value };
}

// Trim and check the optional pre-filled message.
export function validateMessage(text) {
  const trimmed = String(text ?? '').trim();
  if (!trimmed) return { ok: true, value: '' };
  if (trimmed.length > MESSAGE_MAX) {
    return { ok: false, error: `Message is too long (${trimmed.length}/${MESSAGE_MAX} characters).` };
  }
  return { ok: true, value: trimmed };
}

// Build the wa.me link. An empty message gives a bare wa.me link.
export function buildLink(number, message) {
  const n = normalizeNumber(number);
  if (!n.ok) throw new Error(n.error);
  const m = validateMessage(message);
  if (!m.ok) throw new Error(m.error);
  const url = `https://wa.me/${n.value}`;
  return m.value ? `${url}?text=${encodeURIComponent(m.value)}` : url;
}
