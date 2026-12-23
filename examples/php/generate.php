<?php

declare(strict_types=1);

/**
 * Server-side equivalent of the browser tool, using
 * noor-infotech/php-upi-payload (same validation rules, same parameter
 * order, same encoding — so the payload string is identical).
 *
 * Setup:
 *   cd examples/php
 *   composer install
 *   php generate.php
 *
 * This prints the upi:// payload. If endroid/qr-code is installed
 * (it is in this example's composer.json as a suggestion made real),
 * it also writes fee-qr.png next to this script.
 *
 * Reminder: a payload only *asks* the payer's UPI app to pay. It gives
 * no payment confirmation — reconcile with your bank statement using
 * the transaction reference, or use a payment aggregator.
 */

require __DIR__ . '/vendor/autoload.php';

use NoorInfotech\UpiPayload\UpiPayload;

$payload = UpiPayload::make()
    ->payeeVpa('example.school@okhdfcbank')
    ->payeeName('Example Public School')
    ->amountPaise(1250000)              // ₹12,500.00 — paise, never floats
    ->note('Term 2 fees - Class 8')
    ->reference('ADM2027-1042')         // your reconciliation reference
    ->build();

echo $payload->toUri(), PHP_EOL;
// upi://pay?pa=example.school%40okhdfcbank&pn=Example%20Public%20School&am=12500.00&cu=INR&tn=Term%202%20fees%20-%20Class%208&tr=ADM2027-1042

// Optional: render a QR PNG. endroid/qr-code is only a *suggested*
// dependency of php-upi-payload — the payload library itself stays
// dependency-free, and any QR library can encode the string above.
if (class_exists(\Endroid\QrCode\Writer\PngWriter::class)) {
    $result = (new \Endroid\QrCode\Writer\PngWriter())->write(
        new \Endroid\QrCode\QrCode($payload->toUri())
    );
    $path = __DIR__ . '/fee-qr.png';
    file_put_contents($path, $result->getString());
    echo "QR image written to {$path}", PHP_EOL;
} else {
    echo "Tip: composer require endroid/qr-code to also render a QR PNG.\n";
}
