/* WA Link: UI. Data lives in localStorage only. No fetch, no XHR, no beacons.
   Bilingual (ID default / EN): static text uses data-id / data-en, dynamic text uses M below.
   The language itself is switched by assets/site.js, which sets <html lang>; we follow it. */
import {
  normalizeNumber, validateMessage, buildLink, textFingerprint,
  emptyState, approve, isApproved, exportBackup, importBackup, MESSAGE_MAX,
  BACKUP_KIND, BACKUP_VERSION,
} from './link.js';

const KEY = 'wa-link:v1';
const ACK_KEY = 'wa-link:ack:v1';
const $ = (id) => document.getElementById(id);
const root = document.documentElement;
let state = load();

/* ---------- Language ---------- */
const lang = () => (root.lang === 'en' ? 'en' : 'id');
const M = {
  saved: { id: (n) => `Tersimpan: ${n}`, en: (n) => `Saved: ${n}` },
  added: { id: 'Pesan ditambahkan. Centang "Saya setuju" di bawahnya agar bisa dipakai.', en: 'Message added. Tick "I approve" below it so it can be used.' },
  updated: { id: 'Pesan diperbarui. Karena teksnya berubah, setujui lagi.', en: 'Message updated. Because the text changed, approve it again.' },
  addBtn: { id: 'Tambah Pesan', en: 'Add Message' },
  saveBtn: { id: 'Simpan Perubahan', en: 'Save Changes' },
  edit: { id: 'Ubah', en: 'Edit' },
  badgeOk: { id: 'Disetujui', en: 'Approved' },
  badgeNo: { id: 'Belum disetujui', en: 'Not approved' },
  doneMsgs: { id: (n) => `${n} pesan disetujui`, en: (n) => `${n} approved` },
  hintNumber: { id: 'Mulai dari langkah 1: simpan nomor WhatsApp Anda.', en: 'Start with step 1: save your WhatsApp number.' },
  hintNoMsg: { id: 'Belum ada pesan yang disetujui, jadi tautan akan membuka chat kosong. Tambah dan setujui pesan di langkah 2 jika ingin pesan terisi otomatis.', en: 'No approved message yet, so the link will open an empty chat. Add and approve a message in step 2 to prefill it.' },
  hintReady: { id: 'Siap. Pilih pesan, lalu buat tautan.', en: 'Ready. Pick a message, then build the link.' },
  delMsg: { id: 'Hapus pesan ini?', en: 'Delete this message?' },
  noMsgs: { id: 'Belum ada pesan.', en: 'No messages yet.' },
  del: { id: 'Hapus', en: 'Delete' },
  approveText: { id: 'Saya setuju teks ini', en: 'I approve this text' },
  noMsgOpt: { id: 'Tanpa pesan (tautan kosong)', en: 'No message (plain link)' },
  needNumber: { id: 'Simpan nomor dulu di langkah 1.', en: 'Save the number in step 1 first.' },
  needApprove: { id: 'Setujui teks pesan ini dulu.', en: 'Approve this message text first.' },
  built: { id: 'Tautan dibuat.', en: 'Link built.' },
  copied: { id: 'Tautan disalin.', en: 'Link copied.' },
  copyFail: { id: 'Tidak bisa menyalin otomatis. Salin dari teks di atas.', en: 'Could not copy automatically. Copy it from the text above.' },
  exported: { id: 'Cadangan diunduh. File ini berisi nomor Anda.', en: 'Backup downloaded. The file contains your number.' },
  tooBig: { id: 'File terlalu besar untuk cadangan.', en: 'File is too large for a backup.' },
  replaceQ: { id: 'Ganti semua data di perangkat ini dengan isi cadangan?', en: 'Replace all data on this device with the backup?' },
  restored: { id: 'Cadangan dimuat.', en: 'Backup loaded.' },
  wipeQ: { id: 'Hapus semua nomor dan pesan di perangkat ini? Ini tidak bisa dibatalkan kecuali ada cadangan.', en: 'Delete every number and message on this device? This cannot be undone unless you have a backup.' },
  wiped: { id: 'Semua data di perangkat ini dihapus.', en: 'All data on this device was deleted.' },
};
/* Messages thrown by link.js are Indonesian; map them for English readers. */
const ERR_EN = {
  'Nomor belum diisi.': 'Enter a number first.',
  'Gunakan format internasional tanpa 00, contoh 62812….': 'Use the international format without 00, e.g. 62812….',
  'Nomor harus 9 sampai 15 digit setelah kode negara.': 'The number must have 9 to 15 digits after the country code.',
  'Pesan pembuka belum diisi.': 'Enter the opening message first.',
  'Tag sumber tidak dikenal.': 'Unknown source tag.',
  'File bukan JSON yang valid.': 'The file is not valid JSON.',
  'File ini bukan cadangan WA Link.': 'This file is not a WA Link backup.',
  'Isi cadangan rusak.': 'The backup content is damaged.',
  'Nomor di cadangan tidak valid.': 'The number in the backup is not valid.',
};
function t(key, ...args) {
  const v = M[key][lang()];
  return typeof v === 'function' ? v(...args) : v;
}
function tr(msg) {
  if (lang() === 'id') return msg;
  if (ERR_EN[msg]) return ERR_EN[msg];
  let m = /^Pesan terlalu panjang \((\d+)\/(\d+) karakter\)\.$/.exec(msg);
  if (m) return `The message is too long (${m[1]}/${m[2]} characters).`;
  m = /^Versi cadangan tidak didukung \((.*)\)\.$/.exec(msg);
  if (m) return `Backup version is not supported (${m[1]}).`;
  return msg;
}
function applyI18n() {
  const l = lang();
  // innerHTML so FAQ answers may carry inline links (the content is our own markup)
  for (const el of document.querySelectorAll('[data-id]')) {
    const v = el.getAttribute('data-' + l);
    if (v !== null) el.innerHTML = v;
  }
  for (const el of document.querySelectorAll('[data-ph-id]')) {
    const v = el.getAttribute('data-ph-' + l);
    if (v !== null) { el.setAttribute('placeholder', v); el.setAttribute('aria-label', v); }
  }
  for (const el of document.querySelectorAll('.status')) paintStatus(el);
  if (!$('app').hidden) render();
}
new MutationObserver(applyI18n).observe(root, { attributes: true, attributeFilter: ['lang'] });

