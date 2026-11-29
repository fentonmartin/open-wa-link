import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeNumber, validateMessage, buildLink, MESSAGE_MAX } from '../link.js';

test('normalizeNumber: local 0 becomes 62, spaces and symbols are removed', () => {
  assert.deepEqual(normalizeNumber('0812-3456 7890'), { ok: true, value: '6281234567890' });
  assert.deepEqual(normalizeNumber('+62 812 3456 7890'), { ok: true, value: '6281234567890' });
});

test('normalizeNumber: rejects empty, too short, too long, and 00 prefix', () => {
  assert.equal(normalizeNumber('').ok, false);
  assert.equal(normalizeNumber('12345').ok, false);
  assert.equal(normalizeNumber('1'.repeat(16)).ok, false);
  assert.equal(normalizeNumber('00628123456789').ok, false);
});

test('validateMessage: trims, allows empty, rejects over the limit', () => {
  assert.equal(validateMessage('  Hello  ').value, 'Hello');
  assert.equal(validateMessage('   ').value, '');
  assert.equal(validateMessage('a'.repeat(MESSAGE_MAX + 1)).ok, false);
  assert.equal(validateMessage('a'.repeat(MESSAGE_MAX)).ok, true);
});

test('buildLink: encodes the message', () => {
  assert.equal(buildLink('0812-3456-7890', 'Hello world'), 'https://wa.me/6281234567890?text=Hello%20world');
});

test('buildLink: empty message gives a bare wa.me link', () => {
  assert.equal(buildLink('0812-3456-7890', ''), 'https://wa.me/6281234567890');
});

test('buildLink: invalid number throws', () => {
  assert.throws(() => buildLink('12', 'Hello'));
});
