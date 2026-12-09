/* WA Link: core logic (no DOM, no network).
   Runs in the browser and in Node for tests. Nothing here sends data anywhere. */

export const MESSAGE_MAX = 273;
export const BACKUP_KIND = 'wa-link-backup';
export const BACKUP_VERSION = 1;
export const SOURCE_TAGS = ['ig', 'tiktok', 'poster', 'bio', 'qr', 'email', 'web'];

/* Keep digits only, convert a local leading 0 to 62, and check the length.
   Returns { ok, value, error }. */
export function normalizeNumber(raw) {
  const digits = String(raw ?? '').replace(/\D/g, '');
  if (!digits) return { ok: false, error: 'Nomor belum diisi.' };
  // Check the international 00 prefix before any conversion, otherwise it is never seen.
  if (digits.startsWith('00')) return { ok: false, error: 'Gunakan format internasional tanpa 00, contoh 62812….' };
  let value = digits;
  if (value.startsWith('0')) value = '62' + value.slice(1);
  if (value.length < 9 || value.length > 15) {
    return { ok: false, error: 'Nomor harus 9 sampai 15 digit setelah kode negara.' };
  }
  return { ok: true, value };
}

export function validateMessage(text) {
  const trimmed = String(text ?? '').trim();
  if (!trimmed) return { ok: false, error: 'Pesan pembuka belum diisi.' };
  if (trimmed.length > MESSAGE_MAX) {
    return { ok: false, error: `Pesan terlalu panjang (${trimmed.length}/${MESSAGE_MAX} karakter).` };
  }
  return { ok: true, value: trimmed };
}

/* Build the wa.me link. An optional source tag is appended to the text as "(src: ig)". */
export function buildLink(number, message, src) {
  const n = normalizeNumber(number);
  if (!n.ok) throw new Error(n.error);
  // The message is optional: an empty message gives a bare wa.me link.
  let text = String(message ?? '').trim();
  if (text) {
    const m = validateMessage(text);
    if (!m.ok) throw new Error(m.error);
    text = m.value;
  }
  if (src) {
    if (!SOURCE_TAGS.includes(src)) throw new Error('Tag sumber tidak dikenal.');
    text = `${text} (src: ${src})`;
  }
  const url = `https://wa.me/${n.value}`;
  return text ? `${url}?text=${encodeURIComponent(text)}` : url;
}

/* Short fingerprint of an approved text, so the owner's approval is tied to the exact wording.
   FNV-1a 32-bit, hex. Not a security hash: it only detects a changed text. */
export function textFingerprint(text) {
  let h = 0x811c9dc5;
  const s = String(text ?? '');
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}

/* The full app state. Kept small and explicit so backups stay readable. */
export function emptyState() {
  return { number: '', messages: [], approvals: [] };
}

export function isApproved(state, text) {
  const fp = textFingerprint(text);
  return state.approvals.some((a) => a.fingerprint === fp);
}

export function approve(state, text, nowIso) {
  const fp = textFingerprint(text);
  if (isApproved(state, text)) return state;
  return { ...state, approvals: [...state.approvals, { fingerprint: fp, approved_on: nowIso }] };
}

/* Backup file: plain JSON, downloaded by the owner. */
export function exportBackup(state, nowIso) {
  return JSON.stringify(
    { kind: BACKUP_KIND, version: BACKUP_VERSION, exported_at: nowIso, data: state },
    null,
    2
  );
}

/* Accepts the current kind, and the same format written by an earlier build under another prefix
   (any "<prefix>-wa-link-backup"), so backups made before the port still open. */
export function isBackupKind(kind) {
  return typeof kind === 'string' && (kind === BACKUP_KIND || kind.endsWith('-' + BACKUP_KIND));
}

/* Validate and return a state from a backup file's text. Throws a readable Error on any problem. */
export function importBackup(text) {
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error('File bukan JSON yang valid.');
  }
  if (!parsed || !isBackupKind(parsed.kind)) throw new Error('File ini bukan cadangan WA Link.');
  if (parsed.version !== BACKUP_VERSION) throw new Error(`Versi cadangan tidak didukung (${parsed.version}).`);
  const d = parsed.data;
  if (!d || typeof d !== 'object') throw new Error('Isi cadangan rusak.');
  const state = emptyState();
  if (d.number) {
    const n = normalizeNumber(d.number);
    if (!n.ok) throw new Error('Nomor di cadangan tidak valid.');
    state.number = n.value;
  }
  if (Array.isArray(d.messages)) {
    state.messages = d.messages
      .filter((m) => m && typeof m.id === 'string' && typeof m.label === 'string' && typeof m.text === 'string')
      .map((m) => ({ id: m.id, label: m.label.slice(0, 80), text: m.text.slice(0, MESSAGE_MAX) }));
  }
  if (Array.isArray(d.approvals)) {
    state.approvals = d.approvals
      .filter((a) => a && typeof a.fingerprint === 'string' && /^[0-9a-f]{8}$/.test(a.fingerprint))
      .map((a) => ({ fingerprint: a.fingerprint, approved_on: String(a.approved_on ?? '') }));
  }
  return state;
}