/* Stored data goes through the same checks as a backup file, so bad data is dropped, not trusted. */
function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return emptyState();
    const data = JSON.parse(raw);
    return importBackup(JSON.stringify({ kind: BACKUP_KIND, version: BACKUP_VERSION, data }));
  } catch {
    return emptyState();
  }
}
function save() {
  localStorage.setItem(KEY, JSON.stringify(state));
}
/* msg is a string (raw message, translated by tr) or { k, a } (key into M, translated by t). */
function paintStatus(el) {
  const m = el._msg;
  el.textContent = !m ? '' : typeof m === 'string' ? tr(m) : t(m.k, ...(m.a || []));
}
function setStatus(el, msg, ok = true) {
  el._msg = msg;
  el.dataset.ok = ok ? 'yes' : 'no';
  paintStatus(el);
}
function uid() {
  return Math.random().toString(36).slice(2, 10);
}

/* ---------- Disclaimer gate ---------- */
function showApp() {
  $('gate').hidden = true;
  $('app').hidden = false;
  render();
}
function showGate() {
  $('gate').hidden = false;
  $('app').hidden = true;
}
function initGate() {
  if (localStorage.getItem(ACK_KEY) === 'yes') showApp();
  else showGate();
  $('ack').addEventListener('change', () => { $('ackBtn').disabled = !$('ack').checked; });
  $('ackBtn').addEventListener('click', () => {
    localStorage.setItem(ACK_KEY, 'yes');
    showApp();
  });
  // Transparency: the consent line can open the disclaimer again at any time.
  $('disclaimer-link').addEventListener('click', (e) => {
    e.preventDefault();
    if (localStorage.getItem(ACK_KEY) === 'yes') {
      $('ack').checked = true;
      $('ackBtn').disabled = false;
    }
    showGate();
    $('gate').scrollIntoView({ block: 'start', behavior: 'smooth' });
  });
}

/* ---------- Step 1: number ---------- */
function renderNumber() {
  $('number').value = state.number ? state.number : '';
  // The saved number shows in the step badge (like the approved count in step 2); this line keeps errors only.
  const el = $('numberStatus');
  if (el.dataset.ok !== 'no') setStatus(el, '', true);
}
$('numberForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const n = normalizeNumber($('number').value);
  if (!n.ok) return setStatus($('numberStatus'), n.error, false);
  state = { ...state, number: n.value };
  save();
  $('numberStatus').dataset.ok = '';
  render();
});

