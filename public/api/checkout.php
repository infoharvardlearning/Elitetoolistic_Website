<?php
// Prevent any PHP errors/warnings from corrupting the JSON output
ini_set('display_errors', '0');
error_reporting(0);

// Set JSON header immediately
header('Content-Type: application/json; charset=UTF-8');

// CORS Headers
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: POST, GET, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization, X-Forwarded-For, X-Requested-With");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

require_once __DIR__ . '/config.php';

// Function to detect the server's public outbound IP
function getServerPublicIP() {
    $ip = '';
    // Check if server address is set and not a private/loopback IP
    if (!empty($_SERVER['SERVER_ADDR']) && !preg_match('/^(127\.|10\.|172\.(1[6-9]|2[0-9]|3[0-1])\.|192\.168\.)/', $_SERVER['SERVER_ADDR'])) {
        $ip = $_SERVER['SERVER_ADDR'];
    }
    // If not found, try a fast lookup with 2-second timeout
    if (empty($ip)) {
        $ctx = stream_context_create([
            'http' => ['timeout' => 2]
        ]);
        $fetched = @file_get_contents('https://api.ipify.org', false, $ctx);
        if ($fetched && filter_var(trim($fetched), FILTER_VALIDATE_IP)) {
            $ip = trim($fetched);
        }
    }
    if (empty($ip) && !empty($_SERVER['SERVER_ADDR'])) {
        $ip = $_SERVER['SERVER_ADDR'];
    }
    return $ip ?: 'unknown';
}

// Support GET method for direct health-check & IP discovery in browser
if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $serverIp = getServerPublicIP();
    http_response_code(200);
    echo json_encode([
        "status" => "active",
        "gateways" => ["payu", "zaakpay", "payg", "shaymavenue", "payalma"],
        "message" => "EliteToolistic Multi-Gateway Checkout API is operational.",
        "server_ip" => $serverIp,
        "note" => "PayU, Zaakpay, and Shaymavenue are active."
    ], JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(["error" => "Method not allowed. Use POST to initiate checkout."]);
    exit;
}

