<?php
/**
 * Shaymavenue Status Verification API
 * Checks transaction status via Shaymavenue Check Status API
 * Docs: https://documenter.getpostman.com/view/36968084/2sBY4Mu1rY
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

$txnId = trim($_GET['txn'] ?? $_GET['client_txn_id'] ?? $_POST['client_txn_id'] ?? '');

if (empty($txnId)) {
    http_response_code(400);
    echo json_encode(["status" => "error", "message" => "Missing client_txn_id parameter."]);
    exit;
}

// Sanitize txnId (alphanumeric only)
$cleanTxnId = preg_replace('/[^a-zA-Z0-9_\-]/', '', $txnId);
$recordFile = __DIR__ . "/transactions/{$cleanTxnId}.json";
$localData = [];

if (file_exists($recordFile)) {
    $content = @file_get_contents($recordFile);
    if (!empty($content)) {
        $localData = json_decode($content, true) ?: [];
    }
}

// If already verified locally (e.g. by Webhook)
if (!empty($localData['status']) && strtoupper($localData['status']) === 'SUCCESS') {
    $amount = $localData['amount'] ?? '0';
    $utr = $localData['utr'] ?? '';
    echo json_encode([
        "status" => "SUCCESS",
        "verified" => true,
        "client_txn_id" => $cleanTxnId,
        "amount" => $amount,
        "utr" => $utr,
        "redirect" => "/success?gateway=shaymavenue&txnid={$cleanTxnId}&amount={$amount}"
    ]);
    exit;
}

// Call Shaymavenue check_status API
$statusPayload = [
    'mid' => SHAYMAVENUE_MID,
    'apikey' => SHAYMAVENUE_API_KEY,
    'client_txn_id' => $cleanTxnId,
    'route' => 1
];

$checkUrl = rtrim(SHAYMAVENUE_BASE_URL, '/') . '/check_status';
$jsonPayload = json_encode($statusPayload);

$response = false;
$httpCode = 0;

if (function_exists('curl_init')) {
    $ch = curl_init($checkUrl);
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    curl_setopt($ch, CURLOPT_POST, true);
    curl_setopt($ch, CURLOPT_POSTFIELDS, $jsonPayload);
    curl_setopt($ch, CURLOPT_IPRESOLVE, CURL_IPRESOLVE_V4);
    curl_setopt($ch, CURLOPT_HTTPHEADER, [
        'Content-Type: application/json',
        'User-Agent: EliteToolistic/1.0'
    ]);
    curl_setopt($ch, CURLOPT_SSL_VERIFYPEER, false);
    curl_setopt($ch, CURLOPT_TIMEOUT, 15);
    $response = curl_exec($ch);
    $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    unset($ch);
} else {
    $ctx = stream_context_create([
        'http' => [
            'method' => 'POST',
            'header' => "Content-Type: application/json\r\nUser-Agent: EliteToolistic/1.0\r\n",
            'content' => $jsonPayload,
            'timeout' => 15
        ]
    ]);
    $response = @file_get_contents($checkUrl, false, $ctx);
}

if ($response === false || empty($response)) {
    echo json_encode([
        "status" => "PENDING",
        "verified" => false,
        "client_txn_id" => $cleanTxnId,
        "message" => "Unable to contact status verification gateway. Retrying..."
    ]);
    exit;
}

$respData = json_decode($response, true);
$remoteStatus = strtoupper($respData['data']['status'] ?? $respData['status'] ?? 'PENDING');
$utr = $respData['data']['utr'] ?? '';
$amount = $respData['data']['amount'] ?? $localData['amount'] ?? '0';

if ($remoteStatus === 'SUCCESS') {
    // Update local cache
    $localData['status'] = 'SUCCESS';
    $localData['utr'] = $utr;
    $localData['verified_at'] = date('Y-m-d H:i:s');
    $localData['status_response'] = $respData;
    @file_put_contents($recordFile, json_encode($localData, JSON_PRETTY_PRINT));

    echo json_encode([
        "status" => "SUCCESS",
        "verified" => true,
        "client_txn_id" => $cleanTxnId,
        "amount" => $amount,
        "utr" => $utr,
        "redirect" => "/success?gateway=shaymavenue&txnid={$cleanTxnId}&amount={$amount}"
    ]);
    exit;
}

if ($remoteStatus === 'FAILED' || $remoteStatus === 'FAILURE') {
    $localData['status'] = 'FAILED';
    $localData['status_response'] = $respData;
    @file_put_contents($recordFile, json_encode($localData, JSON_PRETTY_PRINT));

    echo json_encode([
        "status" => "FAILED",
        "verified" => false,
        "client_txn_id" => $cleanTxnId,
        "message" => $respData['msg'] ?? "Payment marked as failed."
    ]);
    exit;
}

echo json_encode([
    "status" => "PENDING",
    "verified" => false,
    "client_txn_id" => $cleanTxnId,
    "message" => $respData['msg'] ?? "Waiting for customer to complete payment.",
    "raw" => $respData
]);
