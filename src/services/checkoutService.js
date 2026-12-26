/**
 * Checkout Service for PayG Gateway Integration
 * Invokes /api/checkout backend proxy to initiate PayG payment session and return checkout redirect URL.
 */

/**
 * Parses numeric price from string or number
 */
function parsePrice(priceStr) {
  if (typeof priceStr === 'number') return priceStr;
  if (!priceStr) return 0;
  const num = String(priceStr).replace(/[^0-9]/g, '');
  return parseInt(num, 10) || 0;
}

/**
 * Initiates checkout session with chosen gateway (PayU or PayG) via /api/checkout
 * @param {Object} params
 * @param {Array} params.cartItems List of items in cart
 * @param {Number} params.totalAmount Grand total payable
 * @param {Object} params.clientDetails Customer details { name, email, mobile }
 * @param {String} params.gateway Gateway identifier ('payu' | 'payg')
 * @returns {Promise<Object>} Checkout session details
 */
export async function initiateCheckout({
  cartItems = [],
  totalAmount = 0,
  originalAmount = 0,
  discountAmount = 0,
  clientDetails = {},
  gateway = 'payu',
  newWindow = null,
  coupon = ''
}) {
  const calculatedTotal = (totalAmount && totalAmount > 0)
    ? totalAmount
    : (cartItems && cartItems.length > 0)
      ? cartItems.reduce((acc, item) => acc + (parsePrice(item.price) || 0) * (item.quantity || 1), 0)
      : 100;

  const isPayAlma = (gateway || '').toLowerCase() === 'payalma';

  // Compute product prices matching calculatedTotal for accurate gateway charges
  const totalOriginal = (cartItems && cartItems.length > 0)
    ? cartItems.reduce((acc, item) => acc + (parsePrice(item.price) || 0) * (item.quantity || 1), 0)
    : calculatedTotal;

  const products = (cartItems && cartItems.length > 0)
    ? cartItems.map((item, index) => {
        let finalItemPrice = 0;
        if (cartItems.length === 1) {
          finalItemPrice = calculatedTotal;
        } else {
          const itemBase = (parsePrice(item.price) || 1) * (item.quantity || 1);
          finalItemPrice = totalOriginal > 0
            ? Math.max(1, Math.round((itemBase / totalOriginal) * calculatedTotal))
            : Math.round(calculatedTotal / cartItems.length);
        }
        return {
          name: item.title || item.name || 'Course Enrollment',
          price: isPayAlma ? Math.round(finalItemPrice * 100) : finalItemPrice,
          quantity: item.quantity || 1
        };
      })
    : [
        {
          name: 'Course Enrollment',
          price: isPayAlma ? Math.round(calculatedTotal * 100) : calculatedTotal,
          quantity: 1
        }
      ];

  const customerMobile = (clientDetails?.mobile || clientDetails?.phone || '9876543210').trim();

  const payload = {
    gateway: gateway || 'payu',
    amount: calculatedTotal,
    originalAmount: originalAmount || totalOriginal || calculatedTotal,
    discountAmount: discountAmount || 0,
    cartItems: cartItems,
    coupon: coupon || '',
    couponApplied: coupon || '',
    discount_code: coupon || '',
    customer: {
      name: clientDetails?.name?.trim() || 'Valued Learner',
      email: clientDetails?.email?.trim() || 'customer@elitetoolistic.com',
      mobile: customerMobile
    },
    // Compatibility fields
    client: {
      email: clientDetails?.email?.trim() || 'customer@elitetoolistic.com',
      full_name: clientDetails?.name?.trim() || 'Valued Learner',
      phone: customerMobile,
      country: 'IN'
    },
    purchase: {
      currency: 'INR',
      products: products
    },
    origin: window.location.origin,
    redirect_url: `${window.location.origin}/success`,
    success_redirect: `${window.location.origin}/success`,
    failure_redirect: `${window.location.origin}/failure`,
    cancel_redirect: `${window.location.origin}/failure`
  };

  // Support both relative ('api/checkout.php') and absolute ('/api/checkout.php') paths
  // to support both domain root deployments and subfolder deployments on cPanel
  const endpoints = [
    'api/checkout.php',
    '/api/checkout.php',
    'api/checkout',
    '/api/checkout'
  ];

  let lastError = null;
  let lastStatus = 0;
  let lastStatusText = '';
  let lastSnippet = '';

  for (const endpoint of endpoints) {
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify(payload)
      });

      const contentType = response.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        const text = await response.text();
        lastStatus = response.status;
        lastStatusText = response.statusText || '';
        // Strip HTML tags for clean error message display
        lastSnippet = text.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 150);
        console.warn(`Endpoint ${endpoint} returned non-JSON response (${response.status}):`, text.slice(0, 300));
        continue;
      }

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || data.message || `Payment gateway error (${response.status})`);
      }

      // 1. PayU Hosted Checkout form POST redirect to NEW PAGE
      if (data.action && data.params) {
        if (newWindow && !newWindow.closed) {
          try {
            const form = newWindow.document.createElement('form');
            form.method = 'POST';
            form.action = data.action;
            Object.entries(data.params).forEach(([key, val]) => {
              const input = newWindow.document.createElement('input');
              input.type = 'hidden';
              input.name = key;
              input.value = val !== undefined && val !== null ? String(val) : '';
              form.appendChild(input);
            });
            newWindow.document.body.appendChild(form);
            form.submit();
            return { success: true, gateway: data.gateway || gateway, action: data.action };
          } catch (e) {
            console.warn('Unable to submit in pre-opened window, falling back to new tab form', e);
          }
        }

        // Standard new-tab form submission
        const form = document.createElement('form');
        form.method = 'POST';
        form.action = data.action;
        form.target = '_blank';
        form.style.display = 'none';

        Object.entries(data.params).forEach(([key, val]) => {
          const input = document.createElement('input');
          input.type = 'hidden';
          input.name = key;
          input.value = val !== undefined && val !== null ? String(val) : '';
          form.appendChild(input);
        });

        document.body.appendChild(form);
        form.submit();

        setTimeout(() => {
          if (document.body.contains(form)) {
            document.body.removeChild(form);
          }
        }, 1000);

        return { success: true, gateway: data.gateway || gateway, action: data.action };
      }

      // 2. Redirect-based Gateways (Shaymavenue UPI QR, PayG)
      const redirectUrl = data.checkout_url || data.PaymentProcessUrl || data.direct_post_url || data.url;
      if (redirectUrl) {
        if (newWindow && !newWindow.closed) {
          try {
            newWindow.location.href = redirectUrl;
            return { success: true, gateway: data.gateway || gateway, url: redirectUrl };
          } catch (e) {
            console.warn('Unable to navigate pre-opened window, redirecting current window', e);
          }
        }
        window.location.href = redirectUrl;
        return { success: true, gateway: data.gateway || gateway, url: redirectUrl };
      }

      throw new Error(data.error || 'Payment gateway response missing checkout parameters.');
    } catch (err) {
      // If this is an error response from the server/gateway (e.g. IP not whitelisted, validation error), re-throw immediately
      if (err.message && !err.message.includes('Failed to fetch') && !err.message.includes('NetworkError')) {
        throw err;
      }
      lastError = err;
    }
  }

  if (lastError) {
    throw lastError;
  }

  const statusInfo = lastStatus ? `(HTTP ${lastStatus}${lastStatusText ? ' ' + lastStatusText : ''})` : '';
  const detailInfo = lastSnippet ? `: ${lastSnippet}` : '. Please ensure api/checkout.php is uploaded and accessible on your server.';
  throw new Error(`Server returned non-JSON response ${statusInfo}${detailInfo}`);
}

