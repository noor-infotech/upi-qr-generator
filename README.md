# UPI QR Code & Payment Link Generator

Generate a **UPI QR code** and a tappable **`upi://` payment link** for your
shop counter, school fees, coaching classes, or invoices — free, no sign-up,
and everything runs **entirely in your browser**. Your UPI ID and amounts are
never sent anywhere: no tracking, no analytics, no external calls.

By [Noor Infotech & Software Solutions](https://noorinfotech.co.in),
Malegaon, India.

## ▶ Live demo

**https://noor-infotech.github.io/upi-qr-generator/**

<!-- Screenshot / GIF placeholder: add docs/screenshot.png (tool with the
     school-fee example filled in) and embed it here before announcing.
     ![UPI QR generator](docs/screenshot.png) -->

## What you can do

- **Counter QR** — fixed amount or open amount (payer types the amount),
  with your payee name and UPI ID printed under the code.
- **Download PNG** — a crisp, high-resolution QR image for bills, fee
  receipts, WhatsApp, or your website.
- **Copy payment link** — a `upi://pay?...` link that opens the payer's
  UPI app on mobile.
- **Share on WhatsApp** — sends the payee name, UPI ID, amount and link as
  readable text (note: `upi://` links are often *not* tappable inside
  WhatsApp, which is why the details are spelled out).
- **Print counter poster** — a clean one-page poster (QR + name + amount +
  UPI ID) using print CSS; only the poster prints, not the whole page.
- **Live validation** — VPA format, paise-exact amounts (max two decimals,
  never silently rounded), note ≤ 80 chars, reference ≤ 35 chars, with
  clear inline errors as you type.

Example payload this tool generates:

```
upi://pay?pa=example.school%40okhdfcbank&pn=Example%20Public%20School&am=12500.00&cu=INR&tn=Term%202%20fees%20-%20Class%208&tr=ADM2027-1042
```

Parameter order (`pa,pn,am,cu,tn,tr`), RFC 3986 encoding and every
validation rule match our PHP library
[php-upi-payload](https://github.com/noor-infotech/php-upi-payload), so the
browser tool and your server always produce the identical string.

## ⚠ What this does not do

- **No payment gateway, no payment confirmation, no webhooks, no refunds,
  no collect requests.** A QR code asks the payer's UPI app to pay; it
  cannot tell you whether they did. Confirm payments in your bank/UPI app,
  reconcile using the transaction reference (`tr`), or use a payment
  aggregator if you need confirmation.
- **Verify your VPA.** Format validation cannot confirm a UPI ID exists or
  belongs to you. Scan your own QR with a UPI app and check the name and
  UPI ID before printing or sharing it. Never generate a QR for someone
  else's business.
- **Not affiliated with NPCI**, any bank, or any UPI app. "UPI" is used
  descriptively for the public payload format.

## Run it yourself

It is plain HTML/CSS/vanilla JS — no build step.

**GitHub Pages:** fork this repo → Settings → Pages → deploy from the
`main` branch root. Done.

**Any static/shared hosting:** upload `index.html` and the `assets/`
folder. That's the whole deployment. It also works opened as a local file
in most browsers (ES modules require serving over http(s) in some
browsers, so a tiny local server is safest: `npx serve .`).

**Embed the logic:** `assets/payload.js` is a dependency-free ES module
(`buildPayload`, `validateFields`) you can import into your own page or
Node project.

## PHP example

Generating payloads server-side from your own records (invoices, fee
schedules)? [`examples/php/`](examples/php/) uses
[noor-infotech/php-upi-payload](https://github.com/noor-infotech/php-upi-payload)
with [endroid/qr-code](https://github.com/endroid/qr-code) (suggested, not
required) to render a QR PNG. See [`examples/README.md`](examples/README.md).

## Validation rules

| Field | Rule |
|---|---|
| UPI ID (VPA) | `name@handle` format; handle lowercased. Format only — existence can't be checked. |
| Payee name | Required, 1–99 characters. Hindi/Urdu names encode correctly. |
| Amount | Optional. Exact decimal, > 0, max two decimal places, no commas. `cu=INR` is emitted only with an amount. |
| Note (`tn`) | Optional, max 80 characters. |
| Reference (`tr`) | Optional, max 35 chars: letters, digits, dot, underscore, hyphen. Make it unique per payment. |

## Tests

```bash
node --test tests/*.test.mjs
```

Covers the exact example payload, parameter order, amount/VPA/note/
reference validation, RFC 3986 encoding, and the WhatsApp share text.

## Credits

QR rendering: [kazuhikoarase/qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator)
(MIT), vendored in `assets/vendor/` with its licence — so the page makes
zero external requests.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Security reports:
[SECURITY.md](SECURITY.md).

## Licence

MIT — see [LICENSE](LICENSE).

Built by Noor Infotech, Malegaon — school ERP, custom software and web
platforms since 2010. Questions about a project?
[Book a free consultation](https://noorinfotech.co.in).
