<?php
/**
 * Zaakpay Transaction Status Check Endpoint
 * Queries Zaakpay Status API or cached transaction records.
 * Docs: https://developer.zaakpay.com/docs/check-status-api
 */

ini_set('display_errors', '0');
error_reporting(0);

header('Content-Type: application/json; charset=UTF-8');
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

require_once __DIR__ . '/config.php';

$secretKey = defined('ZAAKPAY_SECRET_KEY') ? ZAAKPAY_SECRET_KEY : (getenv('ZAAKPAY_SECRET_KEY') ?: '118e1112c21b49dc9fab715379a27f4e');
$mid = defined('ZAAKPAY_MERCHANT_IDENTIFIER') ? ZAAKPAY_MERCHANT_IDENTIFIER : (getenv('ZAAKPAY_MERCHANT_IDENTIFIER') ?: 'eb4dbfce670645f39f6d44586032e888');
$statusUrl = defined('ZAAKPAY_STATUS_URL') ? ZAAKPAY_STATUS_URL : (getenv('ZAAKPAY_STATUS_URL') ?: 'https://api.zaakpay.com/api/payments/v1/status');

$orderId = trim($_GET['orderId'] ?? $_GET['txn'] ?? $_GET['client_txn_id'] ?? '');

if (empty($orderId) && $_SERVER['REQUEST_METHOD'] === 'POST') {
    $raw = file_get_contents('php://input');
    $input = json_decode($raw, true) ?: [];
    $orderId = trim($input['orderId'] ?? $input['txn'] ?? $input['client_txn_id'] ?? '');
}

if (empty($orderId)) {
    http_response_code(400);
    echo json_encode(["status" => "error", "message" => "Missing orderId parameter"]);
    exit;
}

// 1. Check local transaction record if available
$localFile = __DIR__ . "/transactions/{$orderId}.json";
$localTxn = file_exists($localFile) ? json_decode(@file_get_contents($localFile), true) : null;

if ($localTxn && ($localTxn['status'] ?? '') === 'SUCCESS') {
    http_response_code(200);
    echo json_encode([
        'status' => 'SUCCESS',
        'verified' => true,
        'orderId' => $orderId,
        'amount' => $localTxn['amount'] ?? '100',
        'redirect' => "/success?gateway=zaakpay&txnid=" . urlencode($orderId) . "&order_id=" . urlencode($orderId) . "&amount=" . urlencode($localTxn['amount'] ?? '100')
    ]);
    exit;
}

// 2. Query Zaakpay Check Status API
$statusPayload = [
    'merchantIdentifier' => $mid,
    'orderId' => $orderId,
    'version' => 13
];
$jsonPayload = json_encode($statusPayload);
$checksum = hash_hmac('sha256', $jsonPayload, $secretKey);

$apiSuccess = false;
$apiData = null;

if (function_exists('curl_init')) {
    $ch = curl_init($statusUrl);
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    curl_setopt($ch, CURLOPT_POST, true);
    curl_setopt($ch, CURLOPT_POSTFIELDS, $jsonPayload);
    curl_setopt($ch, CURLOPT_HTTPHEADER, [
        'Content-Type: application/json',
        'checksum: ' . $checksum
    ]);
    curl_setopt($ch, CURLOPT_SSL_VERIFYPEER, false);
    curl_setopt($ch, CURLOPT_TIMEOUT, 15);
    $response = curl_exec($ch);
    unset($ch);
    if ($response) {
        $apiData = json_decode($response, true);
    }
}

if ($apiData) {
    $code = $apiData['message']['code'] ?? null;
    if ($code === 100 || $code === 402) {
        $apiSuccess = true;
        $orderDetail = $apiData['data']['orders'][0]['orderDetail'] ?? [];
        $amtPaisa = $orderDetail['amount'] ?? '';
        $amtRupees = !empty($amtPaisa) ? number_format(floatval($amtPaisa) / 100, 2, '.', '') : '100.00';

        if ($localTxn) {
            $localTxn['status'] = 'SUCCESS';
            $localTxn['updated_at'] = date('Y-m-d H:i:s');
            @file_put_contents($localFile, json_encode($localTxn, JSON_PRETTY_PRINT));
        }

        http_response_code(200);
        echo json_encode([
            'status' => 'SUCCESS',
            'verified' => true,
            'orderId' => $orderId,
            'amount' => $amtRupees,
            'redirect' => "/success?gateway=zaakpay&txnid=" . urlencode($orderId) . "&order_id=" . urlencode($orderId) . "&amount=" . urlencode($amtRupees),
            'raw' => $apiData
        ]);
        exit;
    }
}

http_response_code(200);
echo json_encode([
    'status' => 'PENDING',
    'verified' => false,
    'orderId' => $orderId,
    'message' => 'Waiting for Zaakpay confirmation.',
    'local_status' => $localTxn['status'] ?? 'PENDING'
]);
exit;
