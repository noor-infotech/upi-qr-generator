# Contributing

Thanks for helping improve the UPI QR & payment-link generator.

## Ground rules

- **Payload compatibility is sacred.** Parameter order, encoding and
  validation rules must stay identical to
  [php-upi-payload](https://github.com/noor-infotech/php-upi-payload).
  If a rule needs to change, open an issue first so both projects move
  together, and update the tests in `tests/payload.test.mjs`.
- **No tracking, ever.** No analytics, no external fonts/scripts/images,
  no network calls. The page must keep working fully offline once loaded.
- **No payment claims.** This tool generates QR codes/links only. Do not
  add copy or features implying payment confirmation or gateway features.
- **Vanilla only.** No build step, no frameworks. `assets/payload.js`
  stays a dependency-free ES module shared by the page and the tests.
- Do not edit `assets/vendor/qrcode-generator.js`; update it from
  [upstream](https://github.com/kazuhikoarase/qrcode-generator) instead,
  keeping its licence file alongside.

## Making a change

1. Fork, branch, make your change.
2. Run the tests: `node --test tests/*.test.mjs` (Node 18+).
3. Check the page manually: valid input renders a QR, invalid input shows
   inline errors, print preview shows only the poster.
4. Open a PR describing what changed and why. Screenshots help for UI work.

Bug reports: please include the exact inputs (use a fake VPA like
`example@okaxis`, never your real one) and the payload the tool produced.
