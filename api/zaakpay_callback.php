<?php
/**
 * Zaakpay (Mobikwik) Return / Callback Handler
 * Receives the POST response from Zaakpay Express Checkout and performs an HTTP 303 GET redirect
 * to the React Single Page Application route (/success or /failure) with the transaction parameters.
 * Docs: https://developer.zaakpay.com/docs/redirect-flow
 */

// Prevent error output from leaking into headers
ini_set('display_errors', '0');
error_reporting(0);

require_once __DIR__ . '/config.php';

$secretKey = defined('ZAAKPAY_SECRET_KEY') ? ZAAKPAY_SECRET_KEY : (getenv('ZAAKPAY_SECRET_KEY') ?: '118e1112c21b49dc9fab715379a27f4e');

// Retrieve all incoming parameters from POST (or GET fallback)
$inputData = !empty($_POST) ? $_POST : $_GET;

$orderId = trim($inputData['orderId'] ?? '');
$responseCode = trim($inputData['responseCode'] ?? '');
$responseDescription = trim($inputData['responseDescription'] ?? '');
$amountPaisa = trim($inputData['amount'] ?? '');
$receivedChecksum = trim($inputData['checksum'] ?? '');
$pgTransId = trim($inputData['pgTransId'] ?? '');
$paymentMode = trim($inputData['paymentMode'] ?? '');

// Convert amount in paisa to INR rupees for display
$amountRupees = '';
if (!empty($amountPaisa) && is_numeric($amountPaisa)) {
    $amountRupees = number_format(floatval($amountPaisa) / 100, 2, '.', '');
}

// Verify response checksum if checksum is present
$isChecksumValid = false;
if (!empty($receivedChecksum)) {
    // 1. Official predefined sequence from test.MD lines 189-195
    $predefinedKeys = [
        'amount', 'bank', 'bankid', 'cardId', 'cardScheme', 'cardToken', 'cardhashid',
        'doRedirect', 'orderId', 'paymentMethod', 'paymentMode', 'responseCode',
        'responseDescription', 'productDescription', 'product1Description', 'product2Description',
        'product3Description', 'product4Description', 'pgTransId', 'pgTransTime'
    ];
    $strPredefined = '';
    foreach ($predefinedKeys as $k) {
        if (isset($inputData[$k]) && $inputData[$k] !== '' && $inputData[$k] !== null) {
            $strPredefined .= $k . '=' . $inputData[$k] . '&';
        }
    }
    $calc1 = hash_hmac('sha256', $strPredefined, $secretKey);
    $calc1NoAnd = hash_hmac('sha256', rtrim($strPredefined, '&'), $secretKey);

    // 2. Alphabetical sequence fallback
    $checksumParams = $inputData;
    unset($checksumParams['checksum']);
    ksort($checksumParams);
    $strAlpha = '';
    foreach ($checksumParams as $k => $v) {
        if ($v !== '' && $v !== null) {
            $strAlpha .= $k . '=' . $v . '&';
        }
    }
    $calc2 = hash_hmac('sha256', $strAlpha, $secretKey);
    $calc2NoAnd = hash_hmac('sha256', rtrim($strAlpha, '&'), $secretKey);

    $isChecksumValid = (
        hash_equals(strtolower($calc1), strtolower($receivedChecksum)) ||
        hash_equals(strtolower($calc1NoAnd), strtolower($receivedChecksum)) ||
        hash_equals(strtolower($calc2), strtolower($receivedChecksum)) ||
        hash_equals(strtolower($calc2NoAnd), strtolower($receivedChecksum))
    );
}

// Response code 100 = completed successfully, 402 = test transaction completed successfully
$isSuccess = ($responseCode === '100' || $responseCode === '402');

// Update local transaction cache
if (!empty($orderId)) {
    $txnDir = __DIR__ . '/transactions';
    if (!is_dir($txnDir)) {
        @mkdir($txnDir, 0777, true);
    }
    $txnFile = "{$txnDir}/{$orderId}.json";
    $existing = file_exists($txnFile) ? (json_decode(@file_get_contents($txnFile), true) ?: []) : [];
    $existing['orderId'] = $orderId;
    $existing['gateway'] = 'zaakpay';
    $existing['status'] = $isSuccess ? 'SUCCESS' : 'FAILED';
    $existing['response_code'] = $responseCode;
    $existing['response_description'] = $responseDescription;
    $existing['amount'] = $amountRupees ?: ($existing['amount'] ?? '100.00');
    $existing['amount_paisa'] = $amountPaisa ?: ($existing['amount_paisa'] ?? '');
    $existing['pg_trans_id'] = $pgTransId;
    $existing['payment_mode'] = $paymentMode;
    $existing['checksum_valid'] = $isChecksumValid;
    $existing['updated_at'] = date('Y-m-d H:i:s');
    @file_put_contents($txnFile, json_encode($existing, JSON_PRETTY_PRINT));
}

$queryData = [
    'gateway' => 'zaakpay',
    'status' => $isSuccess ? 'success' : 'failure',
    'orderId' => $orderId,
    'txnid' => $orderId,
    'order_id' => $orderId,
    'amount' => $amountRupees ?: '100.00',
    'pgTransId' => $pgTransId
];

if (!empty($responseCode)) {
    $queryData['code'] = $responseCode;
}
if (!empty($responseDescription)) {
    $queryData['msg'] = $responseDescription;
}

$queryString = http_build_query($queryData);

if ($isSuccess) {
    header("Location: /success?{$queryString}", true, 303);
} else {
    header("Location: /failure?{$queryString}", true, 303);
}
exit;
