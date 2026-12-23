# Examples

## PHP (server-side)

[`php/generate.php`](php/generate.php) builds the exact same payload as the
browser tool, using
[noor-infotech/php-upi-payload](https://github.com/noor-infotech/php-upi-payload),
and renders a QR PNG with [endroid/qr-code](https://github.com/endroid/qr-code)
(a suggested dependency of the payload library, not a required one).

```bash
cd examples/php
composer install
php generate.php
```

Expected output:

```
upi://pay?pa=example.school%40okhdfcbank&pn=Example%20Public%20School&am=12500.00&cu=INR&tn=Term%202%20fees%20-%20Class%208&tr=ADM2027-1042
QR image written to .../examples/php/fee-qr.png
```

Use the server-side version whenever the amount or reference comes from
your own records (invoices, fee schedules) — never trust an amount that
came from the browser.

As with the browser tool: a payload gives **no payment confirmation**.
Reconcile payments against your bank statement using the transaction
reference (`tr`), or use a payment aggregator if you need webhooks.
