import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  buildPayload,
  validateFields,
  normalizeVpa,
  parseAmount,
  encodeRfc3986,
  whatsappText,
  whatsappShareUrl,
} from '../assets/payload.js';

const SCHOOL = {
  vpa: 'example.school@okhdfcbank',
  name: 'Example Public School',
  amount: '12500.00',
  note: 'Term 2 fees - Class 8',
  reference: 'ADM2027-1042',
};

test('example payload matches php-upi-payload byte for byte', () => {
  assert.equal(
    buildPayload(SCHOOL),
    'upi://pay?pa=example.school%40okhdfcbank&pn=Example%20Public%20School' +
      '&am=12500.00&cu=INR&tn=Term%202%20fees%20-%20Class%208&tr=ADM2027-1042',
  );
});

test('parameter order is pa,pn,am,cu,tn,tr', () => {
  const payload = buildPayload(SCHOOL);
  const keys = payload.split('?')[1].split('&').map((p) => p.split('=')[0]);
  assert.deepEqual(keys, ['pa', 'pn', 'am', 'cu', 'tn', 'tr']);
});

test('open-amount QR omits am and cu', () => {
  const payload = buildPayload({ vpa: 'examplecafe@okaxis', name: 'Example Cafe' });
  assert.equal(payload, 'upi://pay?pa=examplecafe%40okaxis&pn=Example%20Cafe');
});

test('cu=INR is emitted only when an amount is set', () => {
  assert.ok(buildPayload({ ...SCHOOL }).includes('&cu=INR'));
  assert.ok(!buildPayload({ vpa: SCHOOL.vpa, name: SCHOOL.name, note: 'Fees' }).includes('cu='));
});

test('amount is normalised to exactly two decimals, paise-exact', () => {
  const base = { vpa: 'a.b@okaxis', name: 'Shop' };
  assert.ok(buildPayload({ ...base, amount: '499' }).includes('am=499.00'));
  assert.ok(buildPayload({ ...base, amount: '499.5' }).includes('am=499.50'));
  assert.ok(buildPayload({ ...base, amount: '0007.05' }).includes('am=7.05'));
  assert.ok(buildPayload({ ...base, amount: '0.01' }).includes('am=0.01'));
  assert.equal(parseAmount('499.50').paise, 49950n);
});

test('invalid amounts are rejected, never rounded', () => {
  for (const amount of ['10.005', '0', '0.00', '-5', '1,000', 'abc', '1e3', '.5', '5.', '₹100']) {
    const { errors } = validateFields({ vpa: 'a.b@okaxis', name: 'Shop', amount });
    assert.ok(errors.amount, `expected amount error for ${amount}`);
    assert.throws(() => buildPayload({ vpa: 'a.b@okaxis', name: 'Shop', amount }));
  }
});

test('VPA handle is lowercased, local part keeps its case', () => {
  assert.equal(normalizeVpa('Example.School@OKHDFCBANK').value, 'Example.School@okhdfcbank');
  assert.ok(buildPayload({ vpa: 'Shop@OKAXIS', name: 'Shop' }).includes('pa=Shop%40okaxis'));
});

test('invalid VPAs are rejected', () => {
  for (const vpa of ['', 'no-at-sign', '@okaxis', 'a@okaxis', 'name@', 'name@1bank',
                     'na me@okaxis', 'name@ok axis', '-name@okaxis', 'name@@okaxis']) {
    assert.equal(normalizeVpa(vpa).ok, false, `expected invalid VPA: ${vpa}`);
  }
});

test('payee name is required and capped at 99 characters', () => {
  assert.ok(validateFields({ vpa: 'a.b@okaxis', name: '  ' }).errors.name);
  assert.ok(validateFields({ vpa: 'a.b@okaxis', name: 'x'.repeat(100) }).errors.name);
  assert.equal(validateFields({ vpa: 'a.b@okaxis', name: 'x'.repeat(99) }).errors.name, undefined);
});

test('note is capped at 80 characters', () => {
  const base = { vpa: 'a.b@okaxis', name: 'Shop' };
  assert.equal(validateFields({ ...base, note: 'x'.repeat(80) }).errors.note, undefined);
  assert.ok(validateFields({ ...base, note: 'x'.repeat(81) }).errors.note);
});

test('reference is capped at 35 chars with a restricted charset', () => {
  const base = { vpa: 'a.b@okaxis', name: 'Shop' };
  assert.equal(validateFields({ ...base, reference: 'INV-2027_001.v2' }).errors.reference, undefined);
  assert.ok(validateFields({ ...base, reference: 'x'.repeat(36) }).errors.reference);
  assert.ok(validateFields({ ...base, reference: 'INV 001' }).errors.reference);
  assert.ok(validateFields({ ...base, reference: 'INV/001' }).errors.reference);
});

test('encoding is RFC 3986 (rawurlencode equivalent)', () => {
  assert.equal(encodeRfc3986("a b@c!d'e(f)g*h"), 'a%20b%40c%21d%27e%28f%29g%2Ah');
  assert.equal(encodeRfc3986('a-b_c.d~e'), 'a-b_c.d~e'); // unreserved stay literal
  assert.equal(encodeRfc3986('₹'), '%E2%82%B9');
});

test('Hindi payee name encodes correctly', () => {
  const payload = buildPayload({ vpa: 'a.b@okaxis', name: 'उदाहरण विद्यालय' });
  assert.ok(payload.startsWith('upi://pay?pa=a.b%40okaxis&pn=%E0%A4%89'));
  assert.equal(decodeURIComponent(payload.split('&pn=')[1]), 'उदाहरण विद्यालय');
});

test('blank optional fields are omitted, whitespace is trimmed', () => {
  const payload = buildPayload({
    vpa: '  a.b@okaxis ', name: '  Shop  ', amount: ' ', note: '', reference: ' ',
  });
  assert.equal(payload, 'upi://pay?pa=a.b%40okaxis&pn=Shop');
});

test('buildPayload throws with per-field errors attached', () => {
  try {
    buildPayload({ vpa: 'bad', name: '', amount: '1.234' });
    assert.fail('should have thrown');
  } catch (error) {
    assert.deepEqual(Object.keys(error.errors).sort(), ['amount', 'name', 'vpa']);
  }
});

test('WhatsApp text spells out details (upi:// may not be tappable there)', () => {
  const payload = buildPayload(SCHOOL);
  const text = whatsappText({
    name: SCHOOL.name, vpa: SCHOOL.vpa, amount: '12500.00',
    note: SCHOOL.note, reference: SCHOOL.reference, payload,
  });
  assert.ok(text.includes('Example Public School'));
  assert.ok(text.includes('UPI ID: example.school@okhdfcbank'));
  assert.ok(text.includes('Amount: ₹12500.00'));
  assert.ok(text.includes(payload));

  const url = whatsappShareUrl({
    name: SCHOOL.name, vpa: SCHOOL.vpa, amount: '12500.00',
    note: SCHOOL.note, reference: SCHOOL.reference, payload,
  });
  assert.ok(url.startsWith('https://wa.me/?text='));
  assert.equal(decodeURIComponent(url.split('?text=')[1]), text);
});
