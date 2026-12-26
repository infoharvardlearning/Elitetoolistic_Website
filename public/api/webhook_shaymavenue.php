<?php
/**
 * Shaymavenue Webhook Listener
 * Receives real-time payment updates from Shaymavenue Payment Gateway
 * Docs: https://documenter.getpostman.com/view/36968084/2sBY4Mu1rY
 */

ini_set('display_errors', '0');
error_reporting(0);

// Always respond HTTP 200 OK
http_response_code(200);

$rawData = file_get_contents('php://input');

if (empty($rawData)) {
    echo "OK";
    exit;
}

$payload = json_decode($rawData, true);

// Shaymavenue may send array of items or single item
$items = [];
if (is_array($payload)) {
    if (isset($payload[0]) && is_array($payload[0])) {
        $items = $payload;
    } else {
        $items = [$payload];
    }
}

$logEntry = [
    'received_at' => date('Y-m-d H:i:s'),
    'ip' => $_SERVER['REMOTE_ADDR'] ?? 'unknown',
    'raw' => $rawData,
    'parsed' => $payload
];

$logFile = __DIR__ . '/transactions/webhook_log.json';
$existingLogs = [];
if (file_exists($logFile)) {
    $existingLogs = json_decode(@file_get_contents($logFile), true) ?: [];
}
$existingLogs[] = $logEntry;
// Keep latest 100 logs
if (count($existingLogs) > 100) {
    $existingLogs = array_slice($existingLogs, -100);
}
@file_put_contents($logFile, json_encode($existingLogs, JSON_PRETTY_PRINT));

foreach ($items as $item) {
    $txnId = trim($item['Txn_ID'] ?? $item['txnid'] ?? $item['client_txn_id'] ?? '');
    $status = strtolower(trim($item['TXN_Status'] ?? $item['status'] ?? ''));
    $utr = trim($item['UTR'] ?? $item['utr'] ?? '');
    $amount = trim($item['TXN_amount'] ?? $item['amount'] ?? '');

    if (!empty($txnId)) {
        $cleanTxnId = preg_replace('/[^a-zA-Z0-9_\-]/', '', $txnId);
        $recordFile = __DIR__ . "/transactions/{$cleanTxnId}.json";
        $localData = [];
        if (file_exists($recordFile)) {
            $localData = json_decode(@file_get_contents($recordFile), true) ?: [];
        }

        $localData['client_txn_id'] = $cleanTxnId;
        $localData['status'] = ($status === 'success') ? 'SUCCESS' : 'FAILED';
        if (!empty($utr)) {
            $localData['utr'] = $utr;
        }
        if (!empty($amount)) {
            $localData['amount'] = $amount;
        }
        $localData['webhook_updated_at'] = date('Y-m-d H:i:s');
        $localData['webhook_data'] = $item;

        @file_put_contents($recordFile, json_encode($localData, JSON_PRETTY_PRINT));
    }
}

echo "OK";
exit;
