# Security

This tool runs entirely in the browser: it makes no network requests,
stores nothing, and has no accounts or server component. The main risks
are therefore (a) a payload that does not match what the user typed, and
(b) users being misled about what a QR code proves.

If you find a bug where the generated payload differs from the validated
input, an XSS via any input field, or anything that could send user data
off the device, please report it privately instead of opening a public
issue:

- Email: info@noorinfotech.co.in
- Subject: `[security] upi-qr-generator`

Please include reproduction steps with a fake VPA (e.g. `example@okaxis`),
never a real one. We will acknowledge within a few working days.

Out of scope: whether a VPA exists or a payment was completed — this tool
cannot know either, and says so in the UI. Report payment fraud to your
bank/UPI app and the NPCI/bank grievance channels.
