<?php
/**
 * PayU Webhook & Browser Return Callback Handler
 * Receives the POST response from PayU Hosted Checkout and performs an HTTP 303 GET redirect
 * to the React Single Page Application route (/success or /failure) with the transaction parameters.
 */

// Prevent error output from leaking into headers
ini_set('display_errors', '0');
error_reporting(0);

$status = strtolower(trim($_POST['status'] ?? $_GET['status'] ?? 'unknown'));
$txnid = trim($_POST['txnid'] ?? $_GET['txnid'] ?? '');
$amount = trim($_POST['amount'] ?? $_GET['amount'] ?? '');
$mihpayid = trim($_POST['mihpayid'] ?? $_GET['payid'] ?? '');
$errorMessage = trim($_POST['error_Message'] ?? $_GET['msg'] ?? '');

$queryData = [
    'gateway' => 'payu',
    'status' => ($status === 'success') ? 'success' : 'failure',
    'txnid' => $txnid,
    'amount' => $amount,
    'payid' => $mihpayid
];

if (!empty($errorMessage)) {
    $queryData['msg'] = $errorMessage;
}

$queryString = http_build_query($queryData);

if ($status === 'success') {
    header("Location: /success?{$queryString}", true, 303);
} else {
    header("Location: /failure?{$queryString}", true, 303);
}
exit;
