<?php
/**
 * PayAlma Checkout Interface
 * URL: https://payalma.com/
 * Live Key: q_H9dTYyAEtoFVVhGPkREQLc27gGVIq3g8EONZemZN4wEvcqcZBou-7LckEecYcxVyjW46kSrvV6sSSNNnOWXA==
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

if (empty($upiLink)) {
    $upiLink = "upi://pay?pa=payalma@icici&pn=ELITE%20TOOLISTIC&mc=7372&tr={$cleanTxnId}&am={$amount}&cu=INR";
}
?>
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Pay via PayAlma | ELITE TOOLISTIC Secure Gateway</title>
  <link rel="icon" type="image/png" href="/images/LOGO.png" />
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Space+Grotesk:wght@600;700&display=swap" rel="stylesheet">
  <script src="/assets/qrcode.min.js" onerror="this.onerror=null;this.src='https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js'"></script>
  <style>
    :root {
      --primary: #4f46e5;
      --primary-dark: #4338ca;
      --primary-light: #818cf8;
      --secondary: #0f172a;
      --accent: #10b981;
      --bg-gradient: linear-gradient(135deg, #090d16 0%, #1e1b4b 50%, #0f172a 100%);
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

    body::before {
      content: '';
      position: absolute;
      width: 500px;
      height: 500px;
      background: radial-gradient(circle, rgba(99, 102, 241, 0.25) 0%, rgba(99, 102, 241, 0) 70%);
      top: 10%;
      left: 50%;
      transform: translateX(-50%);
      pointer-events: none;
    }

    .checkout-wrapper {
      width: 100%;
      max-width: 480px;
      position: relative;
      z-index: 1;
    }

    .brand-header {
      text-align: center;
      margin-bottom: 20px;
    }

    .brand-logo {
      height: 44px;
      margin-bottom: 8px;
      filter: drop-shadow(0 4px 12px rgba(0,0,0,0.4));
    }

    .brand-title {
      font-family: 'Space Grotesk', sans-serif;
      font-size: 1.3rem;
      font-weight: 700;
      color: #ffffff;
      letter-spacing: -0.02em;
    }

    .checkout-card {
      background: var(--card-bg);
      border-radius: 20px;
      padding: 28px 24px;
      box-shadow: 0 20px 40px -15px rgba(0, 0, 0, 0.4), 0 0 0 1px rgba(255, 255, 255, 0.1);
      position: relative;
      overflow: hidden;
    }

    .card-top-bar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 18px;
      padding-bottom: 14px;
      border-bottom: 1px solid var(--border);
    }

    .gateway-badge {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      background: #eef2ff;
      color: #4338ca;
      font-size: 0.75rem;
      font-weight: 700;
      padding: 4px 10px;
      border-radius: 999px;
      border: 1px solid #c7d2fe;
      letter-spacing: 0.02em;
      text-transform: uppercase;
    }

    .live-badge {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      background: #ecfdf5;
      color: #065f46;
      font-size: 0.72rem;
      font-weight: 700;
      padding: 4px 9px;
      border-radius: 999px;
      border: 1px solid #a7f3d0;
    }

    .live-indicator-dot {
      width: 7px;
      height: 7px;
      background: #10b981;
      border-radius: 50%;
      box-shadow: 0 0 8px #10b981;
      animation: pulse 1.5s infinite;
    }

    @keyframes pulse {
      0% { opacity: 1; transform: scale(1); }
      50% { opacity: 0.4; transform: scale(0.85); }
      100% { opacity: 1; transform: scale(1); }
    }

    .amount-box {
      text-align: center;
      background: linear-gradient(180deg, #f8fafc 0%, #f1f5f9 100%);
      border-radius: 14px;
      padding: 16px;
      margin-bottom: 20px;
      border: 1px solid #e2e8f0;
    }

    .amount-label {
      font-size: 0.8rem;
      color: var(--text-muted);
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      margin-bottom: 4px;
    }

    .amount-value {
      font-size: 2.2rem;
      font-weight: 800;
      color: #0f172a;
      letter-spacing: -0.03em;
    }

    .order-meta {
      display: flex;
      justify-content: space-between;
      font-size: 0.78rem;
      color: var(--text-muted);
      margin-top: 8px;
      padding-top: 8px;
      border-top: 1px dashed #cbd5e1;
    }

    .qr-container {
      display: flex;
      justify-content: center;
      align-items: center;
      padding: 16px;
      background: #ffffff;
      border-radius: 16px;
      border: 1.5px solid #e2e8f0;
      box-shadow: 0 4px 12px rgba(15, 23, 42, 0.04);
      margin-bottom: 16px;
      min-height: 200px;
    }

    .qr-helper-text {
      text-align: center;
      font-size: 0.85rem;
      font-weight: 600;
      color: #334155;
      margin-bottom: 12px;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
    }

    .supported-apps {
      display: flex;
      justify-content: center;
      gap: 8px;
      margin-bottom: 16px;
      flex-wrap: wrap;
    }

    .app-badge {
      font-size: 0.72rem;
      background: #f1f5f9;
      color: #475569;
      padding: 3px 8px;
      border-radius: 6px;
      font-weight: 600;
    }

    .mobile-pay-btn {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      width: 100%;
      background: linear-gradient(135deg, #4f46e5 0%, #6366f1 100%);
      color: #ffffff;
      padding: 14px 18px;
      border-radius: 12px;
      font-weight: 700;
      font-size: 0.95rem;
      text-decoration: none;
      box-shadow: 0 4px 14px rgba(79, 70, 229, 0.35);
      transition: all 0.2s ease;
      margin-bottom: 14px;
      border: none;
      cursor: pointer;
    }

    .mobile-pay-btn:hover {
      transform: translateY(-1px);
      box-shadow: 0 6px 18px rgba(79, 70, 229, 0.45);
    }

    .confirm-btn {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      width: 100%;
      background: #10b981;
      color: #ffffff;
      padding: 12px 16px;
      border-radius: 10px;
      font-weight: 600;
      font-size: 0.88rem;
      border: none;
      cursor: pointer;
      transition: all 0.2s ease;
      margin-bottom: 12px;
    }

    .confirm-btn:hover {
      background: #059669;
    }

    .timer-bar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      background: #f8fafc;
      padding: 10px 14px;
      border-radius: 10px;
      font-size: 0.82rem;
      color: #64748b;
      margin-bottom: 14px;
      border: 1px solid #e2e8f0;
    }

    .timer-count {
      font-weight: 700;
      color: #ef4444;
      font-variant-numeric: tabular-nums;
    }

    .status-check-box {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      font-size: 0.8rem;
      color: #64748b;
      padding: 6px;
      margin-bottom: 12px;
    }

    .pulse-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: #3b82f6;
      animation: pulse 1.2s infinite;
    }

    .card-footer-actions {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-top: 10px;
      padding-top: 12px;
      border-top: 1px solid var(--border);
      font-size: 0.78rem;
    }

    .cancel-link {
      color: #64748b;
      text-decoration: none;
      font-weight: 600;
      transition: color 0.15s;
    }

    .cancel-link:hover {
      color: #0f172a;
    }

    .gateway-credit {
      color: #94a3b8;
      font-weight: 500;
    }

    .success-overlay {
      display: none;
      position: absolute;
      inset: 0;
      background: #ffffff;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 24px;
      text-align: center;
      z-index: 10;
      animation: fadeIn 0.3s ease;
    }

    @keyframes fadeIn {
      from { opacity: 0; transform: scale(0.95); }
      to { opacity: 1; transform: scale(1); }
    }

    .success-icon-wrap {
      width: 64px;
      height: 64px;
      border-radius: 50%;
      background: #dcfce7;
      color: #16a34a;
      display: flex;
      align-items: center;
      justify-content: center;
      margin-bottom: 16px;
    }

    .success-title {
      font-size: 1.3rem;
      font-weight: 800;
      color: #0f172a;
      margin-bottom: 8px;
    }

    .success-desc {
      font-size: 0.88rem;
      color: #64748b;
      line-height: 1.4;
    }
  </style>
</head>
<body>

  <div class="checkout-wrapper">
    <div class="brand-header">
      <img src="/images/LOGO.png" alt="ELITE TOOLISTIC" class="brand-logo" onerror="this.style.display='none'">
      <h1 class="brand-title">ELITE TOOLISTIC</h1>
    </div>

    <div class="checkout-card">
      <div class="card-top-bar">
        <span class="gateway-badge">PayAlma Gateway</span>
        <span class="live-badge">
          <span class="live-indicator-dot"></span>
          Live Key Active
        </span>
      </div>

      <div class="amount-box">
        <div class="amount-label">Amount Payable</div>
        <div class="amount-value" id="disp-amount">₹<?php echo $amountFormatted; ?></div>
        <div class="order-meta">
          <span>Order ID: <strong id="disp-order"><?php echo htmlspecialchars($cleanTxnId); ?></strong></span>
          <span>Security: <strong>256-Bit SSL</strong></span>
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
      <a id="btn-pay-upi" href="<?php echo htmlspecialchars($upiLink); ?>" class="mobile-pay-btn">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 15h-2v-6h2v6zm4 0h-2V7h2v10z"/></svg>
        Pay via UPI App (PhonePe / GPay)
      </a>

      <div class="timer-bar">
        <span>Session Validity:</span>
        <span class="timer-count" id="countdown">04:59</span>
      </div>

      <div class="status-check-box">
        <span class="pulse-dot"></span>
        <span id="status-text">Awaiting PayAlma gateway confirmation...</span>
      </div>

      <div class="card-footer-actions">
        <a href="/" class="cancel-link">← Cancel & Return</a>
        <span class="gateway-credit">Powered by PayAlma.com</span>
      </div>

      <!-- Success Screen Overlay -->
      <div id="success-overlay" class="success-overlay">
        <div class="success-icon-wrap">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20 6 9 17 4 12"/></svg>
        </div>
        <h2 class="success-title">Payment Successful!</h2>
        <p class="success-desc">Your PayAlma transaction has been verified. Redirecting to course activation...</p>
      </div>
    </div>
  </div>

  <script>
    const clientTxnId = "<?php echo htmlspecialchars($cleanTxnId); ?>";
    const amountVal = <?php echo floatval($amount); ?>;
    const upiLink = "<?php echo addslashes($upiLink); ?>";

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
      document.getElementById("qrcode-target").innerHTML = 
        '<img src="https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=' + encodeURIComponent(upiLink) + '" alt="UPI QR Code" style="width:200px;height:200px;" />';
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

    // Robust status query supporting root and relative endpoints
    async function queryStatus(extraParams = '') {
      const endpoints = [
        `/api/payalma_status.php?txn=${encodeURIComponent(clientTxnId)}&t=${Date.now()}${extraParams}`,
        `payalma_status.php?txn=${encodeURIComponent(clientTxnId)}&t=${Date.now()}${extraParams}`,
        `/api/payalma_status?txn=${encodeURIComponent(clientTxnId)}&t=${Date.now()}${extraParams}`
      ];
      for (const url of endpoints) {
        try {
          const res = await fetch(url);
          if (res.ok) {
            const data = await res.json();
            return data;
          }
        } catch (e) {}
      }
      return null;
    }

    // Auto-poll transaction status every 3 seconds
    let isChecking = false;
    async function checkStatus() {
      if (isChecking || timeLeft <= 0) return;
      isChecking = true;

      try {
        const data = await queryStatus('');
        if (data && (data.status === 'SUCCESS' || data.verified === true)) {
          triggerSuccess(data.redirect);
        }
      } catch (err) {
        console.warn("PayAlma poll error:", err);
      } finally {
        isChecking = false;
      }
    }

    const pollInterval = setInterval(checkStatus, 3000);

    function triggerSuccess(redirectUrl) {
      clearInterval(pollInterval);
      clearInterval(timerInterval);
      document.getElementById("success-overlay").style.display = "flex";
      const target = redirectUrl || `/success?gateway=payalma&txnid=${encodeURIComponent(clientTxnId)}&amount=${encodeURIComponent(amountVal)}`;
      setTimeout(() => {
        window.location.href = target;
      }, 1600);
    }
  </script>
</body>
</html>
