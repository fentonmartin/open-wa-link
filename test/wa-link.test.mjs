import test from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeNumber, validateMessage, buildLink, textFingerprint,
  emptyState, approve, isApproved, exportBackup, importBackup, isBackupKind, MESSAGE_MAX, BACKUP_KIND,
} from '../link.js';

test('normalizeNumber: local 08 becomes 62, spaces and symbols stripped', () => {
  assert.deepEqual(normalizeNumber('0811-1111 1111'), { ok: true, value: '6281111111111' });
  assert.deepEqual(normalizeNumber('+62 811 1111 1111'), { ok: true, value: '6281111111111' });
});

test('normalizeNumber: rejects empty, too short, too long, and 00 prefix', () => {
  assert.equal(normalizeNumber('').ok, false);
  assert.equal(normalizeNumber('12345').ok, false);
  assert.equal(normalizeNumber('1'.repeat(16)).ok, false);
  assert.equal(normalizeNumber('00628111111111').ok, false);
});

test('validateMessage: trims, rejects empty and over the limit', () => {
  assert.equal(validateMessage('  Halo  ').value, 'Halo');
  assert.equal(validateMessage('   ').ok, false);
  assert.equal(validateMessage('a'.repeat(MESSAGE_MAX + 1)).ok, false);
  assert.equal(validateMessage('a'.repeat(MESSAGE_MAX)).ok, true);
});

test('buildLink: encodes text and appends source tag', () => {
  assert.equal(buildLink('0811111111', 'Halo Dunia', ''), 'https://wa.me/62811111111?text=Halo%20Dunia');
  assert.equal(buildLink('0811111111', 'Halo', 'ig'), 'https://wa.me/62811111111?text=Halo%20(src%3A%20ig)');
});

test('buildLink: no text gives bare wa.me link; bad tag and bad number throw', () => {
  assert.equal(buildLink('0811111111', ''), 'https://wa.me/62811111111');
  assert.throws(() => buildLink('0811111111', 'Halo', 'facebook'));
  assert.throws(() => buildLink('12', 'Halo'));
});

test('textFingerprint: stable, 8 hex chars, changes when wording changes', () => {
  const a = textFingerprint('Halo Dunia');
  assert.match(a, /^[0-9a-f]{8}$/);
  assert.equal(a, textFingerprint('Halo Dunia'));
  assert.notEqual(a, textFingerprint('Halo Dunia!'));
});

test('approval is tied to the exact text', () => {
  let s = emptyState();
  s = approve(s, 'Halo Dunia', '2026-11-23T10:00:00Z');
  assert.equal(isApproved(s, 'Halo Dunia'), true);
  assert.equal(isApproved(s, 'Halo Dunia.'), false);
  const again = approve(s, 'Halo Dunia', '2026-11-24T10:00:00Z');
  assert.equal(again.approvals.length, 1);
});

test('backup round trip keeps number, messages and approvals', () => {
  let s = emptyState();
  s.number = '628111111111';
  s.messages = [{ id: 'm1', label: 'Umum', text: 'Halo Dunia' }];
  s = approve(s, 'Halo Dunia', '2026-11-23T10:00:00Z');
  const text = exportBackup(s, '2026-11-23T10:05:00Z');
  const back = importBackup(text);
  assert.deepEqual(back, s);
});

test('importBackup rejects wrong kind, wrong version, bad JSON, and bad number', () => {
  assert.throws(() => importBackup('not json'), /bukan JSON/);
  assert.throws(() => importBackup(JSON.stringify({ kind: 'other', version: 1, data: {} })), /bukan cadangan/);
  assert.throws(() => importBackup(JSON.stringify({ kind: BACKUP_KIND, version: 9, data: {} })), /Versi/);
  assert.throws(() => importBackup(JSON.stringify({ kind: BACKUP_KIND, version: 1, data: { number: '1' } })), /Nomor/);
});

test('backups from an earlier build (same kind, other prefix) still open', () => {
  assert.equal(isBackupKind(BACKUP_KIND), true);
  assert.equal(isBackupKind('old-wa-link-backup'), true);
  assert.equal(isBackupKind('wa-link-backup-extra'), false);
  assert.equal(isBackupKind(undefined), false);
  const s = importBackup(JSON.stringify({ kind: 'old-wa-link-backup', version: 1, data: { number: '0811111111' } }));
  assert.equal(s.number, '62811111111');
});

test('importBackup drops malformed entries instead of trusting them', () => {
  const text = JSON.stringify({
    kind: BACKUP_KIND, version: 1,
    data: {
      number: '0811111111',
      messages: [{ id: 'a', label: 'ok', text: 'hi' }, { id: 1, label: 'bad', text: 'x' }, null],
      approvals: [{ fingerprint: 'zzzz', approved_on: 'x' }, { fingerprint: 'deadbeef', approved_on: 'y' }],
    },
  });
  const s = importBackup(text);
  assert.equal(s.number, '62811111111');
  assert.equal(s.messages.length, 1);
  assert.equal(s.approvals.length, 1);
  assert.equal(s.approvals[0].fingerprint, 'deadbeef');
});