/* ---------- WhatsApp-style preview (DOM only, no innerHTML) ---------- */
const WA_TOKEN = /(\*[^*\n]+\*|_[^_\n]+_|~[^~\n]+~|`[^`\n]+`)/;
const WA_TAG = { '*': 'strong', _: 'em', '~': 's', '`': 'code' };
function waInline(parent, line) {
  for (const part of line.split(WA_TOKEN)) {
    if (!part) continue;
    const tag = part.length > 2 && WA_TAG[part[0]] && part[0] === part[part.length - 1] ? WA_TAG[part[0]] : null;
    if (tag) {
      const el = document.createElement(tag);
      el.textContent = part.slice(1, -1);
      parent.appendChild(el);
    } else {
      parent.appendChild(document.createTextNode(part));
    }
  }
}
/* A chat bubble showing how the text will read in WhatsApp (bold, italic, strike, mono). */
function waBubble(text) {
  const wrap = document.createElement('div');
  wrap.className = 'wa-chat';
  const bubble = document.createElement('div');
  bubble.className = 'wa-bubble';
  const body = document.createElement('p');
  body.className = 'wa-text';
  text.split('\n').forEach((line, i) => {
    if (i) body.appendChild(document.createElement('br'));
    waInline(body, line);
  });
  const time = document.createElement('span');
  time.className = 'wa-time';
  time.textContent = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
  bubble.append(body, time);
  wrap.appendChild(bubble);
  return wrap;
}

/* ---------- Step 2: messages ---------- */
$('msgText').addEventListener('input', () => {
  $('count').textContent = `${$('msgText').value.length} / ${MESSAGE_MAX}`;
});
/* The name is optional and only for the owner (never sent to WhatsApp). Empty name = start of the text. */
function autoLabel(text) {
  const flat = text.split(/\s+/).join(' ');
  return flat.length > 30 ? `${flat.slice(0, 30)}…` : flat;
}
let editingId = null;
function setEditing(id) {
  editingId = id;
  const btn = $('msgSubmit');
  const k = id ? 'saveBtn' : 'addBtn';
  btn.setAttribute('data-id', M[k].id);
  btn.setAttribute('data-en', M[k].en);
  btn.textContent = t(k);
  $('msgCancel').hidden = !id;
}
function startEdit(m) {
  setEditing(m.id);
  $('msgLabel').value = m.label === autoLabel(m.text) ? '' : m.label;
  $('msgText').value = m.text;
  $('count').textContent = `${m.text.length} / ${MESSAGE_MAX}`;
  $('msgText').focus();
}
function resetMsgForm() {
  setEditing(null);
  $('msgLabel').value = '';
  $('msgText').value = '';
  $('count').textContent = `0 / ${MESSAGE_MAX}`;
}
$('msgCancel').addEventListener('click', () => { resetMsgForm(); setStatus($('msgStatus'), '', true); });
$('msgForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const v = validateMessage($('msgText').value);
  if (!v.ok) return setStatus($('msgStatus'), v.error, false);
  const label = ($('msgLabel').value.trim() || autoLabel(v.value)).slice(0, 80);
  const wasEditing = editingId;
  if (wasEditing) {
    state = { ...state, messages: state.messages.map((m) => (m.id === wasEditing ? { ...m, label, text: v.value } : m)) };
  } else {
    state = { ...state, messages: [...state.messages, { id: uid(), label, text: v.value }] };
  }
  save();
  resetMsgForm();
  setStatus($('msgStatus'), { k: wasEditing ? 'updated' : 'added' }, true);
  render();
});

function removeMessage(id) {
  if (!confirm(t('delMsg'))) return;
  state = { ...state, messages: state.messages.filter((m) => m.id !== id) };
  save();
  render();
}
function toggleApproval(text, checked) {
  if (checked) {
    state = approve(state, text, new Date().toISOString());
  } else {
    const fp = textFingerprint(text);
    state = { ...state, approvals: state.approvals.filter((a) => a.fingerprint !== fp) };
  }
  save();
  render();
}
function renderMessages() {
  const list = $('msgList');
  list.textContent = '';
  if (!state.messages.length) {
    const li = document.createElement('li');
    li.className = 'empty';
    li.textContent = t('noMsgs');
    list.appendChild(li);
  }
  for (const m of state.messages) {
    const li = document.createElement('li');
    li.className = 'item';

    const head = document.createElement('div');
    head.className = 'item-head';
    const name = document.createElement('strong');
    name.textContent = m.label;
    const ok = isApproved(state, m.text);
    const badge = document.createElement('span');
    badge.className = ok ? 'badge ok' : 'badge warn';
    badge.textContent = t(ok ? 'badgeOk' : 'badgeNo');
    head.append(name, badge);
    const edit = document.createElement('button');
    edit.className = 'btn btn-primary btn-sm';
    edit.type = 'button';
    edit.textContent = t('edit');
    edit.addEventListener('click', () => startEdit(m));
    const del = document.createElement('button');
    del.className = 'btn btn-sm';
    del.type = 'button';
    del.textContent = t('del');
    del.addEventListener('click', () => removeMessage(m.id));
    const acts = document.createElement('span');
    acts.className = 'acts';
    acts.append(edit, del);

    const body = waBubble(m.text);

    const lab = document.createElement('label');
    lab.className = 'check small';
    const cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.checked = ok;
    cb.addEventListener('change', () => toggleApproval(m.text, cb.checked));
    const span = document.createElement('span');
    span.textContent = t('approveText');
    lab.append(cb, span);

    // name and status on top, message below, approve checkbox and actions on one line
    const foot = document.createElement('div');
    foot.className = 'item-foot';
    foot.append(lab, acts);
    li.append(head, body, foot);
    list.appendChild(li);
  }
}