try {
    // Read incoming JSON body
    $rawData = file_get_contents('php://input');
    $input = json_decode($rawData, true);
    if (!is_array($input)) {
        $input = [];
    }

    $gateway = strtolower(trim($input['gateway'] ?? 'payu'));

    // Determine Order Amount (in INR Rupees)
    $originalAmount = 100.00;
    if (isset($input['originalAmount']) && floatval($input['originalAmount']) > 0) {
        $originalAmount = round(floatval($input['originalAmount']), 2);
    } elseif (isset($input['amount']) && floatval($input['amount']) > 0) {
        $originalAmount = round(floatval($input['amount']), 2);
    } elseif (isset($input['purchase']['products']) && is_array($input['purchase']['products'])) {
        $sum = 0;
        foreach ($input['purchase']['products'] as $prod) {
            $price = floatval($prod['price'] ?? 0);
            $qty = intval($prod['quantity'] ?? 1);
            $sum += ($price * $qty);
        }
        // If sent in paise (>10000), convert to rupees
        $originalAmount = $sum > 10000 ? round($sum / 100, 2) : round($sum, 2);
    }

    $orderAmount = $originalAmount;

    // Coupon verification & discount deduction
    $appliedCoupon = strtoupper(trim($input['coupon'] ?? $input['couponApplied'] ?? $input['discount_code'] ?? ''));
    $couponDiscount = 0;

    if (!empty($appliedCoupon)) {
        switch ($appliedCoupon) {
            case 'ELITE21':
                $couponDiscount = 21000.00;
                break;
            case 'ELITEOFF':
                $couponDiscount = 9000.00;
                break;
            case 'ELITE5000':
                $couponDiscount = 5000.00;
                break;
            case 'ELITE4500':
                $couponDiscount = 4500.00;
                break;
            case 'ELITE10':
                $couponDiscount = round($originalAmount * 0.10, 2);
                break;
            case 'TEST987':
            case 'ELITETEST10':
                $couponDiscount = max(0, $originalAmount - 10.00);
                break;
            case 'ELITETEST100':
            case 'TEST100':
                $couponDiscount = max(0, $originalAmount - 100.00);
                break;
            case 'ELITE140':
            case 'ELITEPARTPAY':
                // Expired coupons - no discount
                $couponDiscount = 0;
                break;
        }

        if ($couponDiscount > 0) {
            if (isset($input['originalAmount']) && floatval($input['originalAmount']) > 0) {
                $orderAmount = max(1.00, floatval($input['originalAmount']) - $couponDiscount);
            } elseif (isset($input['amount']) && floatval($input['amount']) > 0) {
                $explicitAmount = floatval($input['amount']);
                if (abs($explicitAmount - ($originalAmount - $couponDiscount)) < 2.0) {
                    $orderAmount = max(1.00, $explicitAmount);
                } else {
                    $orderAmount = max(1.00, $originalAmount - $couponDiscount);
                }
            } else {
                $orderAmount = max(1.00, $originalAmount - $couponDiscount);
            }
        }
    } elseif (isset($input['amount']) && floatval($input['amount']) > 0) {
        $orderAmount = round(floatval($input['amount']), 2);
    }

    $orderAmount = max(1.00, round($orderAmount, 2));

    // Extract Customer Information
    $fullName = trim($input['customer']['name'] ?? $input['client']['full_name'] ?? 'Valued Learner');
    $nameParts = explode(' ', $fullName, 2);
    $firstName = !empty($nameParts[0]) ? $nameParts[0] : 'Valued';
    $lastName = !empty($nameParts[1]) ? $nameParts[1] : 'Learner';
    $email = trim($input['customer']['email'] ?? $input['client']['email'] ?? 'customer@elitetoolistic.com');
    $mobile = trim($input['customer']['mobile'] ?? $input['client']['phone'] ?? '9876543210');
    $cleanMobile = preg_replace('/[^0-9]/', '', $mobile);
    if (empty($cleanMobile) || strlen($cleanMobile) < 10) {
        $mobile = '9876543210';
    }

    $protocol = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off' || (isset($_SERVER['SERVER_PORT']) && $_SERVER['SERVER_PORT'] == 443)) ? "https://" : "http://";
    $host = $_SERVER['HTTP_HOST'] ?? 'elitetoolistic.com';
    $origin = $protocol . $host;

    $redirectUrl = $input['redirect_url'] ?? $input['success_redirect'] ?? "{$origin}/success";

    // Generate Unique Request ID (Max 25 alphanumeric chars)
    $uniqueRequestId = 'ORD' . time() . rand(100, 999);

    // ============================================
    // 1. PayU Gateway Flow
    // ============================================
    if ($gateway === 'payu') {
        $PAYU_KEY = 'uGwFHE';
        $PAYU_SALT = 'RGTXMuIy9KQtE2BXzDaEt64xUFukX8VI';
        $PAYU_CLIENT_ID = 'e8d7d32f00844387cafdb5b13c4b4bdb43ded59f0e4483fd0db5c246a60305b1';
        $PAYU_CLIENT_SECRET = 'f7f72dfe17ae222aec26a33ad43bbbc6aa1fe0227e508ad35140c3db20434e84';
        $PAYU_ACTION_URL = 'https://secure.payu.in/_payment';

        $txnid = 'TXN' . time() . rand(100, 999);
        $amountFormatted = number_format($orderAmount, 2, '.', '');
        $productInfo = 'Elite Toolistic Course Enrollment';
        $surl = $input['surl'] ?? "{$origin}/api/payu_callback.php?status=success";
        $furl = $input['furl'] ?? "{$origin}/api/payu_callback.php?status=failure";

        // Standard PayU hash sequence:
        // key|txnid|amount|productinfo|firstname|email|udf1|udf2|udf3|udf4|udf5||||||SALT
        $hashString = "{$PAYU_KEY}|{$txnid}|{$amountFormatted}|{$productInfo}|{$firstName}|{$email}|||||||||||{$PAYU_SALT}";
        $hash = strtolower(hash('sha512', $hashString));

        http_response_code(200);
        echo json_encode([
            'success' => true,
            'gateway' => 'payu',
            'action' => $PAYU_ACTION_URL,
            'params' => [
                'key' => $PAYU_KEY,
                'txnid' => $txnid,
                'amount' => $amountFormatted,
                'productinfo' => $productInfo,
                'firstname' => $firstName,
                'lastname' => $lastName,
                'email' => $email,
                'phone' => $mobile,
                'surl' => $surl,
                'furl' => $furl,
                'hash' => $hash,
                'service_provider' => 'payu_paisa'
            ]
        ], JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES);
        exit;
    }

    // ============================================
    // 2. Zaakpay (Mobikwik) Gateway Flow
    // Docs: test.MD & https://developer.zaakpay.com/docs/redirect-flow
    // ============================================
    if ($gateway === 'zaakpay') {
        $ZAAKPAY_MID = defined('ZAAKPAY_MERCHANT_IDENTIFIER') ? ZAAKPAY_MERCHANT_IDENTIFIER : (getenv('ZAAKPAY_MERCHANT_IDENTIFIER') ?: 'eb4dbfce670645f39f6d44586032e888');
        $ZAAKPAY_KEY = defined('ZAAKPAY_SECRET_KEY') ? ZAAKPAY_SECRET_KEY : (getenv('ZAAKPAY_SECRET_KEY') ?: '118e1112c21b49dc9fab715379a27f4e');
        $ZAAKPAY_ACTION_URL = defined('ZAAKPAY_ACTION_URL') ? ZAAKPAY_ACTION_URL : (getenv('ZAAKPAY_ACTION_URL') ?: 'https://api.zaakpay.com/api/paymentTransact/V13');

        // Order ID strictly alphanumeric, max length 40 chars
        $orderId = 'ZP' . date('YmdHis') . rand(1000, 9999);
        // Zaakpay amount is in paisa (Min 100, Max 10000000)
        $amountPaisa = strval((int)round($orderAmount * 100));

        // Sanitize names according to Zaakpay specifications: alphanumeric, max 30 chars, no special characters, first and last cannot be identical
        $cleanFirst = preg_replace('/[^a-zA-Z0-9]/', '', $firstName);
        $cleanLast = preg_replace('/[^a-zA-Z0-9]/', '', $lastName);
        if (empty($cleanFirst)) {
            $cleanFirst = 'Learner';
        }
        if (empty($cleanLast) || strtolower($cleanFirst) === strtolower($cleanLast)) {
            $cleanLast = 'Student';
        }
        $cleanFirst = substr($cleanFirst, 0, 30);
        $cleanLast = substr($cleanLast, 0, 30);

        // Client IP address
        $clientIp = trim(explode(',', $_SERVER['HTTP_X_FORWARDED_FOR'] ?? $_SERVER['HTTP_CF_CONNECTING_IP'] ?? $_SERVER['REMOTE_ADDR'] ?? '127.0.0.1')[0]);
        if (empty($clientIp) || !filter_var($clientIp, FILTER_VALIDATE_IP)) {
            $clientIp = '127.0.0.1';
        }

        // Zaakpay production requires a public HTTPS return URL matching the registered merchant domain
        $isLocalOrigin = (empty($origin) || strpos($origin, 'localhost') !== false || strpos($origin, '127.0.0.1') !== false || strpos($origin, 'http://') === 0);
        $returnUrl = ($isLocalOrigin || empty($input['returnUrl'])) ? "https://elitetoolistic.com/api/zaakpay_callback.php" : $input['returnUrl'];
        $productDescription = 'Elite Toolistic Course Enrollment';
        $txnDate = date('Y-m-d');

        $params = [
            'amount' => $amountPaisa,
            'buyerCountry' => 'IND',
            'buyerEmail' => $email,
            'buyerFirstName' => $cleanFirst,
            'buyerLastName' => $cleanLast,
            'buyerPhoneNumber' => $cleanMobile,
            'currency' => 'INR',
            'merchantIdentifier' => $ZAAKPAY_MID,
            'merchantIpAddress' => $clientIp,
            'mode' => '0', // 0 = Skip domain check (ensures transactions are recorded on dashboard without dropping)
            'orderId' => $orderId,
            'productDescription' => $productDescription,
            'purpose' => '0', // 0 = Service
            'returnUrl' => $returnUrl,
            'showMobile' => 'DETECT',
            'txnDate' => $txnDate, // Required by Zaakpay to index and display in merchant dashboard
            'txnType' => '1',
            'zpPayOption' => '1' // 1 = button_redirect
        ];

        // Sort parameters alphabetically by key as required by Zaakpay HMAC-SHA256 checksum spec (with trailing &)
        ksort($params);

        $checksumStr = '';
        foreach ($params as $k => $v) {
            if ($v !== '' && $v !== null) {
                $checksumStr .= $k . '=' . $v . '&';
            }
        }

        $checksum = hash_hmac('sha256', $checksumStr, $ZAAKPAY_KEY);
        $params['checksum'] = $checksum;

        // Cache transaction record for status polling / reconciliation
        $record = [
            'gateway' => 'zaakpay',
            'orderId' => $orderId,
            'client_txn_id' => $orderId,
            'amount' => $orderAmount,
            'amount_paisa' => $amountPaisa,
            'customer_name' => $fullName,
            'customer_email' => $email,
            'customer_mobile' => $mobile,
            'created_at' => date('Y-m-d H:i:s'),
            'txn_date' => $txnDate,
            'status' => 'PENDING'
        ];
        if (!is_dir(__DIR__ . '/transactions')) {
            @mkdir(__DIR__ . '/transactions', 0777, true);
        }
        @file_put_contents(__DIR__ . "/transactions/{$orderId}.json", json_encode($record, JSON_PRETTY_PRINT));

        http_response_code(200);
        echo json_encode([
            'success' => true,
            'gateway' => 'zaakpay',
            'action' => $ZAAKPAY_ACTION_URL,
            'orderId' => $orderId,
            'params' => $params
        ], JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES);
        exit;
    }

    // ============================================
    // 3. Shaymavenue (BiswaITSolution) Gateway Flow
    // ============================================
    if ($gateway === 'shaymavenue' || $gateway === 'shaym' || $gateway === 'upi') {
        $shaymMid = defined('SHAYMAVENUE_MID') ? SHAYMAVENUE_MID : (getenv('SHAYMAVENUE_MID') ?: 'SHYAM7294xxxxx');
        $shaymApiKey = defined('SHAYMAVENUE_API_KEY') ? SHAYMAVENUE_API_KEY : (getenv('SHAYMAVENUE_API_KEY') ?: 'A9f3K2mX7xxxx');
        $shaymBaseUrl = defined('SHAYMAVENUE_BASE_URL') ? SHAYMAVENUE_BASE_URL : 'https://shaymavenue.in/api/v1';

        // Unique alphanumeric transaction ID
        $clientTxnId = 'SHYAM' . date('ymdHis') . rand(100, 999);
        $amountStr = strval(round($orderAmount));

        $orderPayload = [
            'mid' => $shaymMid,
            'apikey' => $shaymApiKey,
            'client_txn_id' => $clientTxnId,
            'amount' => $amountStr,
            'customer_mobile' => $mobile
        ];

        $createUrl = rtrim($shaymBaseUrl, '/') . '/create_order';
        $jsonPayload = json_encode($orderPayload);

        $response = false;
        $httpCode = 0;
        $requestError = '';

        if (function_exists('curl_init')) {
            $ch = curl_init($createUrl);
            curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
            curl_setopt($ch, CURLOPT_POST, true);
            curl_setopt($ch, CURLOPT_POSTFIELDS, $jsonPayload);
            curl_setopt($ch, CURLOPT_IPRESOLVE, CURL_IPRESOLVE_V4);
            curl_setopt($ch, CURLOPT_HTTPHEADER, [
                'Content-Type: application/json',
                'User-Agent: EliteToolistic/1.0'
            ]);
            curl_setopt($ch, CURLOPT_SSL_VERIFYPEER, false);
            curl_setopt($ch, CURLOPT_TIMEOUT, 20);
            $response = curl_exec($ch);
            $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
            $requestError = curl_error($ch);
            unset($ch);
        } else {
            $ctx = stream_context_create([
                'http' => [
                    'method' => 'POST',
                    'header' => "Content-Type: application/json\r\nUser-Agent: EliteToolistic/1.0\r\n",
                    'content' => $jsonPayload,
                    'timeout' => 20
                ]
            ]);
            $response = @file_get_contents($createUrl, false, $ctx);
        }

        $respData = json_decode($response, true);
        $isSuccess = false;

        if (is_array($respData)) {
            $statusVal = strtolower(strval($respData['status'] ?? ''));
            if (($statusVal === 'true' || $statusVal === '1') && !empty($respData['upiLink'])) {
                $isSuccess = true;
            }
        }

        if (!$isSuccess) {
            $errMsg = $respData['msg'] ?? $respData['message'] ?? ($requestError ?: 'Failed to create order on Shaymavenue');

            // Handle IP whitelisting or Schema not set requirement
            if (stripos($errMsg, "isn't whitelisted") !== false || stripos($errMsg, "whitelisted") !== false || stripos($errMsg, "Schema not set") !== false) {
                // If IP is not whitelisted or Schema not set yet in merchant dashboard, fallback to preview intent so user can proceed
                $demoUpiLink = "upi://pay?pa=paytm-83967761@ptybl&pn=ELITE%20TOOLISTIC&mc=7372&tr={$clientTxnId}&am={$amountStr}&cu=INR";
                $record = [
                    'gateway' => 'shaymavenue',
                    'client_txn_id' => $clientTxnId,
                    'amount' => $orderAmount,
                    'customer_name' => $fullName,
                    'customer_email' => $email,
                    'customer_mobile' => $mobile,
                    'upiLink' => $demoUpiLink,
                    'created_at' => date('Y-m-d H:i:s'),
                    'status' => 'PENDING',
                    'note' => $errMsg . ' Please ensure your IP is whitelisted and Scheme/Schema is activated in Shaymavenue dashboard.'
                ];
                if (!is_dir(__DIR__ . '/transactions')) {
                    @mkdir(__DIR__ . '/transactions', 0777, true);
                }
                @file_put_contents(__DIR__ . "/transactions/{$clientTxnId}.json", json_encode($record, JSON_PRETTY_PRINT));
                $checkoutUrl = "{$origin}/api/pay_shaym.php?txn={$clientTxnId}&amount=" . urlencode($amountStr) . "&upi=" . urlencode($demoUpiLink);

                http_response_code(200);
                echo json_encode([
                    'success' => true,
                    'gateway' => 'shaymavenue',
                    'checkout_url' => $checkoutUrl,
                    'PaymentProcessUrl' => $checkoutUrl,
                    'client_txn_id' => $clientTxnId,
                    'upiLink' => $demoUpiLink,
                    'amount' => $orderAmount,
                    'warning' => $errMsg . ' (Please activate a Scheme/Commission Plan for Merchant ID in your Shaymavenue dashboard).'
                ], JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES);
                exit;
            }

            // Friendly fallback if credentials not yet configured
            if ($shaymMid === 'SHYAM7294xxxxx' || stripos($errMsg, 'Wrong Merchant') !== false) {
                // Generate a preview UPI link so user can test UI flow immediately
                $demoUpiLink = "upi://pay?pa=paytm-83967761@ptybl&pn=ELITE%20TOOLISTIC&mc=7372&tr={$clientTxnId}&am={$amountStr}&cu=INR";
                $record = [
                    'gateway' => 'shaymavenue',
                    'client_txn_id' => $clientTxnId,
                    'amount' => $orderAmount,
                    'customer_name' => $fullName,
                    'customer_email' => $email,
                    'customer_mobile' => $mobile,
                    'upiLink' => $demoUpiLink,
                    'created_at' => date('Y-m-d H:i:s'),
                    'status' => 'PENDING',
                    'note' => 'Preview intent. Set live SHAYMAVENUE_MID and SHAYMAVENUE_API_KEY in api/config.php'
                ];
                if (!is_dir(__DIR__ . '/transactions')) {
                    @mkdir(__DIR__ . '/transactions', 0777, true);
                }
                @file_put_contents(__DIR__ . "/transactions/{$clientTxnId}.json", json_encode($record, JSON_PRETTY_PRINT));
                $checkoutUrl = "{$origin}/api/pay_shaym.php?txn={$clientTxnId}&amount=" . urlencode($amountStr) . "&upi=" . urlencode($demoUpiLink);

                http_response_code(200);
                echo json_encode([
                    'success' => true,
                    'gateway' => 'shaymavenue',
                    'checkout_url' => $checkoutUrl,
                    'PaymentProcessUrl' => $checkoutUrl,
                    'client_txn_id' => $clientTxnId,
                    'upiLink' => $demoUpiLink,
                    'amount' => $orderAmount,
                    'warning' => 'Shaymavenue credentials not yet configured in api/config.php.'
                ], JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES);
                exit;
            }

            http_response_code(400);
            echo json_encode([
                'success' => false,
                'error' => "Shaymavenue Gateway: " . $errMsg,
                'details' => $respData,
                'hint' => 'Please set valid SHAYMAVENUE_MID and SHAYMAVENUE_API_KEY in api/config.php.'
            ], JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES);
            exit;
        }

        // Cache transaction record for status polling and verification
        $record = [
            'gateway' => 'shaymavenue',
            'client_txn_id' => $clientTxnId,
            'amount' => $orderAmount,
            'customer_name' => $fullName,
            'customer_email' => $email,
            'customer_mobile' => $mobile,
            'upiLink' => $respData['upiLink'] ?? '',
            'created_at' => date('Y-m-d H:i:s'),
            'status' => 'PENDING',
            'raw_create_response' => $respData
        ];
        if (!is_dir(__DIR__ . '/transactions')) {
            @mkdir(__DIR__ . '/transactions', 0777, true);
        }
        @file_put_contents(__DIR__ . "/transactions/{$clientTxnId}.json", json_encode($record, JSON_PRETTY_PRINT));

        $checkoutUrl = "{$origin}/api/pay_shaym.php?txn={$clientTxnId}&amount=" . urlencode($amountStr) . "&upi=" . urlencode($respData['upiLink'] ?? '');

        http_response_code(200);
        echo json_encode([
            'success' => true,
            'gateway' => 'shaymavenue',
            'checkout_url' => $checkoutUrl,
            'PaymentProcessUrl' => $checkoutUrl,
            'client_txn_id' => $clientTxnId,
            'upiLink' => $respData['upiLink'] ?? '',
            'amount' => $orderAmount,
            'raw' => $respData
        ], JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES);
        exit;
    }

    // ============================================
    // 3. PayAlma Gateway Flow
    // ============================================
    if ($gateway === 'payalma') {
        $PAYALMA_API_URL = defined('PAYALMA_API_URL') ? PAYALMA_API_URL : 'https://gate.payalma.com/api/v1/purchases/';
        $PAYALMA_BRAND_ID = defined('PAYALMA_BRAND_ID') ? PAYALMA_BRAND_ID : '9a0999f4-1298-4336-8b85-7c5d86238553';
        $PAYALMA_API_KEY = defined('PAYALMA_API_KEY') ? PAYALMA_API_KEY : 'q_H9dTYyAEtoFVVhGPkREQLc27gGVIq3g8EONZemZN4wEvcqcZBou-7LckEecYcxVyjW46kSrvV6sSSNNnOWXA==';
        $PAYALMA_UPI_VPA = defined('PAYALMA_UPI_VPA') ? PAYALMA_UPI_VPA : 'payalma@icici';

        $clientTxnId = 'ALMA' . date('YmdHis') . rand(100, 999);
        $amountStr = number_format($orderAmount, 2, '.', '');
        $upiLink = "upi://pay?pa={$PAYALMA_UPI_VPA}&pn=ELITE%20TOOLISTIC&mc=7372&tr={$clientTxnId}&am={$amountStr}&cu=INR";
        $paisaAmount = round($orderAmount * 100);

        $payalmaProducts = [];
        if (isset($input['purchase']['products']) && is_array($input['purchase']['products']) && count($input['purchase']['products']) === 1) {
            $payalmaProducts = [
                [
                    'name' => $input['purchase']['products'][0]['name'] ?? 'Course Enrollment',
                    'price' => $paisaAmount,
                    'quantity' => 1
                ]
            ];
        } elseif (isset($input['purchase']['products']) && is_array($input['purchase']['products']) && count($input['purchase']['products']) > 1) {
            $prodSum = 0;
            foreach ($input['purchase']['products'] as $p) {
                $pPrice = floatval($p['price'] ?? 0);
                $prodSum += ($pPrice > 10000 ? $pPrice : round($pPrice * 100)) * intval($p['quantity'] ?? 1);
            }
            foreach ($input['purchase']['products'] as $prod) {
                $pPrice = floatval($prod['price'] ?? 0);
                $basePaisa = ($pPrice > 10000 ? $pPrice : round($pPrice * 100));
                $pricePaisa = ($prodSum > 0) ? max(100, round(($basePaisa / $prodSum) * $paisaAmount)) : $paisaAmount;
                $payalmaProducts[] = [
                    'name' => $prod['name'] ?? 'Course Enrollment',
                    'price' => $pricePaisa,
                    'quantity' => intval($prod['quantity'] ?? 1)
                ];
            }
        }
        if (empty($payalmaProducts)) {
            $payalmaProducts = [
                [
                    'name' => 'Course Enrollment',
                    'price' => $paisaAmount,
                    'quantity' => 1
                ]
            ];
        }

        $payalmaPayload = [
            'brand_id' => $PAYALMA_BRAND_ID,
            'client' => [
                'email' => $email,
                'full_name' => $fullName,
                'phone' => $mobile,
                'country' => 'IN'
            ],
            'purchase' => [
                'currency' => 'INR',
                'products' => $payalmaProducts
            ],
            'success_redirect' => $redirectUrl,
            'failure_redirect' => $input['failure_redirect'] ?? "{$origin}/failure",
            'cancel_redirect' => "{$origin}/failure"
        ];

        $clientIp = $_SERVER['HTTP_X_FORWARDED_FOR'] ?? $_SERVER['HTTP_X_REAL_IP'] ?? $_SERVER['REMOTE_ADDR'] ?? '';
        if ($clientIp && strpos($clientIp, ',') !== false) {
            $parts = explode(',', $clientIp);
            $clientIp = trim($parts[0]);
        }

        $headers = [
            'Content-Type: application/json',
            'Authorization: Bearer ' . $PAYALMA_API_KEY
        ];
        if (!empty($clientIp)) {
            $headers[] = 'X-Forwarded-For: ' . $clientIp;
            $headers[] = 'X-Real-IP: ' . $clientIp;
        }

        $jsonPayload = json_encode($payalmaPayload);
        $almaRespData = null;

        if (function_exists('curl_init')) {
            $ch = curl_init($PAYALMA_API_URL);
            curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
            curl_setopt($ch, CURLOPT_POST, true);
            curl_setopt($ch, CURLOPT_POSTFIELDS, $jsonPayload);
            curl_setopt($ch, CURLOPT_HTTPHEADER, $headers);
            curl_setopt($ch, CURLOPT_SSL_VERIFYPEER, false);
            curl_setopt($ch, CURLOPT_TIMEOUT, 15);
            $response = curl_exec($ch);
            unset($ch);
            if ($response) {
                $almaRespData = json_decode($response, true);
            }
        }

        // Cache transaction record for status polling and verification
        $record = [
            'gateway' => 'payalma',
            'client_txn_id' => $clientTxnId,
            'amount' => $orderAmount,
            'customer_name' => $fullName,
            'customer_email' => $email,
            'customer_mobile' => $mobile,
            'upiLink' => $upiLink,
            'payalma_id' => $almaRespData['id'] ?? null,
            'created_at' => date('Y-m-d H:i:s'),
            'status' => 'PENDING',
            'raw_create_response' => $almaRespData
        ];
        if (!is_dir(__DIR__ . '/transactions')) {
            @mkdir(__DIR__ . '/transactions', 0777, true);
        }
        @file_put_contents(__DIR__ . "/transactions/{$clientTxnId}.json", json_encode($record, JSON_PRETTY_PRINT));

        $checkoutUrl = "{$origin}/api/pay_payalma.php?txn={$clientTxnId}&amount=" . urlencode($amountStr) . "&upi=" . urlencode($upiLink);

        http_response_code(200);
        echo json_encode([
            'success' => true,
            'gateway' => 'payalma',
            'checkout_url' => $checkoutUrl,
            'PaymentProcessUrl' => $checkoutUrl,
            'client_txn_id' => $clientTxnId,
            'upiLink' => $upiLink,
            'amount' => $orderAmount,
            'raw' => $almaRespData ?? []
        ], JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES);
        exit;
    }

    // ============================================
    // 4. PayG Gateway Flow
    // ============================================
    $PAYG_MID = '7CD3014B5F92738';
    $PAYG_AUTH_KEY = '0xcdc9c2104f990a4f871fd2e7f28d2e';
    $PAYG_AUTH_TOKEN = '0x093ebb3de7f0df468aa94fbbfabeca';
    $PAYG_ENC_KEY = '0x8dba5a069e1cad4ab92198f9292bfb';
    $PAYG_SECURE_HASH_KEY = '0xdf17607f3ccd654eb01626a0b1abf5';
    $PAYG_API_URL = 'https://apiv2.payg.in/payment/api/order/create';

    // Construct PayG Payload
    $paygPayload = [
        'MID' => $PAYG_MID,
        'UniqueRequestId' => $uniqueRequestId,
        'OrderAmount' => $orderAmount,
        'OrderType' => 'PAYMENT',
        'CustomerData' => [
            'FirstName' => $firstName,
            'LastName' => $lastName,
            'Email' => $email,
            'MobileNo' => $mobile
        ],
        'ProductData' => json_encode([
            'PaymentReason' => 'Elite Toolistic Course Enrollment'
        ]),
        'RedirectUrl' => $redirectUrl
    ];

    // Generate Basic Auth Header
    $authString = "{$PAYG_AUTH_KEY}:{$PAYG_AUTH_TOKEN}:M:{$PAYG_MID}";
    $authHeader = 'Basic ' . base64_encode($authString);
    $jsonPayload = json_encode($paygPayload);

    $response = false;
    $httpCode = 0;
    $requestError = '';

    // Preferred: cURL
    if (function_exists('curl_init')) {
        $ch = curl_init($PAYG_API_URL);
        $headers = [
            'Content-Type: application/json',
            'Authorization: ' . $authHeader
        ];

        curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
        curl_setopt($ch, CURLOPT_POST, true);
        curl_setopt($ch, CURLOPT_POSTFIELDS, $jsonPayload);
        curl_setopt($ch, CURLOPT_HTTPHEADER, $headers);
        curl_setopt($ch, CURLOPT_SSL_VERIFYPEER, false);
        curl_setopt($ch, CURLOPT_SSL_VERIFYHOST, false);
        curl_setopt($ch, CURLOPT_TIMEOUT, 30);

        $response = curl_exec($ch);
        $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
        $requestError = curl_error($ch);
        unset($ch);
    } else {
        // Fallback: stream_context if cURL extension is not installed
        $opts = [
            'http' => [
                'method' => 'POST',
                'header' => "Content-Type: application/json\r\n" .
                            "Authorization: " . $authHeader . "\r\n",
                'content' => $jsonPayload,
                'timeout' => 30,
                'ignore_errors' => true
            ],
            'ssl' => [
                'verify_peer' => false,
                'verify_peer_name' => false
            ]
        ];
        $context = stream_context_create($opts);
        $response = @file_get_contents($PAYG_API_URL, false, $context);
        if (isset($http_response_header) && is_array($http_response_header)) {
            foreach ($http_response_header as $headerLine) {
                if (preg_match('#HTTP/\S+\s+(\d+)#', $headerLine, $m)) {
                    $httpCode = intval($m[1]);
                    break;
                }
            }
        }
        if ($response === false) {
            $requestError = 'Unable to connect to PayG server via file_get_contents.';
        }
    }

    if ($response === false || empty($response)) {
        http_response_code(500);
        echo json_encode([
            "error" => "Payment gateway connection error: " . ($requestError ?: 'Unknown network error')
        ]);
        exit;
    }

    $respData = json_decode($response, true);

    // Normalize PayG Error structure (could be array [ {...} ] or single object { ... })
    $isError = false;
    $errCode = '';
    $errMsg = '';

    if (is_array($respData)) {
        if (isset($respData[0]) && is_array($respData[0])) {
            $item = $respData[0];
            $errCode = $item['Code'] ?? $item['code'] ?? '';
            $errMsg = $item['DeveloperMessage'] ?? $item['Message'] ?? $item['message'] ?? '';
            if (!empty($errCode) || !empty($errMsg)) {
                $isError = true;
            }
        } elseif (isset($respData['Code']) || isset($respData['code']) || (isset($respData['status']) && $respData['status'] === false)) {
            $errCode = $respData['Code'] ?? $respData['code'] ?? '';
            $errMsg = $respData['DeveloperMessage'] ?? $respData['Message'] ?? $respData['message'] ?? '';
            $isError = true;
        }
    }

    if ($httpCode >= 400) {
        $isError = true;
        if (empty($errMsg)) {
            $errMsg = 'Payment gateway responded with HTTP status ' . $httpCode;
        }
    }

    if ($isError && empty($respData['PaymentProcessUrl'])) {
        // Special friendly handling for IP Whitelisting error
        if ($errCode === '0055' || stripos($errMsg, 'not whitelisted') !== false) {
            // Attempt to extract IP from PayG response message if present
            $ipInMsg = '';
            if (preg_match('/\b\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}\b/', $errMsg, $matches)) {
                $ipInMsg = $matches[0];
            }
            $serverIp = $ipInMsg ?: getServerPublicIP();
            $errMsg = "Server IP [{$serverIp}] is not whitelisted in PayG dashboard (Code: 0055). Please whitelist IP {$serverIp} in PayG Settings -> IP Whitelist.";
        }

        http_response_code($httpCode >= 400 ? $httpCode : 400);
        echo json_encode([
            "error" => $errMsg ?: 'Payment gateway error',
            "code" => $errCode,
            "details" => $respData
        ]);
        exit;
    }

    // Success response: Return PaymentProcessUrl & OrderKeyId
    $paymentUrl = $respData['PaymentProcessUrl'] ?? null;
    if ($paymentUrl) {
        http_response_code(200);
        echo json_encode([
            "success" => true,
            "checkout_url" => $paymentUrl,
            "PaymentProcessUrl" => $paymentUrl,
            "OrderKeyId" => $respData['OrderKeyId'] ?? '',
            "raw" => $respData
        ]);
        exit;
    }

    // Fallback if unexpected format
    if (is_array($respData)) {
        http_response_code($httpCode ?: 200);
        echo json_encode($respData);
    } else {
        http_response_code(500);
        echo json_encode([
            "error" => "Unexpected payment gateway response format.",
            "raw" => $response
        ]);
    }
} catch (Throwable $e) {
    http_response_code(500);
    echo json_encode([
        "error" => "Internal server error during checkout initiation: " . $e->getMessage()
    ]);
}
