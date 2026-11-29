// UI wiring for WA Link. All logic lives in link.js.
import { buildLink, validateMessage, MESSAGE_MAX } from './link.js';

const form = document.getElementById('wa-form');
const numberInput = document.getElementById('number');
const messageInput = document.getElementById('message');
const counter = document.getElementById('counter');
const errorBox = document.getElementById('error');
const result = document.getElementById('result');
const linkOut = document.getElementById('link-out');
const copyBtn = document.getElementById('copy-btn');
const openBtn = document.getElementById('open-btn');

counter.textContent = `0 / ${MESSAGE_MAX}`;
messageInput.maxLength = MESSAGE_MAX * 2; // allow typing; validation reports the real limit

messageInput.addEventListener('input', () => {
  const len = messageInput.value.trim().length;
  counter.textContent = `${len} / ${MESSAGE_MAX}`;
});

function showError(msg) {
  errorBox.textContent = msg;
  errorBox.hidden = false;
  result.hidden = true;
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  errorBox.hidden = true;
  try {
    const url = buildLink(numberInput.value, messageInput.value);
    linkOut.value = url;
    openBtn.href = url;
    result.hidden = false;
  } catch (err) {
    showError(err.message);
  }
});

copyBtn.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(linkOut.value);
    copyBtn.textContent = 'Copied';
    setTimeout(() => (copyBtn.textContent = 'Copy link'), 1500);
  } catch {
    linkOut.select();
  }
});

// Keep the length check visible while typing.
messageInput.addEventListener('blur', () => {
  const v = validateMessage(messageInput.value);
  if (!v.ok) showError(v.error);
});
