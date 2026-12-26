import React, { useState, useEffect } from 'react';
import { ShieldCheck, Lock, ArrowRight, X, Loader2, User, Mail, AlertCircle, Zap, CheckCircle2, QrCode, Tag, CreditCard, Copy, Check, Building2 } from 'lucide-react';
import { initiateCheckout } from '../../services/checkoutService';
import { sendPaymentInitiatedNotification, fetchClientIp } from '../../services/web3FormsService';
import { calculateCouponDiscount } from '../../utils/couponHelper';
import { getActiveQRCode, getActiveBankDetails } from '../../services/supabaseService';
import './CheckoutModal.css';

export default function CheckoutModal({
  isOpen,
  onClose,
  amount,
  originalAmount,
  discount = 0,
  couponApplied = 'None',
  itemsCount = 1,
  cartItems = [],
  onProceedSuccess
}) {
  const [selectedGateway, setSelectedGateway] = useState('payu');
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: ''
  });
  const [clientIp, setClientIp] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Local coupon state
  const [activeCoupon, setActiveCoupon] = useState(couponApplied && couponApplied !== 'None' ? couponApplied : '');
  const [activeDiscount, setActiveDiscount] = useState(discount || 0);
  const [couponInput, setCouponInput] = useState('');
  const [couponError, setCouponError] = useState('');
  const [couponSuccess, setCouponSuccess] = useState('');

  // Dynamic Supabase QR & Bank state
  const [activeQr, setActiveQr] = useState(null);
  const [activeBank, setActiveBank] = useState(null);
  const [qrPayMode, setQrPayMode] = useState('qr'); // 'qr' | 'bank'
  const [utrNumber, setUtrNumber] = useState('');
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [copiedField, setCopiedField] = useState('');

  useEffect(() => {
    let isMounted = true;
    if (isOpen) {
      const initialCoupon = couponApplied && couponApplied !== 'None' ? couponApplied : '';
      setActiveCoupon(initialCoupon);
      setActiveDiscount(discount || 0);
      setCouponInput('');
      setCouponError('');
      if (initialCoupon && (discount || 0) > 0) {
        setCouponSuccess(`${initialCoupon} applied (-₹${(discount || 0).toLocaleString('en-IN')})`);
      } else {
        setCouponSuccess('');
      }
      setErrorMsg('');
      setUtrNumber('');
      fetchClientIp().then((ip) => {
        if (isMounted && ip) {
          setClientIp(ip);
        }
      }).catch(() => {});

      getActiveQRCode().then((qr) => {
        if (isMounted && qr) setActiveQr(qr);
      }).catch(() => {});

      getActiveBankDetails().then((bank) => {
        if (isMounted && bank) setActiveBank(bank);
      }).catch(() => {});
    }
    return () => {
      isMounted = false;
    };
  }, [isOpen, couponApplied, discount]);

  const copyUpi = (text) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopiedUpi(true);
    setTimeout(() => setCopiedUpi(false), 2000);
  };

  const copyField = (text, field) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopiedField(field);
    setTimeout(() => setCopiedField(''), 2000);
  };

  if (!isOpen) return null;

  const baseSubtotal = originalAmount || (amount + (discount || 0)) || 100;
  const currentPayable = Math.max(1, baseSubtotal - activeDiscount);

  const handleApplyCouponModal = (e) => {
    if (e) e.preventDefault();
    if (!couponInput.trim()) return;
    const res = calculateCouponDiscount(couponInput, baseSubtotal);
    if (res.valid) {
      setActiveCoupon(res.code);
      setActiveDiscount(res.discount);
      setCouponError('');
      setCouponSuccess(`${res.code} applied (-₹${res.discount.toLocaleString('en-IN')})`);
    } else {
      setActiveCoupon('');
      setActiveDiscount(0);
      setCouponError(res.error || 'Invalid coupon code');
      setCouponSuccess('');
    }
  };

  const handleRemoveCouponModal = () => {
    setActiveCoupon('');
    setActiveDiscount(0);
    setCouponInput('');
    setCouponError('');
    setCouponSuccess('');
  };

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
    setErrorMsg('');
  };

  const gatewayDisplayName = selectedGateway === 'payu'
    ? 'PayU'
    : selectedGateway === 'zaakpay'
      ? 'Zaakpay'
      : selectedGateway === 'payalma'
        ? 'PayAlma'
        : selectedGateway === 'shaymavenue'
          ? 'Shaymavenue'
          : selectedGateway === 'upi_qr'
            ? 'UPI QR / Bank Transfer'
            : 'PayG';

  const handleProceed = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');

    const trimmedFirst = formData.firstName.trim();
    const trimmedLast = formData.lastName.trim();
    const fullName = [trimmedFirst, trimmedLast].filter(Boolean).join(' ') || 'Customer';
    const trimmedEmail = formData.email.trim();
    const validMobile = '9876543210';

    // Direct UPI QR & Bank Transfer Flow (Supabase)
    if (selectedGateway === 'upi_qr') {
      const orderId = 'UPI' + Date.now().toString().slice(-8) + Math.floor(Math.random() * 900 + 100);
      const utr = utrNumber.trim();

      // Trigger Web3Forms lead notification
      const web3Promise = sendPaymentInitiatedNotification({
        firstName: trimmedFirst,
        lastName: trimmedLast,
        email: trimmedEmail,
        cartItems: cartItems,
        originalAmount: baseSubtotal,
        couponApplied: activeCoupon || 'None',
        discountAmount: activeDiscount,
        amountToPay: currentPayable,
        ipAddress: clientIp,
        notes: `Payment via Direct UPI QR / Bank Transfer. Reference UTR: ${utr || 'Pending verification'}`
      });

      // Save local transaction record
      try {
        const localTxn = {
          orderId,
          gateway: 'upi_qr',
          amount: currentPayable,
          customer_name: fullName,
          customer_email: trimmedEmail,
          utr_number: utr,
          status: 'SUCCESS',
          created_at: new Date().toISOString()
        };
        const existing = JSON.parse(localStorage.getItem('elitetoolistic_recent_txns') || '[]');
        existing.unshift(localTxn);
        localStorage.setItem('elitetoolistic_recent_txns', JSON.stringify(existing));
      } catch (err) {}

      await web3Promise.catch(() => {});
      setLoading(false);
      onClose();
      window.location.href = `/success?gateway=upi_qr&txnid=${encodeURIComponent(orderId)}&order_id=${encodeURIComponent(orderId)}&amount=${encodeURIComponent(currentPayable)}${utr ? `&utr=${encodeURIComponent(utr)}` : ''}`;
      return;
    }

    // Pre-open new tab for PayU and Zaakpay to bypass browser popup blockers
    let newTab = null;
    if (selectedGateway === 'payu' || selectedGateway === 'zaakpay') {
      try {
        const title = selectedGateway === 'zaakpay' ? 'Connecting to Zaakpay...' : 'Connecting to PayU...';
        const heading = selectedGateway === 'zaakpay' ? 'Connecting to Zaakpay Secure Gateway...' : 'Connecting to PayU Secure Gateway...';
        newTab = window.open('about:blank', '_blank');
        if (newTab) {
          newTab.document.write(`<!DOCTYPE html><html><head><title>${title}</title><style>body{font-family:system-ui,-apple-system,sans-serif;display:flex;align-items:center;justify-content:center;height:100vh;margin:0;background:#f8fafc;color:#1e293b;}h2{margin-bottom:8px;}p{color:#64748b;font-size:0.95rem;}</style></head><body><div style="text-align:center;"><h2>${heading}</h2><p>Please wait while we transfer you to the secure checkout portal.</p></div></body></html>`);
        }
      } catch (err) {
        console.warn('Popup blocked or failed, fallback to form target', err);
      }
    }

    // Trigger Web3Forms lead notification
    const web3Promise = sendPaymentInitiatedNotification({
      firstName: trimmedFirst,
      lastName: trimmedLast,
      email: trimmedEmail,
      cartItems: cartItems,
      originalAmount: baseSubtotal,
      couponApplied: activeCoupon || 'None',
      discountAmount: activeDiscount,
      amountToPay: currentPayable,
      ipAddress: clientIp
    });

    try {
      await initiateCheckout({
        cartItems: cartItems,
        totalAmount: currentPayable,
        originalAmount: baseSubtotal,
        discountAmount: activeDiscount,
        gateway: selectedGateway,
        newWindow: newTab,
        coupon: activeCoupon,
        clientDetails: {
          name: fullName,
          email: trimmedEmail,
          mobile: validMobile
        }
      });

      await web3Promise;

      setLoading(false);
      if (onProceedSuccess) {
        onProceedSuccess();
      }
    } catch (err) {
      if (newTab && !newTab.closed) {
        newTab.close();
      }
      await web3Promise.catch(() => {});
      console.error('Checkout error:', err);
      setErrorMsg(err.message || 'Unable to connect to payment gateway. Please try again or select another gateway.');
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="custom-modal-card wide-checkout-card" onClick={(e) => e.stopPropagation()}>
        <button className="modal-close-btn" onClick={onClose} disabled={loading} aria-label="Close modal">
          <X size={18} />
        </button>

        {/* Modal Header */}
        <div className="checkout-header-area">
          <div className="checkout-top-badge">
            <ShieldCheck size={14} className="badge-shield-icon" />
            <span>256-Bit SSL Encrypted Checkout</span>
          </div>
          <h2 className="checkout-main-title">Secure Course Enrollment</h2>
          <p className="checkout-subtitle">
            Instant LMS workspace credentials dispatched automatically upon payment completion.
          </p>
        </div>

        {/* Main Two-Column Body */}
        <div className="checkout-body-grid">
          {/* LEFT COLUMN: Summary & Guarantees */}
          <div className="checkout-summary-col">
            <div className="summary-card-inner">
              <div className="summary-card-header">
                <span className="summary-title-tag">Order Overview</span>
                <span className="summary-item-badge">
                  {itemsCount} {itemsCount === 1 ? 'Course' : 'Courses'}
                </span>
              </div>

              {/* Items List */}
              <div className="summary-courses-list">
                {cartItems && cartItems.length > 0 ? (
                  cartItems.map((item, idx) => {
                    const itemPrice = typeof item.price === 'number'
                      ? item.price
                      : parseInt(String(item.price).replace(/\D/g, '') || '0', 10);
                    return (
                      <div key={item.id || idx} className="summary-course-item">
                        <div className="summary-course-meta">
                          <p className="summary-course-title">{item.title || item.name}</p>
                          <span className="summary-course-badge">Qty: {item.quantity || 1} • Lifetime Access</span>
                        </div>
                        <span className="summary-course-price">₹{itemPrice.toLocaleString('en-IN')}/-</span>
                      </div>
                    );
                  })
                ) : (
                  <div className="summary-course-item">
                    <div className="summary-course-meta">
                      <p className="summary-course-title">Selected Course Certification</p>
                      <span className="summary-course-badge">Qty: 1 • Lifetime Access</span>
                    </div>
                    <span className="summary-course-price">₹{baseSubtotal.toLocaleString('en-IN')}/-</span>
                  </div>
                )}
              </div>

              {/* Fee Breakdown */}
              <div className="summary-fee-breakdown">
                <div className="fee-line">
                  <span>Standard Tuition Fee</span>
                  <span>₹{baseSubtotal.toLocaleString('en-IN')}/-</span>
                </div>
                {activeDiscount > 0 && (
                  <div className="fee-line discount-line">
                    <span className="discount-label">
                      <Tag size={13} />
                      Coupon {activeCoupon}
                    </span>
                    <span className="discount-val">-₹{activeDiscount.toLocaleString('en-IN')}/-</span>
                  </div>
                )}
              </div>

              {/* Total Payable Box */}
              <div className="payable-highlight-box">
                <div className="payable-text-meta">
                  <span className="payable-label">Total Payable Amount</span>
                  <span className="payable-amount-val">
                    ₹{currentPayable ? currentPayable.toLocaleString('en-IN') : 0}/-
                  </span>
                </div>
                <span className="activation-pill">Instant LMS Activation</span>
              </div>
            </div>

            {/* Coupon Code Input */}
            <div className="checkout-coupon-box">
              <div className="coupon-box-header">
                <Tag size={14} className="coupon-tag-icon" />
                <span>Apply Promo / Discount Coupon</span>
              </div>
              <div className="modal-coupon-row">
                <input
                  type="text"
                  placeholder="Discount Coupon"
                  value={couponInput}
                  onChange={(e) => {
                    setCouponInput(e.target.value);
                    setCouponError('');
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleApplyCouponModal(e);
                    }
                  }}
                  className="modal-coupon-input"
                />
                <button
                  type="button"
                  onClick={handleApplyCouponModal}
                  className="modal-coupon-btn"
                >
                  Apply
                </button>
              </div>
              {couponError && <p className="modal-coupon-msg error">{couponError}</p>}
              {couponSuccess && (
                <div className="modal-coupon-success-row">
                  <p className="modal-coupon-msg success">{couponSuccess}</p>
                  <button
                    type="button"
                    onClick={handleRemoveCouponModal}
                    className="modal-coupon-remove-btn"
                  >
                    Remove
                  </button>
                </div>
              )}
            </div>

            {/* Trust Badges */}
            <div className="checkout-trust-box">
              <div className="trust-badge-row">
                <CheckCircle2 size={15} className="trust-check-icon" />
                <span>Govt Recognized &amp; MSME Registered</span>
              </div>
              <div className="trust-badge-row">
                <CheckCircle2 size={15} className="trust-check-icon" />
                <span>ISO 9001:2015 Quality Verified Certification</span>
              </div>
              <div className="trust-badge-row">
                <CheckCircle2 size={15} className="trust-check-icon" />
                <span>Instant Exam Portal Access &amp; Invoice Dispatched</span>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: Gateway Selection & Learner Form */}
          <div className="checkout-form-col">
            <form onSubmit={handleProceed} className="checkout-action-form">
              {/* STEP 1: PAYMENT GATEWAYS */}
              <div className="checkout-step-group">
                <div className="step-label-row">
                  <span className="step-circle">1</span>
                  <span className="step-title">Select Payment Method</span>
                </div>

                <div className="gateway-cards-grid">
                  {/* PayU */}
                  <div
                    className={`gateway-option-card ${selectedGateway === 'payu' ? 'active' : ''}`}
                    onClick={() => setSelectedGateway('payu')}
                    role="button"
                    tabIndex={0}
                  >
                    <div className="gateway-option-header">
                      <div className="gateway-name-row">
                        <span className="gateway-radio">
                          {selectedGateway === 'payu' && <span className="radio-dot" />}
                        </span>
                        <span className="gateway-title">PayU</span>
                      </div>
                      <span className="gateway-tag recommended">
                        <Zap size={11} /> RECOMMENDED
                      </span>
                    </div>
                    <p className="gateway-features">
                      Instant UPI (GPay, PhonePe, Paytm), All Cards &amp; NetBanking
                    </p>
                  </div>

                  {/* Zaakpay */}
                  <div
                    className={`gateway-option-card ${selectedGateway === 'zaakpay' ? 'active' : ''}`}
                    onClick={() => setSelectedGateway('zaakpay')}
                    role="button"
                    tabIndex={0}
                  >
                    <div className="gateway-option-header">
                      <div className="gateway-name-row">
                        <span className="gateway-radio">
                          {selectedGateway === 'zaakpay' && <span className="radio-dot" />}
                        </span>
                        <span className="gateway-title">Zaakpay</span>
                      </div>
                      <span className="gateway-tag zaakpay">
                        <CreditCard size={11} /> EXPRESS CHECKOUT
                      </span>
                    </div>
                    <p className="gateway-features">
                      All Cards (Credit/Debit), UPI, MobiKwik &amp; NetBanking
                    </p>
                  </div>

                  {/* PayAlma */}
                  <div
                    className={`gateway-option-card ${selectedGateway === 'payalma' ? 'active' : ''}`}
                    onClick={() => setSelectedGateway('payalma')}
                    role="button"
                    tabIndex={0}
                  >
                    <div className="gateway-option-header">
                      <div className="gateway-name-row">
                        <span className="gateway-radio">
                          {selectedGateway === 'payalma' && <span className="radio-dot" />}
                        </span>
                        <span className="gateway-title">PayAlma</span>
                      </div>
                      <span className="gateway-tag live">
                        <ShieldCheck size={11} /> CARDS &amp; INTL
                      </span>
                    </div>
                    <p className="gateway-features">
                      Credit/Debit Cards, NetBanking, International &amp; UPI
                    </p>
                  </div>

                  {/* Shaymavenue */}
                  <div
                    className={`gateway-option-card ${selectedGateway === 'shaymavenue' ? 'active' : ''}`}
                    onClick={() => setSelectedGateway('shaymavenue')}
                    role="button"
                    tabIndex={0}
                  >
                    <div className="gateway-option-header">
                      <div className="gateway-name-row">
                        <span className="gateway-radio">
                          {selectedGateway === 'shaymavenue' && <span className="radio-dot" />}
                        </span>
                        <span className="gateway-title">Shaymavenue</span>
                      </div>
                      <span className="gateway-tag upi-qr">
                        <QrCode size={11} /> INSTANT UPI &amp; QR
                      </span>
                    </div>
                    <p className="gateway-features">
                      Dynamic Scan QR &amp; Direct UPI (PhonePe, GPay, Paytm)
                    </p>
                  </div>

                  {/* PayG */}
                  <div
                    className={`gateway-option-card ${selectedGateway === 'payg' ? 'active' : ''}`}
                    onClick={() => setSelectedGateway('payg')}
                    role="button"
                    tabIndex={0}
                  >
                    <div className="gateway-option-header">
                      <div className="gateway-name-row">
                        <span className="gateway-radio">
                          {selectedGateway === 'payg' && <span className="radio-dot" />}
                        </span>
                        <span className="gateway-title">PayG</span>
                      </div>
                      <span className="gateway-tag alternative">ALTERNATIVE</span>
                    </div>
                    <p className="gateway-features">
                      Corporate NetBanking, Cards &amp; Direct UPI Transfer
                    </p>
                  </div>

                  {/* UPI QR Code & Direct Bank Transfer (Directly beside PayG, filling the empty grid space) */}
                  <div
                    className={`gateway-option-card ${selectedGateway === 'upi_qr' ? 'active' : ''}`}
                    onClick={() => setSelectedGateway('upi_qr')}
                    role="button"
                    tabIndex={0}
                  >
                    <div className="gateway-option-header">
                      <div className="gateway-name-row">
                        <span className="gateway-radio">
                          {selectedGateway === 'upi_qr' && <span className="radio-dot" />}
                        </span>
                        <span className="gateway-title">UPI QR / Bank</span>
                      </div>
                      <span className="gateway-tag upi-qr">
                        <QrCode size={11} /> SCAN &amp; PAY
                      </span>
                    </div>
                    <p className="gateway-features">
                      Instant Scan QR (PhonePe, GPay, Paytm) &amp; IMPS/NEFT Transfer
                    </p>
                  </div>
                </div>

                {/* DYNAMIC QR CODE & BANK TRANSFER DISPLAY (FROM SUPABASE) */}
                {selectedGateway === 'upi_qr' && (
                  <div className="dynamic-qr-bank-box">
                    <div className="qr-tabs-header">
                      <button
                        type="button"
                        className={`qr-tab-toggle ${qrPayMode === 'qr' ? 'active' : ''}`}
                        onClick={() => setQrPayMode('qr')}
                      >
                        <QrCode size={14} /> Scan UPI QR Code
                      </button>
                      <button
                        type="button"
                        className={`qr-tab-toggle ${qrPayMode === 'bank' ? 'active' : ''}`}
                        onClick={() => setQrPayMode('bank')}
                      >
                        <Building2 size={14} /> Direct Bank Transfer
                      </button>
                    </div>

                    {qrPayMode === 'qr' ? (
                      <div className="qr-display-content">
                        <div className="qr-image-wrapper">
                          <img
                            src={
                              activeQr?.image_url ||
                              'https://api.qrserver.com/v1/create-qr-code/?size=320x320&data=upi://pay?pa=paytm-83967761@ptybl%26pn=ELITE%20TOOLISTIC%26mc=7372%26cu=INR'
                            }
                            alt="Scan UPI QR Code"
                            className="dynamic-checkout-qr"
                          />
                          <span className="scan-instruction-pill">
                            Scan with PhonePe, Google Pay, Paytm, BHIM or Cred
                          </span>
                        </div>

                        <div className="qr-meta-details">
                          <div className="qr-amount-callout">
                            <span className="amt-label">Payable Amount:</span>
                            <span className="amt-value">₹{currentPayable.toLocaleString('en-IN')}/-</span>
                          </div>

                          {activeQr?.upi_id && (
                            <div className="qr-upi-copy-row">
                              <span className="upi-label">UPI ID:</span>
                              <span className="upi-val">{activeQr.upi_id}</span>
                              <button
                                type="button"
                                className="btn-upi-copy"
                                onClick={() => copyUpi(activeQr.upi_id)}
                                title="Copy UPI ID"
                              >
                                {copiedUpi ? <Check size={13} /> : <Copy size={13} />}
                                <span>{copiedUpi ? 'Copied' : 'Copy'}</span>
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    ) : (
                      <div className="bank-display-content">
                        {activeBank && (activeBank.account_number || activeBank.ifsc_code) ? (
                          <div className="bank-info-grid">
                            <div className="bank-row">
                              <span className="b-label">Bank Name:</span>
                              <span className="b-val">{activeBank.bank_name || 'Bank Transfer'}</span>
                            </div>
                            <div className="bank-row">
                              <span className="b-label">Account Holder:</span>
                              <span className="b-val">{activeBank.account_holder || 'ELITE TOOLISTIC'}</span>
                            </div>
                            {activeBank.account_number && (
                              <div className="bank-row highlight">
                                <span className="b-label">Account Number:</span>
                                <span className="b-val">
                                  {activeBank.account_number}
                                  <button
                                    type="button"
                                    className="btn-copy-mini"
                                    onClick={() => copyField(activeBank.account_number, 'acc')}
                                    title="Copy Account Number"
                                  >
                                    {copiedField === 'acc' ? <Check size={12} /> : <Copy size={12} />}
                                  </button>
                                </span>
                              </div>
                            )}
                            {activeBank.ifsc_code && (
                              <div className="bank-row highlight">
                                <span className="b-label">IFSC Code:</span>
                                <span className="b-val">
                                  {activeBank.ifsc_code}
                                  <button
                                    type="button"
                                    className="btn-copy-mini"
                                    onClick={() => copyField(activeBank.ifsc_code, 'ifsc')}
                                    title="Copy IFSC Code"
                                  >
                                    {copiedField === 'ifsc' ? <Check size={12} /> : <Copy size={12} />}
                                  </button>
                                </span>
                              </div>
                            )}
                            {activeBank.account_type && (
                              <div className="bank-row">
                                <span className="b-label">Account Type:</span>
                                <span className="b-val">{activeBank.account_type}</span>
                              </div>
                            )}
                            {activeBank.branch && (
                              <div className="bank-row">
                                <span className="b-label">Branch:</span>
                                <span className="b-val">{activeBank.branch}</span>
                              </div>
                            )}
                          </div>
                        ) : (
                          <div className="bank-empty-notice">
                            <Building2 size={28} className="bank-empty-icon" />
                            <h4>No Bank Account Configured</h4>
                            <p>No active bank transfer details have been configured in the database yet.</p>
                            <small>Please use the <strong>Scan UPI QR Code</strong> option above or contact support.</small>
                          </div>
                        )}
                      </div>
                    )}

                    {/* UTR Reference Input */}
                    <div className="utr-input-group">
                      <label>Payment UTR / Transaction Reference (Optional / Recommended)</label>
                      <input
                        type="text"
                        value={utrNumber}
                        onChange={(e) => setUtrNumber(e.target.value)}
                        placeholder="e.g. 431289012345 or UPI Transaction Ref"
                      />
                      <small>Enter your 12-digit UPI UTR or bank reference ID after making payment</small>
                    </div>
                  </div>
                )}
              </div>

              {/* STEP 2: LEARNER INFORMATION */}
              <div className="checkout-step-group">
                <div className="step-label-row">
                  <span className="step-circle">2</span>
                  <span className="step-title">Learner Billing Details</span>
                </div>

                <div className="form-fields-container">
                  <div className="form-row-2col">
                    <div className="form-group-modal">
                      <label className="modal-field-label">First Name *</label>
                      <div className="input-icon-wrapper">
                        <User size={16} className="input-icon" />
                        <input
                          type="text"
                          name="firstName"
                          placeholder="e.g. Suvrata"
                          value={formData.firstName}
                          onChange={handleChange}
                          className="modal-input"
                          required
                        />
                      </div>
                    </div>

                    <div className="form-group-modal">
                      <label className="modal-field-label">Last Name *</label>
                      <div className="input-icon-wrapper">
                        <User size={16} className="input-icon" />
                        <input
                          type="text"
                          name="lastName"
                          placeholder="e.g. Chauhan"
                          value={formData.lastName}
                          onChange={handleChange}
                          className="modal-input"
                          required
                        />
                      </div>
                    </div>
                  </div>

                  <div className="form-group-modal">
                    <label className="modal-field-label">Email Address *</label>
                    <div className="input-icon-wrapper">
                      <Mail size={16} className="input-icon" />
                      <input
                        type="email"
                        name="email"
                        placeholder="e.g. chauhan@gmail.com"
                        value={formData.email}
                        onChange={handleChange}
                        className="modal-input"
                        required
                      />
                    </div>
                  </div>
                </div>
              </div>

              {errorMsg && (
                <div className="checkout-error-box">
                  <AlertCircle size={16} />
                  <span>{errorMsg}</span>
                </div>
              )}

              {/* ACTION BUTTONS */}
              <div className="modal-actions-row">
                <button
                  type="submit"
                  className="modal-proceed-btn"
                  disabled={loading}
                >
                  {loading ? (
                    <>
                      <Loader2 size={18} className="spinner-icon" />
                      <span>{selectedGateway === 'upi_qr' ? 'Confirming Enrollment...' : `Connecting to ${gatewayDisplayName}...`}</span>
                    </>
                  ) : selectedGateway === 'upi_qr' ? (
                    <>
                      <Lock size={16} />
                      <span>Confirm &amp; Complete Enrollment (₹{currentPayable ? currentPayable.toLocaleString('en-IN') : 0})</span>
                      <ArrowRight size={16} />
                    </>
                  ) : (
                    <>
                      <Lock size={16} />
                      <span>Pay ₹{currentPayable ? currentPayable.toLocaleString('en-IN') : 0} via {gatewayDisplayName}</span>
                      <ArrowRight size={16} />
                    </>
                  )}
                </button>

                <button
                  type="button"
                  className="btn-secondary modal-cancel-btn"
                  onClick={onClose}
                  disabled={loading}
                >
                  Cancel
                </button>
              </div>

              <div className="modal-security-note">
                <Lock size={13} />
                <span>Protected by 256-Bit Bank-Grade SSL &amp; PCI-DSS Compliance</span>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
