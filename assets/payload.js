/**
 * Pure UPI payload logic — no DOM, no network.
 *
 * The validation rules and parameter order intentionally match the PHP
 * library noor-infotech/php-upi-payload, so the same input produces the
 * same `upi://pay?...` string in the browser and on the server:
 *
 *   pa, pn, am, cu, tn, tr   (cu=INR is emitted only with an amount)
 *
 * Encoding is RFC 3986 (PHP rawurlencode equivalent): encodeURIComponent
 * plus escaping ! ' ( ) * which encodeURIComponent leaves alone.
 *
 * This module only *builds a payload string*. It cannot confirm a VPA
 * exists, and it cannot tell you whether a payment was made.
 */

const VPA_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._-]{1,63}@[A-Za-z][A-Za-z0-9]{1,63}$/;
const AMOUNT_PATTERN = /^(\d{1,13})(?:\.(\d{1,2}))?$/;
const REFERENCE_PATTERN = /^[A-Za-z0-9._-]{1,35}$/;

export const LIMITS = Object.freeze({
  nameMax: 99,
  noteMax: 80,
  referenceMax: 35,
});

/** RFC 3986 percent-encoding (equivalent of PHP rawurlencode). */
export function encodeRfc3986(value) {
  return encodeURIComponent(String(value)).replace(
    /[!'()*]/g,
    (ch) => '%' + ch.charCodeAt(0).toString(16).toUpperCase().padStart(2, '0'),
  );
}

function charLength(value) {
  // Count code points, like PHP mb_strlen, not UTF-16 units.
  return [...value].length;
}

/**
 * Validate + normalise a VPA (UPI ID). Format only — this cannot confirm
 * the VPA exists or belongs to anyone. The handle is lowercased so
 * payloads are stable; the local part keeps its case.
 */
export function normalizeVpa(vpa) {
  const trimmed = String(vpa ?? '').trim();
  if (trimmed === '') {
    return { ok: false, error: 'Enter your UPI ID (VPA), e.g. yourname@okhdfcbank.' };
  }
  if (!VPA_PATTERN.test(trimmed)) {
    return {
      ok: false,
      error: 'That does not look like a UPI ID. Expected something like name@okbank (letters, digits, dot, underscore or hyphen before the @).',
    };
  }
  const at = trimmed.indexOf('@');
  const local = trimmed.slice(0, at);
  const handle = trimmed.slice(at + 1).toLowerCase();
  return { ok: true, value: `${local}@${handle}` };
}

/**
 * Parse an exact decimal amount string in rupees: "499", "499.5", "499.50".
 * More than two decimal places, zero, negatives, commas and junk are
 * rejected — money is never silently rounded, and floats never touch it.
 * Returns the paise-exact formatted string with exactly two decimals.
 */
export function parseAmount(amount) {
  const trimmed = String(amount ?? '').trim();
  if (trimmed === '') {
    return { ok: true, value: null, paise: null };
  }
  const match = AMOUNT_PATTERN.exec(trimmed);
  if (!match) {
    return {
      ok: false,
      error: 'Enter an amount like 499 or 499.50 — positive, at most two decimal places, no commas.',
    };
  }
  const rupees = match[1].replace(/^0+(?=\d)/, '');
  const paisePart = (match[2] ?? '').padEnd(2, '0');
  // BigInt so very large amounts stay paise-exact.
  const paise = BigInt(rupees) * 100n + BigInt(paisePart);
  if (paise <= 0n) {
    return { ok: false, error: 'Amount must be greater than zero. Leave it blank for an open-amount QR.' };
  }
  return { ok: true, value: `${rupees}.${paisePart}`, paise };
}

/**
 * Validate all fields. Returns { errors, values } where errors maps a
 * field name to a human-readable message (empty object = valid) and
 * values holds the normalised values (amount/note/reference may be null).
 */
export function validateFields(input = {}) {
  const errors = {};
  const values = { vpa: null, name: null, amount: null, note: null, reference: null };

  const vpa = normalizeVpa(input.vpa);
  if (vpa.ok) values.vpa = vpa.value;
  else errors.vpa = vpa.error;

  const name = String(input.name ?? '').trim();
  if (name === '') {
    errors.name = 'Enter the payee name exactly as payers should see it.';
  } else if (charLength(name) > LIMITS.nameMax) {
    errors.name = `Payee name must be at most ${LIMITS.nameMax} characters.`;
  } else {
    values.name = name;
  }

  const amount = parseAmount(input.amount);
  if (amount.ok) values.amount = amount.value;
  else errors.amount = amount.error;

  const note = String(input.note ?? '').trim();
  if (note !== '') {
    if (charLength(note) > LIMITS.noteMax) {
      errors.note = `Note must be at most ${LIMITS.noteMax} characters (currently ${charLength(note)}).`;
    } else {
      values.note = note;
    }
  }

  const reference = String(input.reference ?? '').trim();
  if (reference !== '') {
    if (!REFERENCE_PATTERN.test(reference)) {
      errors.reference =
        'Reference must be 1–35 characters: letters, digits, dot, underscore or hyphen (e.g. an invoice or admission number).';
    } else {
      values.reference = reference;
    }
  }

  return { errors, values };
}

/**
 * Build the `upi://pay?...` payload string.
 * Throws an Error (with .errors attached) when validation fails.
 */
export function buildPayload(input = {}) {
  const { errors, values } = validateFields(input);
  if (Object.keys(errors).length > 0) {
    const first = Object.values(errors)[0];
    const error = new Error(first);
    error.errors = errors;
    throw error;
  }

  const params = [
    ['pa', values.vpa],
    ['pn', values.name],
  ];
  if (values.amount !== null) {
    params.push(['am', values.amount], ['cu', 'INR']);
  }
  if (values.note !== null) params.push(['tn', values.note]);
  if (values.reference !== null) params.push(['tr', values.reference]);

  const query = params
    .map(([key, value]) => `${key}=${encodeRfc3986(value)}`)
    .join('&');
  return `upi://pay?${query}`;
}

/**
 * Plain-text message for WhatsApp sharing. Note: `upi://` links are often
 * not tappable inside WhatsApp, so the payee, VPA and amount are spelled
 * out as text and the payload link is included for copy/paste.
 */
export function whatsappText({ name, vpa, amount, note, reference, payload }) {
  const lines = [`Pay ${name} via UPI`, `UPI ID: ${vpa}`];
  if (amount) lines.push(`Amount: ₹${amount}`);
  if (note) lines.push(`Note: ${note}`);
  if (reference) lines.push(`Reference: ${reference}`);
  lines.push('', 'Scan the QR code, or open this payment link in your UPI app:', payload);
  return lines.join('\n');
}

export function whatsappShareUrl(details) {
  return `https://wa.me/?text=${encodeRfc3986(whatsappText(details))}`;
}
