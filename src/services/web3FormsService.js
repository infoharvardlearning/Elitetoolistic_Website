/**
 * Web3Forms Service for Payment Initiation Notifications
 * Sends immediate lead alerts when a user attempts payment checkout.
 */

const WEB3FORMS_ACCESS_KEY = '71d5ef87-88ee-4b57-9315-1340e1a9350e';
let cachedClientIp = null;

/**
 * Resolves the client's public IP address with multiple fast fallbacks
 * @returns {Promise<string>}
 */
export async function fetchClientIp() {
  if (cachedClientIp) {
    return cachedClientIp;
  }

  // 1. Try ipify API
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 2500);
    const res = await fetch('https://api.ipify.org?format=json', { signal: controller.signal });
    clearTimeout(timeoutId);
    if (res.ok) {
      const data = await res.json();
      if (data && data.ip) {
        cachedClientIp = String(data.ip).trim();
        return cachedClientIp;
      }
    }
  } catch (e) {
    // Continue to next fallback
  }

  // 2. Try api64.ipify.org
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 2500);
    const res = await fetch('https://api64.ipify.org?format=json', { signal: controller.signal });
    clearTimeout(timeoutId);
    if (res.ok) {
      const data = await res.json();
      if (data && data.ip) {
        cachedClientIp = String(data.ip).trim();
        return cachedClientIp;
      }
    }
  } catch (e) {
    // Continue to next fallback
  }

  // 3. Try db-ip free API
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 2500);
    const res = await fetch('https://api.db-ip.com/v2/free/myip', { signal: controller.signal });
    clearTimeout(timeoutId);
    if (res.ok) {
      const data = await res.json();
      if (data && data.ipAddress) {
        cachedClientIp = String(data.ipAddress).trim();
        return cachedClientIp;
      }
    }
  } catch (e) {
    // Ignore error
  }

  return cachedClientIp || 'Unknown';
}

/**
 * Dispatches Web3Forms email notification when a payment is initiated
 * @param {Object} params
 * @param {string} params.firstName
 * @param {string} params.lastName
 * @param {string} params.email
 * @param {Array} params.cartItems
 * @param {number|string} params.originalAmount
 * @param {string} params.couponApplied
 * @param {number|string} params.discountAmount
 * @param {number|string} params.amountToPay
 * @param {string} [params.ipAddress]
 * @returns {Promise<Object>}
 */
export async function sendPaymentInitiatedNotification({
  firstName = '',
  lastName = '',
  email = '',
  cartItems = [],
  originalAmount = 0,
  couponApplied = 'None',
  discountAmount = '',
  amountToPay = 0,
  ipAddress = ''
}) {
  const fName = String(firstName || '').trim();
  const lName = String(lastName || '').trim();
  const fullName = [fName, lName].filter(Boolean).join(' ') || 'Customer';

  // Format course name from cart items or fallback
  const courseName = (cartItems && cartItems.length > 0)
    ? cartItems.map(item => item.title || item.name).filter(Boolean).join(', ')
    : 'Certificate in Project Coordination';

  const origAmount = String(originalAmount || amountToPay || 0).replace(/[^0-9]/g, '');
  const payableAmount = String(amountToPay || 0).replace(/[^0-9]/g, '');
  const coupon = (couponApplied && couponApplied !== 'None') ? String(couponApplied).trim() : 'None';
  
  let discountStr = '';
  if (discountAmount !== undefined && discountAmount !== null && discountAmount !== '' && discountAmount !== 0 && discountAmount !== '0') {
    discountStr = String(discountAmount).replace(/[^0-9]/g, '');
  }

  // Ensure IP is resolved
  let finalIp = ipAddress;
  if (!finalIp || finalIp === 'Unknown') {
    try {
      finalIp = await fetchClientIp();
    } catch (e) {
      finalIp = 'Unknown';
    }
  }

  // Subject as requested: "Payment Initiated: Name  for course name"
  const subject = `Payment Initiated: ${fullName} for ${courseName}`;

  // Payload with exact keys matching user specifications
  const payload = {
    access_key: WEB3FORMS_ACCESS_KEY,
    subject: subject,
    from_name: 'Elite Toolistic',
    'First name': fName,
    'Last name': lName,
    'Email': String(email || '').trim(),
    'Course name': courseName,
    'Original amount': origAmount || '0',
    'Coupon applied': coupon,
    'Discount amount': discountStr,
    'Amount to pay': payableAmount || '0',
    'Ip address': finalIp || 'Unknown'
  };

  try {
    const response = await fetch('https://api.web3forms.com/submit', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify(payload)
    });

    const data = await response.json().catch(() => ({}));
    return {
      success: response.ok,
      data: data
    };
  } catch (error) {
    console.warn('Web3Forms lead notification delivery error:', error);
    return {
      success: false,
      error: error
    };
  }
}
