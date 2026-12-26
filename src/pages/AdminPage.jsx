import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  QrCode,
  Building2,
  Plus,
  Trash2,
  Edit,
  CheckCircle2,
  Copy,
  Check,
  Upload,
  LogOut,
  ExternalLink,
  ShieldCheck,
  AlertCircle,
  X,
  Users,
  KeyRound,
  Lock,
  UserCheck,
  RefreshCw,
  Sparkles,
  Save
} from 'lucide-react';
import {
  getQRCodes,
  saveQRCode,
  updateQRCode,
  deleteQRCode,
  getBankDetails,
  saveBankDetails,
  updateBankDetails,
  deleteBankDetails,
  getAdminUsers,
  saveAdminUser,
  updateAdminUser,
  deleteAdminUser,
  checkSupabaseConnection
} from '../services/supabaseService';
import './AdminPage.css';

export default function AdminPage() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('qr');
  const [qrcodes, setQrcodes] = useState([]);
  const [bankAccounts, setBankAccounts] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [copiedId, setCopiedId] = useState('');

  // Current session user details
  const [currentUser, setCurrentUser] = useState({
    name: 'Administrator',
    email: 'kabirhaldar4444@gmail.com',
    role: 'admin'
  });

  // Supabase Status
  const [supabaseStatus, setSupabaseStatus] = useState({
    connected: false,
    tablesReady: false,
    message: 'Checking...'
  });

  // QR Modal States
  const [showQrModal, setShowQrModal] = useState(false);
  const [editingQr, setEditingQr] = useState(null);
  const [uploadedFileName, setUploadedFileName] = useState('');
  const [qrForm, setQrForm] = useState({
    title: '',
    upi_id: '',
    image_url: '',
    notes: '',
    is_active: true
  });

  // Bank Modal States
  const [showBankModal, setShowBankModal] = useState(false);
  const [editingBank, setEditingBank] = useState(null);
  const [bankForm, setBankForm] = useState({
    account_holder: '',
    bank_name: '',
    account_number: '',
    ifsc_code: '',
    account_type: 'Current Account',
    branch: '',
    upi_id: '',
    notes: '',
    is_active: true
  });

  // User Management Modal States
  const [showUserModal, setShowUserModal] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [userForm, setUserForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'staff',
    is_active: true
  });

  // Change Password States
  const [securityForm, setSecurityForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [securityMsg, setSecurityMsg] = useState({ type: '', text: '' });
  const [securityLoading, setSecurityLoading] = useState(false);

  // Auth Guard
  useEffect(() => {
    const isAuth = localStorage.getItem('elitetoolistic_admin_auth') === 'true';
    if (!isAuth) {
      navigate('/admin/login');
      return;
    }

    try {
      const storedUser = localStorage.getItem('elitetoolistic_admin_user');
      if (storedUser) {
        const parsed = JSON.parse(storedUser);
        if (parsed.email === 'admin@elitetoolistic.com') {
          parsed.email = 'kabirhaldar4444@gmail.com';
        }
        setCurrentUser(parsed);
      } else {
        let email = localStorage.getItem('elitetoolistic_admin_email') || 'kabirhaldar4444@gmail.com';
        if (email === 'admin@elitetoolistic.com') email = 'kabirhaldar4444@gmail.com';
        const role = localStorage.getItem('elitetoolistic_admin_role') || 'admin';
        const name = localStorage.getItem('elitetoolistic_admin_name') || 'Administrator';
        setCurrentUser({ email, role, name });
      }
    } catch (e) {}

    loadData();
  }, [navigate]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [status, qrs, banks, userList] = await Promise.all([
        checkSupabaseConnection().catch(err => ({ connected: false, tablesReady: false, message: err.message })),
        getQRCodes().catch(err => { console.warn('QR load error:', err); return []; }),
        getBankDetails().catch(err => { console.warn('Bank load error:', err); return []; }),
        getAdminUsers().catch(err => { console.warn('Users load error:', err); return []; })
      ]);
      setSupabaseStatus(status || { connected: true, tablesReady: true, message: 'Connected to Supabase Live' });
      setQrcodes(Array.isArray(qrs) ? qrs : []);
      setBankAccounts(Array.isArray(banks) ? banks : []);
      setUsers(Array.isArray(userList) ? userList : []);
    } catch (e) {
      console.warn('Error loading admin data:', e);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('elitetoolistic_admin_auth');
    localStorage.removeItem('elitetoolistic_admin_user');
    localStorage.removeItem('elitetoolistic_admin_email');
    localStorage.removeItem('elitetoolistic_admin_role');
    localStorage.removeItem('elitetoolistic_admin_name');
    navigate('/admin/login');
  };

  const copyToClipboard = (text, id) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(''), 2000);
  };

  // ==========================================
  // QR Code Handlers
  // ==========================================
  const handleOpenAddQr = () => {
    setEditingQr(null);
    setUploadedFileName('');
    setQrForm({
      title: 'Elite Toolistic Official UPI QR',
      upi_id: '',
      image_url: '',
      notes: 'Scan with Google Pay, PhonePe, Paytm, BHIM, or CRED',
      is_active: true
    });
    setShowQrModal(true);
  };

  const handleOpenEditQr = (item) => {
    setEditingQr(item);
    setUploadedFileName('');
    setQrForm({
      title: item.title || '',
      upi_id: item.upi_id || '',
      image_url: item.image_url || '',
      notes: item.notes || 'Scan with Google Pay, PhonePe, Paytm, BHIM, or CRED',
      is_active: item.is_active || false
    });
    setShowQrModal(true);
  };

  // Helper to auto-generate QR from UPI ID
  const handleAutoGenerateFromUpi = () => {
    const upi = (qrForm.upi_id || '').trim();
    if (!upi) {
      alert('Please enter your Official UPI ID (e.g. yourname@okaxis or paytm-83967761@ptybl) first.');
      return;
    }
    const title = (qrForm.title || 'ELITE TOOLISTIC').trim();
    const upiUri = `upi://pay?pa=${encodeURIComponent(upi)}&pn=${encodeURIComponent(title)}&cu=INR`;
    const generatedUrl = `https://api.qrserver.com/v1/create-qr-code/?size=320x320&data=${encodeURIComponent(upiUri)}`;
    setQrForm((prev) => ({
      ...prev,
      image_url: generatedUrl
    }));
  };

  // Helper to generate QR from Payment Link / Custom URL
  const handleGenerateFromUrl = () => {
    const currentUrl = (qrForm.image_url || '').trim();
    if (!currentUrl) {
      const entered = window.prompt('Enter your Payment URL, UPI Link, or Gateway Link to generate QR:');
      if (!entered || !entered.trim()) return;
      const genUrl = `https://api.qrserver.com/v1/create-qr-code/?size=320x320&data=${encodeURIComponent(entered.trim())}`;
      setQrForm((prev) => ({ ...prev, image_url: genUrl }));
      return;
    }

    if (currentUrl.startsWith('data:image/')) {
      alert('You currently have an uploaded image file loaded. To generate from URL, paste a web/UPI link into the URL field.');
      return;
    }

    const genUrl = `https://api.qrserver.com/v1/create-qr-code/?size=320x320&data=${encodeURIComponent(currentUrl)}`;
    setQrForm((prev) => ({ ...prev, image_url: genUrl }));
  };

  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      alert('Please upload a valid image file (PNG, JPG, WebP).');
      return;
    }

    setUploadedFileName(file.name);
    const reader = new FileReader();
    reader.onload = (event) => {
      setQrForm((prev) => ({ ...prev, image_url: event.target.result }));
    };
    reader.readAsDataURL(file);
  };

  const handleSaveQr = async (e) => {
    e.preventDefault();
    if (!qrForm.image_url && !qrForm.upi_id) {
      alert('Please provide a QR Code image, upload from computer, or enter your UPI ID.');
      return;
    }

    let finalPayload = { ...qrForm };
    if (!finalPayload.image_url && finalPayload.upi_id) {
      const title = (finalPayload.title || 'ELITE TOOLISTIC').trim();
      const upiUri = `upi://pay?pa=${encodeURIComponent(finalPayload.upi_id)}&pn=${encodeURIComponent(title)}&cu=INR`;
      finalPayload.image_url = `https://api.qrserver.com/v1/create-qr-code/?size=320x320&data=${encodeURIComponent(upiUri)}`;
    }

    if (editingQr) {
      await updateQRCode(editingQr.id, finalPayload);
    } else {
      await saveQRCode(finalPayload);
    }

    setShowQrModal(false);
    await loadData();
  };

  const handleDeleteQr = async (id, title) => {
    if (window.confirm(`Are you sure you want to delete "${title}"?`)) {
      await deleteQRCode(id);
      await loadData();
    }
  };

  const handleSetActiveQr = async (id) => {
    await updateQRCode(id, { is_active: true });
    await loadData();
  };

  // ==========================================
  // Bank Details Handlers
  // ==========================================
  const handleOpenAddBank = () => {
    setEditingBank(null);
    setBankForm({
      account_holder: '',
      bank_name: '',
      account_number: '',
      ifsc_code: '',
      account_type: 'Current Account',
      branch: '',
      upi_id: '',
      notes: 'Direct IMPS / NEFT / RTGS Transfer',
      is_active: true
    });
    setShowBankModal(true);
  };

  const handleOpenEditBank = (item) => {
    setEditingBank(item);
    setBankForm({
      account_holder: item.account_holder || '',
      bank_name: item.bank_name || '',
      account_number: item.account_number || '',
      ifsc_code: item.ifsc_code || '',
      account_type: item.account_type || 'Current Account',
      branch: item.branch || '',
      upi_id: item.upi_id || '',
      notes: item.notes || '',
      is_active: item.is_active || false
    });
    setShowBankModal(true);
  };

  const handleSaveBank = async (e) => {
    e.preventDefault();
    if (!bankForm.account_number || !bankForm.ifsc_code) {
      alert('Please fill in Account Number and IFSC Code.');
      return;
    }

    if (editingBank) {
      await updateBankDetails(editingBank.id, bankForm);
    } else {
      await saveBankDetails(bankForm);
    }

    setShowBankModal(false);
    await loadData();
  };

  const handleDeleteBank = async (id, name) => {
    if (window.confirm(`Are you sure you want to delete bank details for "${name}"?`)) {
      await deleteBankDetails(id);
      await loadData();
    }
  };

  const handleSetActiveBank = async (id) => {
    await updateBankDetails(id, { is_active: true });
    await loadData();
  };

  // ==========================================
  // User & Staff Accounts Handlers
  // ==========================================
  const handleOpenAddUser = () => {
    setEditingUser(null);
    setUserForm({
      name: '',
      email: '',
      password: '',
      role: 'staff',
      is_active: true
    });
    setShowUserModal(true);
  };

  const handleOpenEditUser = (u) => {
    setEditingUser(u);
    setUserForm({
      name: u.name || '',
      email: u.email || '',
      password: '', // Keep blank so hashed password isn't exposed or re-hashed
      role: u.role || 'staff',
      is_active: u.is_active !== undefined ? u.is_active : true
    });
    setShowUserModal(true);
  };

  const handleSaveUser = async (e) => {
    e.preventDefault();
    if (!userForm.name || !userForm.email) {
      alert('Please enter Name and Email.');
      return;
    }

    if (!editingUser && !userForm.password) {
      alert('Please enter a password for the new user.');
      return;
    }

    if (editingUser) {
      const payload = { ...userForm };
      if (!payload.password) {
        delete payload.password; // Do not overwrite existing password if left blank
      }
      await updateAdminUser(editingUser.id, payload);
    } else {
      await saveAdminUser(userForm);
    }

    setShowUserModal(false);
    await loadData();
  };

  const handleDeleteUser = async (id, email) => {
    if (email === 'kabirhaldar4444@gmail.com' || email === 'admin@elitetoolistic.com') {
      alert('The primary Super Administrator account cannot be deleted.');
      return;
    }
    if (window.confirm(`Are you sure you want to delete user account "${email}"?`)) {
      await deleteAdminUser(id);
      await loadData();
    }
  };

  // ==========================================
  // Change Password Handler
  // ==========================================
  const handleChangePassword = async (e) => {
    e.preventDefault();
    setSecurityMsg({ type: '', text: '' });

    if (securityForm.newPassword !== securityForm.confirmPassword) {
      setSecurityMsg({ type: 'error', text: 'New password and confirmation do not match.' });
      return;
    }

    if (securityForm.newPassword.length < 6) {
      setSecurityMsg({ type: 'error', text: 'New password must be at least 6 characters long.' });
      return;
    }

    setSecurityLoading(true);
    try {
      // Update in user list / master storage
      const userList = await getAdminUsers();
      const me = userList.find(u => u.email.toLowerCase() === currentUser.email.toLowerCase());
      if (me) {
        await updateAdminUser(me.id, { password: securityForm.newPassword });
      }

      if (currentUser.email === 'kabirhaldar4444@gmail.com' || currentUser.email === 'admin@elitetoolistic.com' || currentUser.role === 'admin') {
        localStorage.setItem('elitetoolistic_custom_master_pw', securityForm.newPassword);
      }

      setSecurityMsg({
        type: 'success',
        text: 'Your password has been updated successfully! Please keep it safe.'
      });
      setSecurityForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      await loadData();
    } catch (err) {
      setSecurityMsg({ type: 'error', text: 'Failed to update password. Please try again.' });
    } finally {
      setSecurityLoading(false);
    }
  };

  const isAdmin = currentUser.role === 'admin' || currentUser.role === 'superadmin';

  return (
    <div className="admin-dashboard-container">
      {/* Top Navbar */}
      <header className="admin-top-nav">
        <div className="admin-nav-inner">
          <div className="admin-brand-section">
            <div className="admin-logo-badge">
              <img src="/images/LOGO.png" alt="Logo" className="admin-logo-img" />
              <span className="admin-title-badge">EliteToolistic Admin</span>
            </div>
            <span className="admin-tag-pill">Control Center</span>
          </div>

          <div className="admin-nav-actions">
            {/* Logged in User Profile Badge */}
            <div className="user-profile-badge">
              <UserCheck size={14} style={{ color: '#818cf8' }} />
              <span>{currentUser.name}</span>
              <span className={`role-tag ${currentUser.role}`}>
                {currentUser.role.toUpperCase()}
              </span>
            </div>

            <div
              className={`supabase-status-pill ${
                supabaseStatus.tablesReady ? '' : 'warning'
              }`}
              title={supabaseStatus.message}
            >
              <span className="status-dot" />
              <span>
                {supabaseStatus.tablesReady ? 'Supabase Live' : 'Supabase (Run SQL)'}
              </span>
            </div>

            <button
              onClick={loadData}
              className="btn-card-action"
              title="Refresh all data from Supabase database"
              style={{ padding: '6px 12px', fontSize: '0.8rem', gap: 6 }}
            >
              <RefreshCw size={13} className={loading ? 'spin-icon' : ''} />
              <span>Refresh</span>
            </button>

            <Link to="/" target="_blank" className="btn-admin-subtle">
              <ExternalLink size={14} /> View Site
            </Link>

            <button onClick={handleLogout} className="btn-admin-logout">
              <LogOut size={14} /> Log Out
            </button>
          </div>
        </div>
      </header>

      {/* Main Body */}
      <main className="admin-body">
        <div className="admin-header-row">
          <div>
            <h1>Payment Gateways, QR Codes &amp; Staff Access</h1>
            <p>
              Manage UPI QR codes, bank accounts for checkout, and configure admin and staff logins.
            </p>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="admin-tab-nav">
          <button
            className={`admin-tab-btn ${activeTab === 'qr' ? 'active' : ''}`}
            onClick={() => setActiveTab('qr')}
          >
            <QrCode size={16} />
            <span>UPI QR Codes</span>
            <span className="tab-count-badge">{qrcodes.length}</span>
          </button>

          <button
            className={`admin-tab-btn ${activeTab === 'bank' ? 'active' : ''}`}
            onClick={() => setActiveTab('bank')}
          >
            <Building2 size={16} />
            <span>Bank Accounts</span>
            <span className="tab-count-badge">{bankAccounts.length}</span>
          </button>

          <button
            className={`admin-tab-btn ${activeTab === 'users' ? 'active' : ''}`}
            onClick={() => setActiveTab('users')}
          >
            <Users size={16} />
            <span>Admin &amp; Staff Logins</span>
            <span className="tab-count-badge">{users.length}</span>
          </button>

          <button
            className={`admin-tab-btn ${activeTab === 'security' ? 'active' : ''}`}
            onClick={() => setActiveTab('security')}
          >
            <KeyRound size={16} />
            <span>Change Password</span>
          </button>
        </div>

        {/* TAB 1: QR CODES */}
        {activeTab === 'qr' && (
          <div>
            <div className="section-actions-bar">
              <h2>
                <QrCode size={20} />
                <span>Configured QR Codes</span>
              </h2>
              <button onClick={handleOpenAddQr} className="btn-primary-admin">
                <Plus size={16} />
                <span>Upload New QR Code</span>
              </button>
            </div>

            {qrcodes.length === 0 ? (
              <div className="admin-empty-state">
                <QrCode size={40} style={{ opacity: 0.4, marginBottom: 12 }} />
                <p>No QR codes found in Supabase database.</p>
                <button onClick={handleOpenAddQr} className="btn-primary-admin" style={{ marginTop: 12 }}>
                  <Plus size={16} /> Upload New QR Code
                </button>
              </div>
            ) : (
              <div className="admin-cards-grid">
                {qrcodes.map((qr) => (
                  <div
                    key={qr.id}
                    className={`admin-item-card ${qr.is_active ? 'is-active' : ''}`}
                  >
                  <div className="item-card-header">
                    {qr.is_active ? (
                      <span className="active-pill">
                        <CheckCircle2 size={12} /> Live In Checkout
                      </span>
                    ) : (
                      <span className="inactive-pill">Inactive</span>
                    )}
                  </div>

                  <div className="qr-preview-box">
                    <img
                      src={qr.image_url || '/images/LOGO.png'}
                      alt={qr.title}
                      onError={(e) => {
                        e.target.src =
                          'https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=upi://pay?pa=paytm-83967761@ptybl';
                      }}
                    />
                  </div>

                  <h3 className="qr-card-title">{qr.title}</h3>

                  {qr.upi_id && (
                    <div className="upi-row">
                      <span>UPI: {qr.upi_id}</span>
                      <button
                        onClick={() => copyToClipboard(qr.upi_id, qr.id)}
                        className="copy-mini-btn"
                        title="Copy UPI ID"
                      >
                        {copiedId === qr.id ? <Check size={14} /> : <Copy size={14} />}
                      </button>
                    </div>
                  )}

                  {qr.notes && <p className="card-notes">{qr.notes}</p>}

                  <div className="card-actions-row">
                    {!qr.is_active && (
                      <button
                        onClick={() => handleSetActiveQr(qr.id)}
                        className="btn-card-action primary"
                      >
                        Set as Active
                      </button>
                    )}
                    <button
                      onClick={() => handleOpenEditQr(qr)}
                      className="btn-card-action"
                    >
                      <Edit size={14} /> Edit
                    </button>
                    {isAdmin && (
                      <button
                        onClick={() => handleDeleteQr(qr.id, qr.title)}
                        className="btn-card-action danger"
                        title="Delete QR Code"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
            )}
          </div>
        )}

        {/* TAB 2: BANK DETAILS */}
        {activeTab === 'bank' && (
          <div>
            <div className="section-actions-bar">
              <h2>
                <Building2 size={20} />
                <span>Bank Accounts for Direct Transfer</span>
              </h2>
              <button onClick={handleOpenAddBank} className="btn-primary-admin">
                <Plus size={16} />
                <span>Add Bank Account</span>
              </button>
            </div>

            {bankAccounts.length === 0 ? (
              <div className="admin-empty-state">
                <Building2 size={44} style={{ opacity: 0.4, marginBottom: 12, color: '#818cf8' }} />
                <h3 style={{ color: '#ffffff', fontSize: '1.1rem', margin: '0 0 6px' }}>No Bank Accounts Found in Database</h3>
                <p>No bank details are currently stored in Supabase. Click "+ Add Bank Account" above to add your official bank details for customer transfers.</p>
                <button onClick={handleOpenAddBank} className="btn-primary-admin" style={{ marginTop: 14 }}>
                  <Plus size={16} /> Add Bank Account
                </button>
              </div>
            ) : (
              <div className="admin-cards-grid">
                {bankAccounts.map((bank) => (
                  <div
                    key={bank.id}
                    className={`admin-item-card ${bank.is_active ? 'is-active' : ''}`}
                  >
                  <div className="item-card-header">
                    {bank.is_active ? (
                      <span className="active-pill">
                        <CheckCircle2 size={12} /> Live In Checkout
                      </span>
                    ) : (
                      <span className="inactive-pill">Inactive</span>
                    )}
                  </div>

                  <h3 className="qr-card-title">{bank.bank_name}</h3>

                  <div className="bank-fields-list">
                    <div className="bank-field-row">
                      <span className="bank-field-label">Account Holder:</span>
                      <span className="bank-field-val">{bank.account_holder}</span>
                    </div>

                    <div className="bank-field-row">
                      <span className="bank-field-label">Account Number:</span>
                      <span className="bank-field-val">
                        {bank.account_number}
                        <button
                          onClick={() => copyToClipboard(bank.account_number, bank.id + '_acc')}
                          className="copy-mini-btn"
                        >
                          {copiedId === bank.id + '_acc' ? (
                            <Check size={13} />
                          ) : (
                            <Copy size={13} />
                          )}
                        </button>
                      </span>
                    </div>

                    <div className="bank-field-row">
                      <span className="bank-field-label">IFSC Code:</span>
                      <span className="bank-field-val">
                        {bank.ifsc_code}
                        <button
                          onClick={() => copyToClipboard(bank.ifsc_code, bank.id + '_ifsc')}
                          className="copy-mini-btn"
                        >
                          {copiedId === bank.id + '_ifsc' ? (
                            <Check size={13} />
                          ) : (
                            <Copy size={13} />
                          )}
                        </button>
                      </span>
                    </div>

                    <div className="bank-field-row">
                      <span className="bank-field-label">Account Type:</span>
                      <span className="bank-field-val">{bank.account_type}</span>
                    </div>

                    {bank.branch && (
                      <div className="bank-field-row">
                        <span className="bank-field-label">Branch:</span>
                        <span className="bank-field-val">{bank.branch}</span>
                      </div>
                    )}
                  </div>

                  {bank.notes && <p className="card-notes">{bank.notes}</p>}

                  <div className="card-actions-row">
                    {!bank.is_active && (
                      <button
                        onClick={() => handleSetActiveBank(bank.id)}
                        className="btn-card-action primary"
                      >
                        Set as Active
                      </button>
                    )}
                    <button
                      onClick={() => handleOpenEditBank(bank)}
                      className="btn-card-action"
                    >
                      <Edit size={14} /> Edit
                    </button>
                    {isAdmin && (
                      <button
                        onClick={() => handleDeleteBank(bank.id, bank.bank_name)}
                        className="btn-card-action danger"
                        title="Delete Bank Account"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
            )}
          </div>
        )}

        {/* TAB 3: ADMIN & STAFF LOGINS */}
        {activeTab === 'users' && (
          <div>
            <div className="section-actions-bar">
              <h2>
                <Users size={20} />
                <span>Authorized Admin &amp; Staff Logins</span>
              </h2>
              {isAdmin && (
                <button onClick={handleOpenAddUser} className="btn-primary-admin">
                  <Plus size={16} />
                  <span>Create User Account</span>
                </button>
              )}
            </div>

            {users.length === 0 ? (
              <div className="admin-empty-state">
                <Users size={40} style={{ opacity: 0.4, marginBottom: 12 }} />
                <p>No Admin/Staff accounts found in Supabase database.</p>
                {isAdmin && (
                  <button onClick={handleOpenAddUser} className="btn-primary-admin" style={{ marginTop: 12 }}>
                    <Plus size={16} /> Create User Account
                  </button>
                )}
              </div>
            ) : (
              <div className="admin-cards-grid">
                {users.map((u) => (
                  <div key={u.id} className="admin-item-card">
                  <div className="item-card-header">
                    <span className={`role-tag ${u.role}`}>
                      {u.role.toUpperCase()}
                    </span>
                    {u.is_active ? (
                      <span className="active-pill">Active</span>
                    ) : (
                      <span className="inactive-pill">Disabled</span>
                    )}
                  </div>

                  <div className="user-card-inner">
                    <div className={`user-avatar-circle ${u.role}`}>
                      {u.name?.charAt(0) || 'U'}
                    </div>
                    <div className="user-info-text">
                      <h3>{u.name}</h3>
                      <p className="user-email-label">{u.email}</p>
                    </div>
                  </div>

                  <div style={{ background: 'rgba(0,0,0,0.25)', padding: '8px 12px', borderRadius: 8, fontSize: '0.8rem', color: '#cbd5e1', marginBottom: 14 }}>
                    <span style={{ color: '#94a3b8' }}>Password: </span>
                    <span style={{ fontFamily: 'monospace', color: '#34d399' }}>● SHA-256 Encrypted</span>
                  </div>

                  {isAdmin && (
                    <div className="card-actions-row">
                      <button
                        onClick={() => handleOpenEditUser(u)}
                        className="btn-card-action"
                      >
                        <Edit size={14} /> Edit / Reset PW
                      </button>
                      {u.email !== 'kabirhaldar4444@gmail.com' && u.email !== 'admin@elitetoolistic.com' && (
                        <button
                          onClick={() => handleDeleteUser(u.id, u.email)}
                          className="btn-card-action danger"
                          title="Delete user"
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
            )}
          </div>
        )}

        {/* TAB 4: CHANGE MY PASSWORD */}
        {activeTab === 'security' && (
          <div className="security-card-box">
            <h3>
              <KeyRound size={20} style={{ color: '#818cf8' }} />
              <span>Change My Password</span>
            </h3>
            <p>
              Update your security credentials for <strong>{currentUser.email}</strong>.
            </p>

            {securityMsg.text && (
              <div
                className={`admin-login-alert ${securityMsg.type}`}
                style={{ marginBottom: 16 }}
              >
                {securityMsg.type === 'error' ? (
                  <AlertCircle size={16} />
                ) : (
                  <CheckCircle2 size={16} />
                )}
                <span>{securityMsg.text}</span>
              </div>
            )}

            <form onSubmit={handleChangePassword} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="form-group-admin">
                <label>New Password (min 6 characters) *</label>
                <input
                  type="password"
                  value={securityForm.newPassword}
                  onChange={(e) =>
                    setSecurityForm((prev) => ({ ...prev, newPassword: e.target.value }))
                  }
                  placeholder="Enter new password"
                  required
                />
              </div>

              <div className="form-group-admin">
                <label>Confirm New Password *</label>
                <input
                  type="password"
                  value={securityForm.confirmPassword}
                  onChange={(e) =>
                    setSecurityForm((prev) => ({ ...prev, confirmPassword: e.target.value }))
                  }
                  placeholder="Re-enter new password"
                  required
                />
              </div>

              <button
                type="submit"
                className="btn-primary-admin"
                disabled={securityLoading}
                style={{ alignSelf: 'flex-start', marginTop: 6 }}
              >
                <Lock size={15} />
                <span>{securityLoading ? 'Updating...' : 'Update Password'}</span>
              </button>
            </form>
          </div>
        )}
      </main>

      {/* MODAL: ADD / EDIT QR CODE (2-COLUMN MATCHING SCREENSHOT) */}
      {showQrModal && (
        <div className="admin-modal-overlay">
          <div className="admin-modal-box wide-modal">
            <div className="admin-modal-head">
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <QrCode size={20} style={{ color: '#8b5cf6' }} />
                <h3>{editingQr ? 'Edit UPI QR Code' : 'Configure UPI QR Code'}</h3>
              </div>
              <button
                onClick={() => setShowQrModal(false)}
                className="admin-modal-close"
              >
                <X size={18} />
              </button>
            </div>

            <div className="admin-qr-modal-grid">
              {/* LEFT COLUMN: EDIT FORM */}
              <form onSubmit={handleSaveQr} className="qr-modal-col">
                <h4 className="qr-modal-col-title">
                  {editingQr ? 'Edit UPI QR Code' : 'Configure UPI QR Code'}
                </h4>
                <p className="qr-modal-col-subtitle">
                  Changes apply instantly to the payment drawer across the website.
                </p>

                <div className="form-group-admin">
                  <label>QR Code Title / Display Name *</label>
                  <input
                    type="text"
                    value={qrForm.title}
                    onChange={(e) =>
                      setQrForm((prev) => ({ ...prev, title: e.target.value }))
                    }
                    placeholder="e.g. Elite Toolistic Official UPI QR"
                    required
                  />
                </div>

                <div className="form-group-admin">
                  <label>Official UPI ID (VPA)</label>
                  <div className="input-with-action-btn">
                    <input
                      type="text"
                      value={qrForm.upi_id}
                      onChange={(e) =>
                        setQrForm((prev) => ({ ...prev, upi_id: e.target.value }))
                      }
                      placeholder="e.g. yourname@ptybl or yourname@upi"
                    />
                    <button
                      type="button"
                      className="btn-inline-action"
                      onClick={handleAutoGenerateFromUpi}
                      title="Auto-generate QR code from this UPI ID"
                    >
                      <RefreshCw size={13} />
                      <span>Auto-Gen QR</span>
                    </button>
                  </div>
                </div>

                <div className="form-group-admin">
                  <label>QR Image URL (or enter payment URL to generate QR)</label>
                  <div className="input-with-action-btn">
                    <input
                      type="text"
                      value={qrForm.image_url}
                      onChange={(e) =>
                        setQrForm((prev) => ({ ...prev, image_url: e.target.value }))
                      }
                      placeholder="https://api.qrserver.com/... or paste payment link"
                    />
                    <button
                      type="button"
                      className="btn-inline-action"
                      onClick={handleGenerateFromUrl}
                      title="Generate QR code from this URL or Payment Link"
                    >
                      <Sparkles size={13} />
                      <span>Gen from Link</span>
                    </button>
                  </div>
                </div>

                <div className="form-group-admin">
                  <label>Upload New QR Image File</label>
                  <label className="upload-file-btn">
                    <Upload size={16} />
                    <span>
                      {uploadedFileName ? `Loaded: ${uploadedFileName}` : 'Choose Image from Computer'}
                    </span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleImageUpload}
                      style={{ display: 'none' }}
                    />
                  </label>
                  {qrForm.image_url && (
                    <div className="file-loaded-banner">
                      <CheckCircle2 size={13} />
                      <span>
                        QR Code Ready (
                        {uploadedFileName
                          ? 'Uploaded File from Computer'
                          : qrForm.image_url.startsWith('data:image')
                            ? 'Custom Image Loaded'
                            : 'Generated / Hosted URL'}
                        )
                      </span>
                    </div>
                  )}
                </div>

                <div className="form-group-admin">
                  <label>Notes / Instructions to Buyer</label>
                  <input
                    type="text"
                    value={qrForm.notes}
                    onChange={(e) =>
                      setQrForm((prev) => ({ ...prev, notes: e.target.value }))
                    }
                    placeholder="Scan with Google Pay, PhonePe, Paytm, BHIM, or CRED"
                  />
                </div>

                <div className="checkbox-row" style={{ marginTop: 4 }}>
                  <input
                    type="checkbox"
                    id="qrActiveCheck"
                    checked={qrForm.is_active}
                    onChange={(e) =>
                      setQrForm((prev) => ({ ...prev, is_active: e.target.checked }))
                    }
                  />
                  <label htmlFor="qrActiveCheck">
                    Active (Show on Checkout / Cart)
                  </label>
                </div>

                <button type="submit" className="btn-save-qr-supabase">
                  <Save size={16} />
                  <span>Save QR Code to Supabase</span>
                </button>
              </form>

              {/* RIGHT COLUMN: CUSTOMER CHECKOUT PREVIEW */}
              <div className="qr-modal-col">
                <h4 className="qr-modal-col-title">
                  Customer Checkout Preview
                </h4>
                <p className="qr-modal-col-subtitle">
                  How learners see your QR code in the checkout drawer:
                </p>

                <div className="customer-checkout-preview-card">
                  <span className={`preview-status-pill ${qrForm.is_active ? 'active' : 'inactive'}`}>
                    • {qrForm.is_active ? 'Active on Checkout' : 'Inactive (Draft)'}
                  </span>

                  <img
                    src={
                      qrForm.image_url ||
                      (qrForm.upi_id
                        ? `https://api.qrserver.com/v1/create-qr-code/?size=320x320&data=upi://pay?pa=${encodeURIComponent(qrForm.upi_id)}%26pn=${encodeURIComponent(qrForm.title || 'ELITE TOOLISTIC')}%26cu=INR`
                        : 'https://api.qrserver.com/v1/create-qr-code/?size=320x320&data=upi://pay?pa=paytm-83967761@ptybl%26pn=ELITE%20TOOLISTIC%26cu=INR')
                    }
                    alt="Customer QR Preview"
                    className="preview-qr-img"
                    onError={(e) => {
                      e.target.onerror = null;
                      e.target.src = 'https://api.qrserver.com/v1/create-qr-code/?size=320x320&data=upi://pay?pa=paytm-83967761@ptybl%26pn=ELITE%20TOOLISTIC%26cu=INR';
                    }}
                  />

                  <h5 className="preview-qr-title">
                    {qrForm.title || 'Elite Toolistic Official UPI QR'}
                  </h5>

                  {qrForm.upi_id && (
                    <div className="preview-upi-pill">
                      UPI ID: <strong>{qrForm.upi_id}</strong>
                    </div>
                  )}

                  <p className="preview-qr-notes">
                    {qrForm.notes || 'Scan with Google Pay, PhonePe, Paytm, BHIM, or CRED'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: ADD / EDIT BANK DETAILS */}
      {showBankModal && (
        <div className="admin-modal-overlay">
          <div className="admin-modal-box">
            <div className="admin-modal-head">
              <h3>{editingBank ? 'Edit Bank Account' : 'Add Bank Account Details'}</h3>
              <button
                onClick={() => setShowBankModal(false)}
                className="admin-modal-close"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveBank} className="admin-form-body">
              <div className="form-group-admin">
                <label>Account Holder Name *</label>
                <input
                  type="text"
                  value={bankForm.account_holder}
                  onChange={(e) =>
                    setBankForm((prev) => ({ ...prev, account_holder: e.target.value }))
                  }
                  placeholder="e.g. ELITE TOOLISTIC"
                  required
                />
              </div>

              <div className="form-group-admin">
                <label>Bank Name *</label>
                <input
                  type="text"
                  value={bankForm.bank_name}
                  onChange={(e) =>
                    setBankForm((prev) => ({ ...prev, bank_name: e.target.value }))
                  }
                  placeholder="e.g. ICICI Bank"
                  required
                />
              </div>

              <div className="form-group-admin">
                <label>Account Number *</label>
                <input
                  type="text"
                  value={bankForm.account_number}
                  onChange={(e) =>
                    setBankForm((prev) => ({ ...prev, account_number: e.target.value }))
                  }
                  placeholder="e.g. 102905001234"
                  required
                />
              </div>

              <div className="form-group-admin">
                <label>IFSC Code *</label>
                <input
                  type="text"
                  value={bankForm.ifsc_code}
                  onChange={(e) =>
                    setBankForm((prev) => ({ ...prev, ifsc_code: e.target.value.toUpperCase() }))
                  }
                  placeholder="e.g. ICIC0001029"
                  required
                />
              </div>

              <div className="form-group-admin">
                <label>Account Type</label>
                <select
                  value={bankForm.account_type}
                  onChange={(e) =>
                    setBankForm((prev) => ({ ...prev, account_type: e.target.value }))
                  }
                >
                  <option value="Current Account">Current Account</option>
                  <option value="Savings Account">Savings Account</option>
                </select>
              </div>

              <div className="form-group-admin">
                <label>Branch Name / City</label>
                <input
                  type="text"
                  value={bankForm.branch}
                  onChange={(e) =>
                    setBankForm((prev) => ({ ...prev, branch: e.target.value }))
                  }
                  placeholder="e.g. Connaught Place, New Delhi"
                />
              </div>

              <div className="form-group-admin">
                <label>UPI ID (Optional)</label>
                <input
                  type="text"
                  value={bankForm.upi_id}
                  onChange={(e) =>
                    setBankForm((prev) => ({ ...prev, upi_id: e.target.value }))
                  }
                  placeholder="e.g. paytm-83967761@ptybl"
                />
              </div>

              <div className="form-group-admin">
                <label>Notes / Instructions</label>
                <textarea
                  rows={2}
                  value={bankForm.notes}
                  onChange={(e) =>
                    setBankForm((prev) => ({ ...prev, notes: e.target.value }))
                  }
                  placeholder="e.g. Please mention learner email in transfer remark"
                />
              </div>

              <div className="checkbox-row">
                <input
                  type="checkbox"
                  id="bankActiveCheck"
                  checked={bankForm.is_active}
                  onChange={(e) =>
                    setBankForm((prev) => ({ ...prev, is_active: e.target.checked }))
                  }
                />
                <label htmlFor="bankActiveCheck">
                  Set as Active Bank Account (Displays in Checkout Modal)
                </label>
              </div>

              <div className="admin-modal-foot">
                <button
                  type="button"
                  onClick={() => setShowBankModal(false)}
                  className="btn-admin-subtle"
                >
                  Cancel
                </button>
                <button type="submit" className="btn-primary-admin">
                  {editingBank ? 'Update Bank Account' : 'Save Bank Account'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: ADD / EDIT USER & STAFF ACCOUNT */}
      {showUserModal && (
        <div className="admin-modal-overlay">
          <div className="admin-modal-box">
            <div className="admin-modal-head">
              <h3>{editingUser ? 'Edit User Account' : 'Create Admin or Staff Account'}</h3>
              <button
                onClick={() => setShowUserModal(false)}
                className="admin-modal-close"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveUser} className="admin-form-body">
              <div className="form-group-admin">
                <label>Full Name *</label>
                <input
                  type="text"
                  value={userForm.name}
                  onChange={(e) =>
                    setUserForm((prev) => ({ ...prev, name: e.target.value }))
                  }
                  placeholder="e.g. Operations Team"
                  required
                />
              </div>

              <div className="form-group-admin">
                <label>Login Email / Username *</label>
                <input
                  type="email"
                  value={userForm.email}
                  onChange={(e) =>
                    setUserForm((prev) => ({ ...prev, email: e.target.value }))
                  }
                  placeholder="e.g. staff1@elitetoolistic.com"
                  required
                />
              </div>

              <div className="form-group-admin">
                <label>
                  {editingUser ? 'Reset Password (leave empty to keep current)' : 'Password *'}
                </label>
                <input
                  type="text"
                  value={userForm.password}
                  onChange={(e) =>
                    setUserForm((prev) => ({ ...prev, password: e.target.value }))
                  }
                  placeholder={editingUser ? 'Leave blank to keep existing password' : 'Create strong password'}
                  required={!editingUser}
                />
              </div>

              <div className="form-group-admin">
                <label>User Role *</label>
                <select
                  value={userForm.role}
                  onChange={(e) =>
                    setUserForm((prev) => ({ ...prev, role: e.target.value }))
                  }
                >
                  <option value="staff">Staff (Upload QR &amp; Bank Details only)</option>
                  <option value="admin">Admin (Manage QR, Bank, and Users)</option>
                  <option value="superadmin">Superadmin (Full Master Access)</option>
                </select>
              </div>

              <div className="checkbox-row">
                <input
                  type="checkbox"
                  id="userActiveCheck"
                  checked={userForm.is_active}
                  onChange={(e) =>
                    setUserForm((prev) => ({ ...prev, is_active: e.target.checked }))
                  }
                />
                <label htmlFor="userActiveCheck">Account Active (Permitted to log in)</label>
              </div>

              <div className="admin-modal-foot">
                <button
                  type="button"
                  onClick={() => setShowUserModal(false)}
                  className="btn-admin-subtle"
                >
                  Cancel
                </button>
                <button type="submit" className="btn-primary-admin">
                  {editingUser ? 'Update Account' : 'Create Account'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
