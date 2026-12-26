<?php
/**
 * Shaymavenue UPI & QR Code Checkout Interface
 * Displays dynamic QR code, mobile UPI intent buttons, 5-minute validity countdown,
 * and automatic real-time transaction polling.
 */

ini_set('display_errors', '0');
error_reporting(0);

$txnId = trim($_GET['txn'] ?? $_GET['client_txn_id'] ?? '');
$cleanTxnId = preg_replace('/[^a-zA-Z0-9_\-]/', '', $txnId);

$recordFile = __DIR__ . "/transactions/{$cleanTxnId}.json";
$txnData = [];

if (!empty($cleanTxnId) && file_exists($recordFile)) {
    $txnData = json_decode(@file_get_contents($recordFile), true) ?: [];
}

$amount = $txnData['amount'] ?? $_GET['amount'] ?? '100';
$amountFormatted = number_format(floatval($amount), 2);
$customerName = $txnData['customer_name'] ?? 'Learner';
$customerMobile = $txnData['customer_mobile'] ?? '9876543210';
$upiLink = $txnData['upiLink'] ?? $_GET['upi'] ?? '';

// Fallback if upiLink wasn't cached yet
if (empty($upiLink)) {
    $upiLink = "upi://pay?pa=shaymavenue@paytm&pn=Elite%20Toolistic&am={$amount}&cu=INR&tr={$cleanTxnId}";
}
?>
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Pay via UPI | ELITE TOOLISTIC Secure Checkout</title>
  <link rel="icon" type="image/png" href="/images/LOGO.png" />
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Space+Grotesk:wght@600;700&display=swap" rel="stylesheet">
  <script src="/assets/qrcode.min.js" onerror="this.onerror=null;this.src='https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js'"></script>
  <style>
    :root {
      --primary: #2563eb;
      --primary-dark: #1d4ed8;
      --primary-light: #60a5fa;
      --secondary: #0f172a;
      --accent: #10b981;
      --bg-gradient: linear-gradient(135deg, #0f172a 0%, #1e1b4b 50%, #0f172a 100%);
      --card-bg: rgba(255, 255, 255, 0.98);
      --text-main: #0f172a;
      --text-muted: #64748b;
      --border: #e2e8f0;
    }

    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
      font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif;
    }

    body {
      min-height: 100vh;
      background: var(--bg-gradient);
      color: var(--text-main);
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 24px 16px;
      position: relative;
    }

    /* Ambient background glow */
    body::before {
      content: '';
      position: absolute;
      width: 500px;
      height: 500px;
      background: radial-gradient(circle, rgba(99, 102, 241, 0.22) 0%, rgba(99, 102, 241, 0) 70%);
      top: 10%;
      left: 50%;
      transform: translateX(-50%);
      pointer-events: none;
    }

    .checkout-wrapper {
      width: 100%;
      max-width: 480px;
      position: relative;
      z-index: 10;
    }

    .brand-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 16px;
      padding: 0 4px;
    }

    .brand-logo-wrap {
      display: flex;
      align-items: center;
      gap: 10px;
      text-decoration: none;
    }

    .brand-logo-wrap img {
      height: 38px;
      width: auto;
      border-radius: 8px;
    }

    .brand-title {
      font-size: 1.1rem;
      font-weight: 800;
      color: #ffffff;
      letter-spacing: -0.01em;
      font-family: 'Space Grotesk', sans-serif;
    }

    .secure-pill {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      background: rgba(16, 185, 129, 0.15);
      border: 1px solid rgba(16, 185, 129, 0.4);
      color: #34d399;
      font-size: 0.75rem;
      font-weight: 600;
      padding: 4px 10px;
      border-radius: 999px;
      letter-spacing: 0.02em;
    }

    .card {
      background: var(--card-bg);
      border-radius: 24px;
      padding: 28px 24px 24px;
      box-shadow: 0 25px 60px rgba(0, 0, 0, 0.35), 0 0 40px rgba(99, 102, 241, 0.15);
      border: 1px solid rgba(255, 255, 255, 0.6);
      text-align: center;
      position: relative;
      overflow: hidden;
    }

    .card::before {
      content: '';
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      height: 5px;
      background: linear-gradient(90deg, #3b82f6, #6366f1, #8b5cf6, #10b981);
    }

    .amount-display {
      margin-bottom: 20px;
      padding: 16px;
      background: #f8fafc;
      border: 1px solid var(--border);
      border-radius: 16px;
    }

    .amount-label {
      font-size: 0.8rem;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: var(--text-muted);
      font-weight: 600;
      margin-bottom: 4px;
    }

    .amount-value {
      font-size: 2.2rem;
      font-weight: 800;
      color: #0f172a;
      letter-spacing: -0.02em;
    }

    .order-meta {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 0.78rem;
      color: var(--text-muted);
      margin-top: 8px;
      padding-top: 8px;
      border-top: 1px dashed var(--border);
    }

    .order-meta strong {
      color: #334155;
    }

    .qr-container {
      background: #ffffff;
      border: 2px solid #e2e8f0;
      border-radius: 20px;
      padding: 18px;
      display: inline-block;
      margin: 6px auto 14px;
      position: relative;
      box-shadow: 0 4px 16px rgba(0, 0, 0, 0.05);
    }

    #qrcode-target {
      display: flex;
      justify-content: center;
      align-items: center;
      min-width: 200px;
      min-height: 200px;
    }

    #qrcode-target img, #qrcode-target canvas {
      display: block;
      margin: 0 auto;
      max-width: 100%;
      border-radius: 6px;
    }

    .qr-helper-text {
      font-size: 0.82rem;
      color: #475569;
      font-weight: 600;
      margin-bottom: 12px;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
    }

    /* UPI Badges */
    .supported-apps {
      display: flex;
      justify-content: center;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
      margin-bottom: 20px;
    }

    .app-badge {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      background: #f1f5f9;
      padding: 5px 10px;
      border-radius: 8px;
      font-size: 0.72rem;
      font-weight: 600;
      color: #334155;
      border: 1px solid #e2e8f0;
    }

    /* Action buttons */
    .mobile-pay-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 10px;
      width: 100%;
      padding: 14px 20px;
      background: linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%);
      color: #ffffff;
      font-size: 0.95rem;
      font-weight: 700;
      border-radius: 14px;
      text-decoration: none;
      box-shadow: 0 10px 20px rgba(37, 99, 235, 0.3);
      transition: all 0.2s ease;
      border: none;
      cursor: pointer;
      margin-bottom: 14px;
    }

    .mobile-pay-btn:hover {
      transform: translateY(-2px);
      box-shadow: 0 14px 25px rgba(37, 99, 235, 0.4);
    }

    .mobile-pay-btn svg {
      width: 20px;
      height: 20px;
      fill: currentColor;
    }

    /* Timer countdown */
    .timer-bar {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      font-size: 0.82rem;
      color: #64748b;
      margin-bottom: 16px;
      padding: 8px;
      background: #f8fafc;
      border-radius: 10px;
    }

    .timer-count {
      font-weight: 700;
      color: #dc2626;
      font-family: 'Space Grotesk', monospace;
    }

    /* Pulse checking status */
    .status-check-box {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      font-size: 0.78rem;
      color: #64748b;
      padding: 8px;
    }

    .pulse-dot {
      width: 8px;
      height: 8px;
      background: #10b981;
      border-radius: 50%;
      animation: pulse 1.6s infinite;
    }

    @keyframes pulse {
      0% { transform: scale(0.9); opacity: 0.6; }
      50% { transform: scale(1.4); opacity: 1; }
      100% { transform: scale(0.9); opacity: 0.6; }
    }

    /* Success overlay */
    .success-overlay {
      position: absolute;
      top: 0; left: 0; right: 0; bottom: 0;
      background: #ffffff;
      display: none;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 24px;
      z-index: 50;
      animation: fadeIn 0.3s ease;
    }

    .success-icon-wrap {
      width: 72px;
      height: 72px;
      background: #d1fae5;
      color: #059669;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      margin-bottom: 16px;
      box-shadow: 0 0 0 10px #ecfdf5;
    }

    .success-icon-wrap svg {
      width: 36px;
      height: 36px;
    }

    .success-title {
      font-size: 1.35rem;
      font-weight: 800;
      color: #065f46;
      margin-bottom: 8px;
    }

    .success-desc {
      font-size: 0.88rem;
      color: #475569;
      margin-bottom: 16px;
    }

    .card-footer-actions {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-top: 14px;
      padding-top: 14px;
      border-top: 1px solid var(--border);
    }

    .cancel-link {
      font-size: 0.8rem;
      color: #64748b;
      text-decoration: none;
      transition: color 0.2s;
    }

    .cancel-link:hover {
      color: #dc2626;
      text-decoration: underline;
    }

    .gateway-credit {
      font-size: 0.72rem;
      color: #94a3b8;
    }

    @keyframes fadeIn {
      from { opacity: 0; transform: scale(0.96); }
      to { opacity: 1; transform: scale(1); }
    }
  </style>
