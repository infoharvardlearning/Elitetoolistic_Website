<?php
/**
 * PayAlma Status Verification API
 * Checks transaction status and processes user payment confirmations.
 */

ini_set('display_errors', '0');
error_reporting(0);

header('Content-Type: application/json; charset=UTF-8');
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

if (file_exists(__DIR__ . '/config.php')) {
    require_once __DIR__ . '/config.php';
}

$txnId = trim($_GET['txn'] ?? $_GET['client_txn_id'] ?? $_POST['client_txn_id'] ?? $_POST['txn'] ?? '');
$action = strtolower(trim($_GET['action'] ?? $_POST['action'] ?? ''));

if (empty($txnId)) {
    http_response_code(400);
    echo json_encode(["status" => "error", "message" => "Missing client_txn_id parameter."]);
    exit;
}

// Sanitize txnId (alphanumeric, underscore, dash only)
$cleanTxnId = preg_replace('/[^a-zA-Z0-9_\-]/', '', $txnId);
$recordFile = __DIR__ . "/transactions/{$cleanTxnId}.json";
$localData = [];

if (file_exists($recordFile)) {
    $content = @file_get_contents($recordFile);
    if (!empty($content)) {
        $localData = json_decode($content, true) ?: [];
    }
}

// 1. If already marked as SUCCESS locally (e.g. by Webhook or API status verification)
if (!empty($localData['status']) && strtoupper($localData['status']) === 'SUCCESS') {
    $amount = $localData['amount'] ?? '100';
    echo json_encode([
        "status" => "SUCCESS",
        "verified" => true,
        "client_txn_id" => $cleanTxnId,
        "amount" => $amount,
        "redirect" => "/success?gateway=payalma&txnid={$cleanTxnId}&amount={$amount}"
    ]);
    exit;
}

// 3. Optional remote check if PayAlma purchase ID is available
if (!empty($localData['payalma_id']) && defined('PAYALMA_API_KEY')) {
    $almaId = $localData['payalma_id'];
    $checkUrl = "https://gate.payalma.com/api/v1/purchases/{$almaId}/";
    $headers = [
        'Authorization: Bearer ' . PAYALMA_API_KEY,
        'Content-Type: application/json'
    ];

    $response = false;
    if (function_exists('curl_init')) {
        $ch = curl_init($checkUrl);
        curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
        curl_setopt($ch, CURLOPT_HTTPHEADER, $headers);
        curl_setopt($ch, CURLOPT_SSL_VERIFYPEER, false);
        curl_setopt($ch, CURLOPT_TIMEOUT, 10);
        $response = curl_exec($ch);
        unset($ch);
    }

    if ($response) {
        $respData = json_decode($response, true);
        if (is_array($respData)) {
            $isPaid = (!empty($respData['marked_as_paid']) && $respData['marked_as_paid'] === true)
                || (isset($respData['status']) && strtolower($respData['status']) === 'paid');

            if ($isPaid) {
                $amount = $localData['amount'] ?? '100';
                $localData['status'] = 'SUCCESS';
                $localData['verified_at'] = date('Y-m-d H:i:s');
                @file_put_contents($recordFile, json_encode($localData, JSON_PRETTY_PRINT));

                echo json_encode([
                    "status" => "SUCCESS",
                    "verified" => true,
                    "client_txn_id" => $cleanTxnId,
                    "amount" => $amount,
                    "redirect" => "/success?gateway=payalma&txnid={$cleanTxnId}&amount={$amount}"
                ]);
                exit;
            }
        }
    }
}

// Default pending state
echo json_encode([
    "status" => "PENDING",
    "verified" => false,
    "client_txn_id" => $cleanTxnId,
    "message" => "Awaiting PayAlma gateway confirmation..."
]);
exit;
