<?php
/**
 * PayAlma Webhook Listener
 * Receives real-time payment updates from PayAlma Payment Gateway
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

$logEntry = [
    'received_at' => date('Y-m-d H:i:s'),
    'ip' => $_SERVER['REMOTE_ADDR'] ?? 'unknown',
    'raw' => $rawData,
    'parsed' => $payload
];

$logFile = __DIR__ . '/transactions/webhook_payalma_log.json';
$existingLogs = [];
if (file_exists($logFile)) {
    $existingLogs = json_decode(@file_get_contents($logFile), true) ?: [];
}
$existingLogs[] = $logEntry;
if (count($existingLogs) > 100) {
    $existingLogs = array_slice($existingLogs, -100);
}
if (!is_dir(__DIR__ . '/transactions')) {
    @mkdir(__DIR__ . '/transactions', 0777, true);
}
@file_put_contents($logFile, json_encode($existingLogs, JSON_PRETTY_PRINT));

if (is_array($payload)) {
    $txnId = trim($payload['client_txn_id'] ?? $payload['txn'] ?? $payload['reference'] ?? $payload['id'] ?? '');
    $status = strtolower(trim($payload['status'] ?? $payload['event'] ?? ''));

    if (!empty($txnId)) {
        $cleanTxnId = preg_replace('/[^a-zA-Z0-9_\-]/', '', $txnId);
        $recordFile = __DIR__ . "/transactions/{$cleanTxnId}.json";

        $localData = [];
        if (file_exists($recordFile)) {
            $localData = json_decode(@file_get_contents($recordFile), true) ?: [];
        }

        if (in_array($status, ['paid', 'success', 'successful', 'completed', 'charge.successful'])) {
            $localData['status'] = 'SUCCESS';
            $localData['verified_at'] = date('Y-m-d H:i:s');
            $localData['webhook_payload'] = $payload;
            @file_put_contents($recordFile, json_encode($localData, JSON_PRETTY_PRINT));
        }
    }
}

echo "OK";