</head>
<body>

  <div class="checkout-wrapper">
    <div class="brand-header">
      <a href="/" class="brand-logo-wrap">
        <img src="/images/LOGO.png" alt="EliteToolistic Logo" />
        <span class="brand-title">ELITETOOLISTIC</span>
      </a>
      <span class="secure-pill">
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
        256-Bit SSL
      </span>
    </div>

    <div class="card">
      <div class="amount-display">
        <div class="amount-label">Payable Amount</div>
        <div class="amount-value">₹<?= htmlspecialchars($amountFormatted) ?></div>
        <div class="order-meta">
          <span>Order: <strong><?= htmlspecialchars($cleanTxnId ?: 'ORD-' . time()) ?></strong></span>
          <span>Customer: <strong><?= htmlspecialchars($customerName) ?></strong></span>
        </div>
      </div>

      <div class="qr-container">
        <div id="qrcode-target"></div>
      </div>

      <div class="qr-helper-text">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M7 7h.01M17 7h.01M7 17h.01M17 17h.01"/></svg>
        Scan QR with Any UPI App to Pay
      </div>

      <div class="supported-apps">
        <span class="app-badge">Google Pay</span>
        <span class="app-badge">PhonePe</span>
        <span class="app-badge">Paytm</span>
        <span class="app-badge">BHIM</span>
        <span class="app-badge">Cred</span>
      </div>

      <!-- Mobile Click to Pay Button -->
      <a id="btn-pay-upi" href="<?= htmlspecialchars($upiLink) ?>" class="mobile-pay-btn">
        <svg viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 15h-2v-6h2v6zm4 0h-2V7h2v10z"/></svg>
        Pay via UPI App (PhonePe / GPay)
      </a>

      <div class="timer-bar">
        <span>QR Validity (5 Mins):</span>
        <span class="timer-count" id="countdown">04:59</span>
      </div>

      <div class="status-check-box">
        <span class="pulse-dot"></span>
        <span id="status-text">Awaiting payment confirmation...</span>
      </div>

      <div class="card-footer-actions">
        <a href="/" class="cancel-link">← Cancel & Return</a>
        <span class="gateway-credit">Powered by Shaymavenue</span>
      </div>

      <!-- Success Screen Overlay -->
      <div id="success-overlay" class="success-overlay">
        <div class="success-icon-wrap">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20 6 9 17 4 12"/></svg>
        </div>
        <h2 class="success-title">Payment Successful!</h2>
        <p class="success-desc">Your payment has been verified. Redirecting to course activation...</p>
      </div>
    </div>
  </div>

  <script>
    const upiLink = <?= json_encode($upiLink) ?>;
    const clientTxnId = <?= json_encode($cleanTxnId) ?>;
    const amount = <?= json_encode($amount) ?>;

    // Render QR Code
    try {
      new QRCode(document.getElementById("qrcode-target"), {
        text: upiLink,
        width: 200,
        height: 200,
        colorDark: "#0f172a",
        colorLight: "#ffffff",
        correctLevel: QRCode.CorrectLevel.M
      });
    } catch (e) {
      console.error("QR render error:", e);
      // Fallback Google Chart QR API
      document.getElementById("qrcode-target").innerHTML = 
        '<img src="https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=' + encodeURIComponent(upiLink) + '" alt="UPI QR Code" />';
    }

    // 5-minute countdown timer
    let timeLeft = 300;
    const countdownEl = document.getElementById("countdown");
    const timerInterval = setInterval(() => {
      timeLeft--;
      if (timeLeft <= 0) {
        clearInterval(timerInterval);
        countdownEl.innerText = "EXPIRED";
        document.getElementById("status-text").innerText = "Payment session expired. Please return and try again.";
      } else {
        const m = Math.floor(timeLeft / 60).toString().padStart(2, '0');
        const s = (timeLeft % 60).toString().padStart(2, '0');
        countdownEl.innerText = `${m}:${s}`;
      }
    }, 1000);

    // Auto-poll transaction status every 3 seconds
    let isChecking = false;
    let pollCount = 0;
    const pollInterval = setInterval(async () => {
      if (isChecking || timeLeft <= 0) return;
      isChecking = true;
      pollCount++;

      try {
        const res = await fetch(`/api/shaym_status.php?txn=${encodeURIComponent(clientTxnId)}&t=${Date.now()}`);
        if (res.ok) {
          const data = await res.json();
          if (data.status === 'SUCCESS' || data.verified === true) {
            clearInterval(pollInterval);
            clearInterval(timerInterval);
            document.getElementById("success-overlay").style.display = "flex";
            const targetUrl = data.redirect || `/success?gateway=shaymavenue&txnid=${encodeURIComponent(clientTxnId)}&amount=${encodeURIComponent(amount)}`;
            setTimeout(() => {
              window.location.href = targetUrl;
            }, 1800);
            return;
          }
        }
      } catch (err) {
        console.warn("Status poll error:", err);
      } finally {
        isChecking = false;
      }
    }, 3000);
  </script>
</body>
</html>
