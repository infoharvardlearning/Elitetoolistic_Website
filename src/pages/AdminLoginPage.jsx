import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Lock,
  Mail,
  Eye,
  EyeOff,
  ShieldCheck,
  ArrowLeft,
  KeyRound,
  AlertCircle,
  CheckCircle2,
  X,
  HelpCircle
} from 'lucide-react';
import {
  authenticateAdminUser,
  resetPasswordWithRecoveryKey,
  MASTER_RECOVERY_KEY
} from '../services/supabaseService';
import './AdminLoginPage.css';

export default function AdminLoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Password Reset Modal State
  const [showResetModal, setShowResetModal] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [recoveryKey, setRecoveryKey] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [resetError, setResetError] = useState('');
  const [resetLoading, setResetLoading] = useState(false);

  useEffect(() => {
    // If already authenticated, redirect straight to /admin
    if (localStorage.getItem('elitetoolistic_admin_auth') === 'true') {
      navigate('/admin');
    }
  }, [navigate]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    setLoading(true);

    const inputEmail = email.trim();
    const inputPassword = password.trim();

    if (!inputPassword) {
      setError('Please enter your password or security key.');
      setLoading(false);
      return;
    }

    try {
      const authResult = await authenticateAdminUser(inputEmail, inputPassword);

      if (authResult.authenticated && authResult.user) {
        localStorage.setItem('elitetoolistic_admin_auth', 'true');
        localStorage.setItem('elitetoolistic_admin_user', JSON.stringify(authResult.user));
        localStorage.setItem('elitetoolistic_admin_email', authResult.user.email);
        localStorage.setItem('elitetoolistic_admin_role', authResult.user.role || 'staff');
        localStorage.setItem('elitetoolistic_admin_name', authResult.user.name || 'User');
        localStorage.setItem('elitetoolistic_admin_auth_time', new Date().toISOString());
        navigate('/admin');
        return;
      }

      setError(authResult.message || 'Invalid email or password. Please verify your credentials.');
    } catch (err) {
      setError('Authentication failed. Check your network or credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setResetError('');

    if (newPassword !== confirmPassword) {
      setResetError('New password and confirmation do not match.');
      return;
    }

    if (newPassword.length < 6) {
      setResetError('New password must be at least 6 characters.');
      return;
    }

    setResetLoading(true);
    try {
      const res = await resetPasswordWithRecoveryKey(resetEmail, recoveryKey, newPassword);
      if (res.success) {
        setShowResetModal(false);
        setSuccessMsg(res.message);
        setPassword('');
        setRecoveryKey('');
        setNewPassword('');
        setConfirmPassword('');
      } else {
        setResetError(res.message || 'Password reset failed. Invalid recovery key.');
      }
    } catch (err) {
      setResetError('Failed to reset password. Please try again.');
    } finally {
      setResetLoading(false);
    }
  };

  return (
    <div className="admin-login-wrapper">
      <div className="admin-login-card">
        <div className="admin-login-header">
          <div className="admin-badge">
            <ShieldCheck size={14} />
            <span>Restricted Access Portal</span>
          </div>
          <h1>Admin &amp; Staff Console</h1>
          <p>EliteToolistic Payment Gateway &amp; QR Control</p>
        </div>

        {error && (
          <div className="admin-login-alert error">
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}

        {successMsg && (
          <div className="admin-login-alert success">
            <CheckCircle2 size={16} />
            <span>{successMsg}</span>
          </div>
        )}

        <form onSubmit={handleLogin} className="admin-login-form">
          <div className="admin-input-group">
            <label htmlFor="adminEmail">Email / Username</label>
            <div className="admin-input-wrapper">
              <Mail size={16} className="admin-input-icon" />
              <input
                id="adminEmail"
                type="text"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email or username"
                required
                autoFocus
              />
            </div>
          </div>

          <div className="admin-input-group">
            <label htmlFor="adminPassword">Password / Security Key</label>
            <div className="admin-input-wrapper">
              <KeyRound size={16} className="admin-input-icon" />
              <input
                id="adminPassword"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                required
              />
              <button
                type="button"
                className="admin-pw-toggle"
                onClick={() => setShowPassword(!showPassword)}
                aria-label="Toggle password visibility"
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <div className="admin-extra-links">
            <button
              type="button"
              className="btn-forgot-pw"
              onClick={() => {
                setResetEmail(email || 'kabirhaldar4444@gmail.com');
                setResetError('');
                setShowResetModal(true);
              }}
            >
              Forgot Password / Reset?
            </button>
          </div>

          <button type="submit" className="admin-login-btn" disabled={loading}>
            <Lock size={16} />
            <span>{loading ? 'Authenticating...' : 'Secure Login'}</span>
          </button>
        </form>

        <div className="admin-login-footer">
          <Link to="/">
            <ArrowLeft size={14} /> Back to Website
          </Link>
          <div className="admin-hint-pill">
            <span>Shortcut:</span> <kbd>Ctrl</kbd> + <kbd>K</kbd> + <kbd>B</kbd>
          </div>
        </div>
      </div>

      {/* PASSWORD RESET MODAL */}
      {showResetModal && (
        <div className="admin-reset-modal-overlay">
          <div className="admin-reset-modal-card">
            <div className="admin-reset-header">
              <h3>
                <KeyRound size={18} />
                <span>Reset Admin Password</span>
              </h3>
              <button
                className="admin-reset-close"
                onClick={() => setShowResetModal(false)}
              >
                <X size={18} />
              </button>
            </div>

            {resetError && (
              <div className="admin-login-alert error" style={{ marginBottom: 14 }}>
                <AlertCircle size={15} />
                <span>{resetError}</span>
              </div>
            )}

            <form onSubmit={handleResetPassword} className="admin-login-form">
              <div className="admin-input-group">
                <label>Account Email</label>
                <div className="admin-input-wrapper">
                  <Mail size={16} className="admin-input-icon" />
                  <input
                    type="email"
                    value={resetEmail}
                    onChange={(e) => setResetEmail(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="admin-input-group">
                <label>
                  Master Recovery Key
                  <span style={{ color: '#818cf8', fontSize: '0.74rem', marginLeft: 6 }}>
                    (Default: <code>ELITE-RECOVER-2026</code>)
                  </span>
                </label>
                <div className="admin-input-wrapper">
                  <ShieldCheck size={16} className="admin-input-icon" />
                  <input
                    type="password"
                    value={recoveryKey}
                    onChange={(e) => setRecoveryKey(e.target.value)}
                    placeholder="Enter Master Recovery Key"
                    required
                  />
                </div>
              </div>

              <div className="admin-input-group">
                <label>New Password (min 6 chars)</label>
                <div className="admin-input-wrapper">
                  <Lock size={16} className="admin-input-icon" />
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Enter new password"
                    required
                  />
                </div>
              </div>

              <div className="admin-input-group">
                <label>Confirm New Password</label>
                <div className="admin-input-wrapper">
                  <Lock size={16} className="admin-input-icon" />
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter new password"
                    required
                  />
                </div>
              </div>

              <div style={{ display: 'flex', gap: 10, marginTop: 8 }}>
                <button
                  type="button"
                  className="btn-admin-subtle"
                  style={{ flex: 1, justifyContent: 'center' }}
                  onClick={() => setShowResetModal(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="admin-login-btn"
                  style={{ flex: 2, marginTop: 0 }}
                  disabled={resetLoading}
                >
                  {resetLoading ? 'Resetting...' : 'Save New Password'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
