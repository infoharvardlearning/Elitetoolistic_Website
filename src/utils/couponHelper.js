/**
 * Official Discount Coupon Configuration & Verifier for EliteToolistic
 * Supported Active Coupons:
 * - ELITE21: ₹21,000 discount
 * - ELITEOFF: ₹9,000 discount
 * - ELITE5000: ₹5,000 discount
 * - ELITE4500: ₹4,500 discount
 * - ELITE10: 10% discount
 * - TEST987: ₹10 fixed payable test coupon
 * - ELITETEST10: ₹10 fixed payable test coupon
 * - ELITETEST100: ₹100 fixed payable test coupon (cart value becomes ₹100 only)
 * 
 * Expired Coupons:
 * - ELITE140: Expired
 * - ELITEPARTPAY: Expired
 */
export const COUPONS = {
  'ELITE21': { type: 'fixed', amount: 21000, label: '₹21,000 OFF' },
  'ELITEOFF': { type: 'fixed', amount: 9000, label: '₹9,000 OFF' },
  'ELITE5000': { type: 'fixed', amount: 5000, label: '₹5,000 OFF' },
  'ELITE4500': { type: 'fixed', amount: 4500, label: '₹4,500 OFF' },
  'ELITE10': { type: 'percentage', percent: 10, label: '10% OFF' },
  'TEST987': { type: 'test', fixedPayable: 10, label: 'Test ₹10 Payment' },
  'ELITETEST10': { type: 'test', fixedPayable: 10, label: 'Test ₹10 Payment' },
  'ELITETEST100': { type: 'test', fixedPayable: 100, label: 'Test ₹100 Payment' },
  'TEST100': { type: 'test', fixedPayable: 100, label: 'Test ₹100 Payment' }
};

export const EXPIRED_COUPONS = ['ELITE140', 'ELITEPARTPAY'];

export function calculateCouponDiscount(couponCode, subtotal = 0) {
  if (!couponCode || typeof couponCode !== 'string') {
    return { valid: false, discount: 0, code: '', error: '' };
  }

  const code = couponCode.trim().toUpperCase().replace(/\s+/g, '');

  // Expired coupons check - specifically for ELITE140 and ELITEPARTPAY
  if (EXPIRED_COUPONS.includes(code)) {
    return { valid: false, discount: 0, code, error: 'This coupon is expired' };
  }

  const rule = COUPONS[code];

  if (!rule) {
    return { valid: false, discount: 0, code: '', error: 'Invalid coupon code' };
  }

  let discount = 0;
  if (rule.type === 'fixed') {
    discount = rule.amount;
  } else if (rule.type === 'percentage') {
    discount = Math.round(subtotal * (rule.percent / 100));
  } else if (rule.type === 'test') {
    discount = Math.max(0, subtotal - rule.fixedPayable);
  }

  return {
    valid: true,
    discount,
    code,
    label: rule.label,
    error: ''
  };
}