/* ---------- Step 3: build link ---------- */
function renderPick() {
  const sel = $('pick');
  const prev = sel.value;
  sel.textContent = '';
  const approved = state.messages.filter((m) => isApproved(state, m.text));
  if (!approved.length) {
    const o = document.createElement('option');
    o.value = '';
    o.textContent = t('noMsgOpt');
    sel.appendChild(o);
  }
  for (const m of approved) {
    const o = document.createElement('option');
    o.value = m.id;
    o.textContent = m.label;
    sel.appendChild(o);
  }
  if ([...sel.options].some((o) => o.value === prev)) sel.value = prev;
}
/* Progress: step badges and the hint above "Build link", so the next action is always clear. */
function setBadge(id, text, tone) {
  const el = $(id);
  el.hidden = !text;
  el.textContent = text || '';
  el.className = `badge ${tone || ''}`.trim();
}
function renderProgress() {
  const approved = state.messages.filter((m) => isApproved(state, m.text)).length;
  setBadge('badge1', state.number ? t('saved', state.number) : '', 'ok');
  setBadge('badge2', approved ? t('doneMsgs', approved) : '', 'ok');
  const hint = $('genHint');
  hint.dataset.state = !state.number ? 'no' : approved ? 'ok' : 'warn';
  hint.textContent = t(!state.number ? 'hintNumber' : approved ? 'hintReady' : 'hintNoMsg');
  $('gen').disabled = !state.number;
}
$('gen').addEventListener('click', () => {
  if (!state.number) return setStatus($('genStatus'), { k: 'needNumber' }, false);
  const pick = $('pick').value;
  const msg = state.messages.find((m) => m.id === pick);
  if (msg && !isApproved(state, msg.text)) {
    return setStatus($('genStatus'), { k: 'needApprove' }, false);
  }
  try {
    const url = buildLink(state.number, msg ? msg.text : '', $('src').value);
    $('link').textContent = url;
    $('preview').replaceChildren(waBubble(new URL(url).searchParams.get('text') || ''));
    $('preview').hidden = !new URL(url).searchParams.get('text');
    $('open').href = url;
    $('out').hidden = false;
    setStatus($('genStatus'), { k: 'built' }, true);
  } catch (err) {
    setStatus($('genStatus'), err.message, false);
  }
});
$('copy').addEventListener('click', async () => {
  const text = $('link').textContent;
  try {
    await navigator.clipboard.writeText(text);
    setStatus($('genStatus'), { k: 'copied' }, true);
  } catch {
    setStatus($('genStatus'), { k: 'copyFail' }, false);
  }
});

/* ---------- Step 4: backup ---------- */
$('export').addEventListener('click', () => {
  const text = exportBackup(state, new Date().toISOString());
  const blob = new Blob([text], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const stamp = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `wa-link-${stamp}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  setStatus($('backupStatus'), { k: 'exported' }, true);
});
$('import-btn').addEventListener('click', () => $('import').click());
$('import').addEventListener('change', async (e) => {
  const file = e.target.files && e.target.files[0];
  e.target.value = '';
  if (!file) return;
  if (file.size > 512 * 1024) return setStatus($('backupStatus'), { k: 'tooBig' }, false);
  try {
    const next = importBackup(await file.text());
    if (!confirm(t('replaceQ'))) return;
    state = next;
    save();
    render();
    setStatus($('backupStatus'), { k: 'restored' }, true);
  } catch (err) {
    setStatus($('backupStatus'), err.message, false);
  }
});
$('wipe').addEventListener('click', () => {
  if (!confirm(t('wipeQ'))) return;
  state = emptyState();
  localStorage.removeItem(KEY);
  render();
  setStatus($('backupStatus'), { k: 'wiped' }, true);
});

function render() {
  renderNumber();
  renderMessages();
  renderPick();
  renderProgress();
}

/* ---------- PWA ---------- */
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}

applyI18n();
initGate();
