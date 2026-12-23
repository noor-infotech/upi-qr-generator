# Changelog

All notable changes to this project will be documented here.
Format follows [Keep a Changelog](https://keepachangelog.com/);
versioning follows [Semantic Versioning](https://semver.org/).

## [Unreleased]

## [0.1.0] - Unreleased

### Added

- Browser-based UPI QR code & `upi://` payment-link generator
  (VPA, payee name, optional amount, note, transaction reference).
- Payload rules identical to noor-infotech/php-upi-payload: parameter
  order `pa,pn,am,cu,tn,tr`, RFC 3986 encoding, VPA format validation
  with lowercased handle, paise-exact amounts, note ≤ 80 chars,
  reference ≤ 35 chars, `cu=INR` only with an amount.
- QR rendering to canvas (vendored kazuhikoarase/qrcode-generator, MIT),
  PNG download, copy-link, WhatsApp share text, printable counter poster.
- 100% client-side: no tracking, no external requests.
- PHP example using php-upi-payload + endroid/qr-code.
- Node test suite for the payload logic (`node --test tests/*.test.mjs`).
