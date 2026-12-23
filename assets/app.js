/**
 * UI wiring for the UPI QR & payment-link generator.
 * All payload rules live in payload.js (shared with the Node tests).
 * QR rendering uses the vendored kazuhikoarase/qrcode-generator (MIT),
 * loaded as the global `qrcode` by index.html. No network calls.
 */
import { validateFields, buildPayload, whatsappShareUrl } from './payload.js';

const fields = ['vpa', 'name', 'amount', 'note', 'reference'];
const inputs = Object.fromEntries(fields.map((f) => [f, document.getElementById(f)]));
const errorEls = Object.fromEntries(fields.map((f) => [f, document.getElementById(`${f}-error`)]));
const canvas = document.getElementById('qr-canvas');
const payloadEl = document.getElementById('payload');
const statusEl = document.getElementById('status');
const downloadBtn = document.getElementById('download');
const copyBtn = document.getElementById('copy');
const whatsappLink = document.getElementById('whatsapp');
const printBtn = document.getElementById('print');
const posterName = document.getElementById('poster-name');
const posterAmount = document.getElementById('poster-amount');
const posterVpa = document.getElementById('poster-vpa');
const posterNote = document.getElementById('poster-note');

const touched = new Set();
let currentPayload = null;

function drawPlaceholder() {
  const ctx = canvas.getContext('2d');
  const size = canvas.width;
  ctx.fillStyle = '#eef1f9';
  ctx.fillRect(0, 0, size, size);
  ctx.strokeStyle = '#b9c3de';
  ctx.setLineDash([8, 6]);
  ctx.strokeRect(10, 10, size - 20, size - 20);
  ctx.setLineDash([]);
  ctx.fillStyle = '#5a637e';
  ctx.font = '600 17px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Your QR code', size / 2, size / 2 - 8);
  ctx.fillText('will appear here', size / 2, size / 2 + 18);
}

function drawQr(text) {
  // Payload is percent-encoded ASCII; UTF-8 byte mode is set anyway so
  // nothing can be mangled if the payload format ever grows.
  window.qrcode.stringToBytes = window.qrcode.stringToBytesFuncs['UTF-8'];
  const qr = window.qrcode(0, 'M'); // type 0 = auto-size
  qr.addData(text, 'Byte');
  qr.make();

  const modules = qr.getModuleCount();
  const quiet = 4; // quiet-zone modules on each side
  const scale = Math.max(4, Math.floor(1024 / (modules + quiet * 2)));
  const size = (modules + quiet * 2) * scale;
  canvas.width = size;
  canvas.height = size;

  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = '#101b3a';
  for (let row = 0; row < modules; row++) {
    for (let col = 0; col < modules; col++) {
      if (qr.isDark(row, col)) {
        ctx.fillRect((col + quiet) * scale, (row + quiet) * scale, scale, scale);
      }
    }
  }
}

function setActionsEnabled(enabled) {
  downloadBtn.disabled = !enabled;
  copyBtn.disabled = !enabled;
  printBtn.disabled = !enabled;
  whatsappLink.setAttribute('aria-disabled', String(!enabled));
  if (!enabled) whatsappLink.removeAttribute('href');
}

function update() {
  const input = Object.fromEntries(fields.map((f) => [f, inputs[f].value]));
  const { errors, values } = validateFields(input);

  for (const field of fields) {
    const show = touched.has(field) && errors[field];
    errorEls[field].hidden = !show;
    errorEls[field].textContent = show ? errors[field] : '';
    inputs[field].setAttribute('aria-invalid', show ? 'true' : 'false');
  }

  posterName.textContent = values.name ?? (input.name.trim() || 'Your payee name');
  posterVpa.textContent = values.vpa ?? (input.vpa.trim() || 'yourname@okbank');
  posterAmount.hidden = !values.amount;
  posterAmount.textContent = values.amount ? `₹${values.amount}` : '';
  posterNote.hidden = !values.note;
  posterNote.textContent = values.note ?? '';

  if (Object.keys(errors).length > 0) {
    currentPayload = null;
    payloadEl.value = '';
    drawPlaceholder();
    setActionsEnabled(false);
    const missing = !input.vpa.trim() || !input.name.trim();
    statusEl.textContent = missing
      ? 'Enter your UPI ID and payee name — the QR updates as you type.'
      : 'Fix the highlighted field(s) to generate your QR code.';
    return;
  }

  currentPayload = buildPayload(input);
  payloadEl.value = currentPayload;
  try {
    drawQr(currentPayload);
  } catch {
    statusEl.textContent = 'That payload is too long to fit in a QR code. Shorten the note or name.';
    setActionsEnabled(false);
    return;
  }
  canvas.setAttribute(
    'aria-label',
    `UPI payment QR code for ${values.name}, UPI ID ${values.vpa}` +
      (values.amount ? `, amount ₹${values.amount}` : ', open amount') + '.',
  );
  whatsappLink.href = whatsappShareUrl({ ...values, payload: currentPayload });
  setActionsEnabled(true);
  statusEl.textContent =
    'QR ready. Scan it with your own UPI app first and check the name and UPI ID before sharing.';
}

for (const field of fields) {
  inputs[field].addEventListener('input', () => {
    touched.add(field);
    update();
  });
  inputs[field].addEventListener('blur', () => {
    touched.add(field);
    update();
  });
}

downloadBtn.addEventListener('click', () => {
  if (!currentPayload) return;
  const link = document.createElement('a');
  link.download = 'upi-qr.png';
  link.href = canvas.toDataURL('image/png');
  link.click();
});

copyBtn.addEventListener('click', async () => {
  if (!currentPayload) return;
  try {
    await navigator.clipboard.writeText(currentPayload);
    statusEl.textContent = 'Payment link copied.';
  } catch {
    payloadEl.select();
    statusEl.textContent = 'Copy was blocked by the browser — the link is selected, press Ctrl/Cmd+C.';
  }
});

printBtn.addEventListener('click', () => window.print());

update();
