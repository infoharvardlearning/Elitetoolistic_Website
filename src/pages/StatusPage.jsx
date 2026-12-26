import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { CheckCircle2, XCircle, ArrowRight } from 'lucide-react';
import './StatusPage.css';

export default function StatusPage() {
  const location = useLocation();
  const searchParams = new URLSearchParams(location.search);
  const isSuccess = location.pathname.includes('success') || searchParams.get('status') === 'success' || searchParams.get('payment') === 'success';
  const txnid = searchParams.get('txnid') || searchParams.get('order_id') || searchParams.get('orderId') || searchParams.get('payid') || searchParams.get('pgTransId');
  const amount = searchParams.get('amount');

  return (
    <div className="status-page">
      <div className="container">
        <div className="status-card glass-card">
          {isSuccess ? (
            <>
              <CheckCircle2 size={64} className="status-icon icon-success" />
              <h1 className="section-title">Payment Successful!</h1>
              <p className="section-subtitle">
                Thank you for enrolling with ELITETOOLISTIC. Your workspace credentials and official invoice have been dispatched to your registered email address.
              </p>
              {txnid && (
                <div className="status-reference-box">
                  <div className="ref-item">
                    <span className="ref-lbl">Transaction Reference:</span>
                    <span className="ref-val">{txnid}</span>
                  </div>
                  {amount && (
                    <div className="ref-item">
                      <span className="ref-lbl">Paid Amount:</span>
                      <span className="ref-val">₹{amount}/-</span>
                    </div>
                  )}
                </div>
              )}
              <div className="status-actions">
                <a href="https://www.elitetoolistic.in/login" target="_blank" rel="noopener noreferrer" className="btn-primary">
                  <span>Go to Exam &amp; Course Portal</span>
                  <ArrowRight size={18} />
                </a>
              </div>
            </>
          ) : (
            <>
              <XCircle size={64} className="status-icon icon-failure" />
              <h1 className="section-title">Payment Unsuccessful</h1>
              <p className="section-subtitle">
                We could not complete your transaction. No charges were made to your account. Your gateway session may have expired or was cancelled. Please try again or choose another payment method (such as PayU or Shaymavenue for instant UPI).
              </p>
              <div className="status-actions">
                <Link to="/courses" className="btn-primary">
                  <span>Return to Catalog &amp; Retry</span>
                  <ArrowRight size={18} />
                </Link>
                <Link to="/contact" className="btn-secondary" style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '14px 28px', borderRadius: '9999px', textDecoration: 'none', fontWeight: '700' }}>
                  <span>Contact Admissions Desk</span>
                </Link>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
