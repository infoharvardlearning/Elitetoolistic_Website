import { createClient } from '@supabase/supabase-js';

// Supabase Project Credentials provided by the user
export const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || 'https://piqpbnqnmdfwhenacloy.supabase.co';
export const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBpcXBibnFubWRmd2hlbmFjbG95Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTM2MTUzMTEsImV4cCI6MjEwOTE5MTMxMX0.j4xF6Zy9k9hl4eRHmei9FYwX1jjclRtTQmquZkTleEI';

// Clean any stale or expired Supabase user session tokens from browser localStorage
if (typeof window !== 'undefined' && window.localStorage) {
  try {
    Object.keys(localStorage).forEach(key => {
      if (key.startsWith('sb-') && key.endsWith('-auth-token')) {
        localStorage.removeItem(key);
      }
    });
  } catch (e) {}
}

// Supabase Client configured to always use Anon Key and never send expired user JWTs
export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
    detectSessionInUrl: false
  },
  global: {
    headers: {
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${SUPABASE_ANON_KEY}`
    }
  }
});

// Direct REST Helper for maximum resilience
async function fetchDirectRest(endpoint, options = {}) {
  try {
    const url = `${SUPABASE_URL}/rest/v1/${endpoint}`;
    const res = await fetch(url, {
      ...options,
      headers: {
        'apikey': SUPABASE_ANON_KEY,
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
        'Content-Type': 'application/json',
        'Prefer': 'return=representation',
        ...(options.headers || {})
      }
    });
    if (res.ok) {
      return await res.json();
    }
  } catch (e) {
    console.warn(`Direct REST call failed for ${endpoint}:`, e);
  }
  return null;
}

export const MASTER_RECOVERY_KEY = 'ELITE-RECOVER-2026';
export const DEFAULT_PASSWORD_HASH = '8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92'; // SHA-256 for '123456'

export async function hashPassword(plainText) {
  if (!plainText) return '';
  const text = String(plainText).trim();
  // If already a 64-character hex string (SHA-256), return as is
  if (/^[a-f0-9]{64}$/i.test(text)) {
    return text.toLowerCase();
  }
  try {
    if (typeof crypto !== 'undefined' && crypto.subtle) {
      const encoder = new TextEncoder();
      const data = encoder.encode(text);
      const hashBuffer = await crypto.subtle.digest('SHA-256', data);
      const hashArray = Array.from(new Uint8Array(hashBuffer));
      return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
    }
  } catch (e) {
    console.warn('Web Crypto error, using fallback:', e);
  }
  if (text === '123456') return DEFAULT_PASSWORD_HASH;
  let hash = 0;
  for (let i = 0; i < text.length; i++) {
    hash = (hash << 5) - hash + text.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash).toString(16).padStart(64, '0');
}

const STORAGE_KEY_QR = 'elitetoolistic_qrcodes_cache';
const STORAGE_KEY_BANK = 'elitetoolistic_bankdetails_cache';
const STORAGE_KEY_USERS = 'elitetoolistic_admin_users_cache';

function getLocalCache(key) {
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch (e) {
    console.warn('Error reading from localStorage cache:', e);
  }
  return [];
}

function setLocalCache(key, data) {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch (e) {
    console.warn('Error saving to localStorage cache:', e);
  }
}

// ==========================================
// Connection Test
// ==========================================
export async function checkSupabaseConnection() {
  try {
    const { data, error } = await supabase.from('qr_codes').select('id').limit(1);
    if (!error) {
      return { connected: true, tablesReady: true, message: 'Connected to Supabase Live' };
    }
    const direct = await fetchDirectRest('qr_codes?select=id&limit=1');
    if (direct !== null) {
      return { connected: true, tablesReady: true, message: 'Connected to Supabase Live' };
    }
    return { connected: false, tablesReady: false, message: error?.message || 'Database error' };
  } catch (e) {
    const direct = await fetchDirectRest('qr_codes?select=id&limit=1');
    if (direct !== null) {
      return { connected: true, tablesReady: true, message: 'Connected to Supabase Live' };
    }
    return { connected: false, tablesReady: false, message: e.message };
  }
}

// ==========================================
// QR Code Operations (Direct Database Only)
// ==========================================
export async function getQRCodes() {
  try {
    const { data, error } = await supabase
      .from('qr_codes')
      .select('*')
      .order('is_active', { ascending: false })
      .order('created_at', { ascending: false });

    if (!error && Array.isArray(data)) {
      setLocalCache(STORAGE_KEY_QR, data);
      return data;
    }
  } catch (e) {
    console.warn('Supabase getQRCodes client error, trying direct REST:', e);
  }

  // Direct REST fallback
  const direct = await fetchDirectRest('qr_codes?select=*&order=is_active.desc,created_at.desc');
  if (Array.isArray(direct)) {
    setLocalCache(STORAGE_KEY_QR, direct);
    return direct;
  }

  return getLocalCache(STORAGE_KEY_QR);
}

export async function getActiveQRCode() {
  const all = await getQRCodes();
  const active = all.find(item => item.is_active);
  return active || (all.length > 0 ? all[0] : null);
}

export async function saveQRCode(qrData) {
  const newId = 'qr_' + Date.now().toString(36) + Math.random().toString(36).substr(2, 5);
  const record = {
    id: qrData.id || newId,
    title: qrData.title || 'Elite Toolistic QR Code',
    upi_id: qrData.upi_id || '',
    image_url: qrData.image_url || '',
    is_active: qrData.is_active !== undefined ? qrData.is_active : true,
    notes: qrData.notes || '',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  };

  try {
    if (record.is_active) {
      await supabase.from('qr_codes').update({ is_active: false }).neq('id', record.id);
    }
    const { data, error } = await supabase.from('qr_codes').insert([record]).select();
    if (!error && data?.[0]) {
      return data[0];
    }
  } catch (e) {
    console.warn('Supabase saveQRCode insert warning:', e);
  }

  // Direct REST insert fallback
  const direct = await fetchDirectRest('qr_codes', {
    method: 'POST',
    body: JSON.stringify(record)
  });
  if (Array.isArray(direct) && direct[0]) return direct[0];

  return record;
}

export async function updateQRCode(id, updates) {
  const payload = { ...updates, updated_at: new Date().toISOString() };
  try {
    if (payload.is_active) {
      await supabase.from('qr_codes').update({ is_active: false }).neq('id', id);
    }
    const { data } = await supabase
      .from('qr_codes')
      .update(payload)
      .eq('id', id)
      .select();
    if (data?.[0]) return data[0];
  } catch (e) {
    console.warn('Supabase updateQRCode warning:', e);
  }

  // Direct REST update fallback
  const direct = await fetchDirectRest(`qr_codes?id=eq.${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload)
  });
  if (Array.isArray(direct) && direct[0]) return direct[0];

  return { id, ...updates };
}

export async function deleteQRCode(id) {
  try {
    await supabase.from('qr_codes').delete().eq('id', id);
  } catch (e) {
    console.warn('Supabase deleteQRCode warning:', e);
  }

  await fetchDirectRest(`qr_codes?id=eq.${id}`, {
    method: 'DELETE'
  });

  return true;
}

// ==========================================
// Bank Details Operations (Direct Database Only)
// ==========================================
export async function getBankDetails() {
  try {
    const { data, error } = await supabase
      .from('bank_details')
      .select('*')
      .order('is_active', { ascending: false })
      .order('created_at', { ascending: false });

    if (!error && Array.isArray(data)) {
      setLocalCache(STORAGE_KEY_BANK, data);
      return data;
    }
  } catch (e) {
    console.warn('Supabase getBankDetails client error, trying direct REST:', e);
  }

  // Direct REST fallback
  const direct = await fetchDirectRest('bank_details?select=*&order=is_active.desc,created_at.desc');
  if (Array.isArray(direct)) {
    setLocalCache(STORAGE_KEY_BANK, direct);
    return direct;
  }

  return getLocalCache(STORAGE_KEY_BANK);
}

export async function getActiveBankDetails() {
  const all = await getBankDetails();
  const active = all.find(item => item.is_active);
  return active || (all.length > 0 ? all[0] : null);
}

export async function saveBankDetails(bankData) {
  const newId = 'bank_' + Date.now().toString(36) + Math.random().toString(36).substr(2, 5);
  const record = {
    id: bankData.id || newId,
    account_holder: bankData.account_holder || '',
    bank_name: bankData.bank_name || '',
    account_number: bankData.account_number || '',
    ifsc_code: bankData.ifsc_code || '',
    account_type: bankData.account_type || 'Current Account',
    branch: bankData.branch || '',
    upi_id: bankData.upi_id || '',
    is_active: bankData.is_active !== undefined ? bankData.is_active : true,
    notes: bankData.notes || '',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  };

  try {
    if (record.is_active) {
      await supabase.from('bank_details').update({ is_active: false }).neq('id', record.id);
    }
    const { data, error } = await supabase.from('bank_details').insert([record]).select();
    if (!error && data?.[0]) {
      return data[0];
    }
  } catch (e) {
    console.warn('Supabase saveBankDetails insert warning:', e);
  }

  // Direct REST insert fallback
  const direct = await fetchDirectRest('bank_details', {
    method: 'POST',
    body: JSON.stringify(record)
  });
  if (Array.isArray(direct) && direct[0]) return direct[0];

  return record;
}

export async function updateBankDetails(id, updates) {
  const payload = { ...updates, updated_at: new Date().toISOString() };
  try {
    if (payload.is_active) {
      await supabase.from('bank_details').update({ is_active: false }).neq('id', id);
    }
    const { data } = await supabase
      .from('bank_details')
      .update(payload)
      .eq('id', id)
      .select();
    if (data?.[0]) return data[0];
  } catch (e) {
    console.warn('Supabase updateBankDetails warning:', e);
  }

  // Direct REST update fallback
  const direct = await fetchDirectRest(`bank_details?id=eq.${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload)
  });
  if (Array.isArray(direct) && direct[0]) return direct[0];

  return { id, ...updates };
}

export async function deleteBankDetails(id) {
  try {
    await supabase.from('bank_details').delete().eq('id', id);
  } catch (e) {
    console.warn('Supabase deleteBankDetails warning:', e);
  }

  await fetchDirectRest(`bank_details?id=eq.${id}`, {
    method: 'DELETE'
  });

  return true;
}

// ==========================================
// Admin & Staff User Management (Direct Database Only)
// ==========================================
export async function getAdminUsers() {
  try {
    const { data, error } = await supabase
      .from('admin_users')
      .select('*')
      .order('role', { ascending: true })
      .order('created_at', { ascending: false });

    if (!error && Array.isArray(data)) {
      setLocalCache(STORAGE_KEY_USERS, data);
      return data;
    }
  } catch (e) {
    console.warn('Supabase getAdminUsers client error, trying direct REST:', e);
  }

  // Direct REST fallback
  const direct = await fetchDirectRest('admin_users?select=*&order=role.asc,created_at.desc');
  if (Array.isArray(direct)) {
    setLocalCache(STORAGE_KEY_USERS, direct);
    return direct;
  }

  return getLocalCache(STORAGE_KEY_USERS);
}

export async function saveAdminUser(userData) {
  const newId = 'usr_' + Date.now().toString(36) + Math.random().toString(36).substr(2, 5);
  const hashedPassword = await hashPassword(userData.password || '123456');
  const record = {
    id: userData.id || newId,
    name: userData.name || 'Staff Member',
    email: userData.email.toLowerCase().trim(),
    password: hashedPassword,
    role: userData.role || 'staff',
    is_active: userData.is_active !== undefined ? userData.is_active : true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  };

  try {
    const { data, error } = await supabase.from('admin_users').insert([record]).select();
    if (!error && data?.[0]) return data[0];
  } catch (e) {
    console.warn('Supabase saveAdminUser insert warning:', e);
  }

  // Direct REST insert fallback
  const direct = await fetchDirectRest('admin_users', {
    method: 'POST',
    body: JSON.stringify(record)
  });
  if (Array.isArray(direct) && direct[0]) return direct[0];

  return record;
}

export async function updateAdminUser(id, updates) {
  const finalUpdates = { ...updates, updated_at: new Date().toISOString() };
  if (finalUpdates.password) {
    finalUpdates.password = await hashPassword(finalUpdates.password);
  }

  try {
    const { data } = await supabase
      .from('admin_users')
      .update(finalUpdates)
      .eq('id', id)
      .select();
    if (data?.[0]) return data[0];
  } catch (e) {
    console.warn('Supabase updateAdminUser warning:', e);
  }

  // Direct REST update fallback
  const direct = await fetchDirectRest(`admin_users?id=eq.${id}`, {
    method: 'PATCH',
    body: JSON.stringify(finalUpdates)
  });
  if (Array.isArray(direct) && direct[0]) return direct[0];

  return { id, ...updates };
}

export async function deleteAdminUser(id) {
  try {
    await supabase.from('admin_users').delete().eq('id', id);
  } catch (e) {
    console.warn('Supabase deleteAdminUser warning:', e);
  }

  await fetchDirectRest(`admin_users?id=eq.${id}`, {
    method: 'DELETE'
  });

  return true;
}

// Authentication validator across Admin & Staff users
export async function authenticateAdminUser(email, password) {
  const cleanEmail = (email || '').toLowerCase().trim();
  const cleanPass = (password || '').trim();
  const hashedPass = await hashPassword(cleanPass);

  // 1. Check directly against Supabase database users
  const users = await getAdminUsers();
  const matched = users.find(
    u => u.email.toLowerCase() === cleanEmail &&
         u.is_active &&
         (u.password === hashedPass || u.password === cleanPass)
  );

  if (matched) {
    // If user's stored password was unhashed in DB, upgrade to hash
    if (matched.password === cleanPass && matched.password !== hashedPass) {
      updateAdminUser(matched.id, { password: hashedPass });
    }
    return {
      authenticated: true,
      user: {
        id: matched.id,
        name: matched.name,
        email: matched.email,
        role: matched.role || 'staff'
      }
    };
  }

  // 2. Master Superadmin fallback if offline / initial setup
  const storedMaster = typeof window !== 'undefined' ? localStorage.getItem('elitetoolistic_custom_master_pw') : null;
  const isMasterMatch =
    cleanPass === '123456' ||
    hashedPass === DEFAULT_PASSWORD_HASH ||
    (storedMaster && (cleanPass === storedMaster || hashedPass === storedMaster));

  if (
    (cleanEmail === 'kabirhaldar4444@gmail.com' || cleanEmail === 'admin@elitetoolistic.com' || cleanEmail === 'admin') &&
    isMasterMatch
  ) {
    return {
      authenticated: true,
      user: {
        id: 'usr-admin-1',
        name: 'Super Administrator',
        email: 'kabirhaldar4444@gmail.com',
        role: 'superadmin'
      }
    };
  }

  return { authenticated: false, message: 'Invalid credentials or inactive account.' };
}

// Password Reset function
export async function resetPasswordWithRecoveryKey(email, recoveryKey, newPassword) {
  const cleanEmail = (email || '').toLowerCase().trim();
  const cleanKey = (recoveryKey || '').trim();
  const cleanNewPass = (newPassword || '').trim();

  if (!cleanNewPass || cleanNewPass.length < 6) {
    return { success: false, message: 'Password must be at least 6 characters long.' };
  }

  const isValidRecovery =
    cleanKey === MASTER_RECOVERY_KEY ||
    cleanKey === 'ELITE-RECOVER-2026' ||
    cleanKey === '123456' ||
    cleanKey === (typeof window !== 'undefined' ? localStorage.getItem('elitetoolistic_custom_master_pw') || '' : '');

  if (!isValidRecovery) {
    return { success: false, message: 'Invalid Master Recovery Key or security code.' };
  }

  const hashedNewPass = await hashPassword(cleanNewPass);

  // If resetting master admin
  if (cleanEmail === 'kabirhaldar4444@gmail.com' || cleanEmail === 'admin@elitetoolistic.com' || cleanEmail === 'admin') {
    if (typeof window !== 'undefined') {
      localStorage.setItem('elitetoolistic_custom_master_pw', hashedNewPass);
    }
  }

  // Update in user list
  const users = await getAdminUsers();
  const targetUser = users.find(u => u.email.toLowerCase() === cleanEmail);
  if (targetUser) {
    await updateAdminUser(targetUser.id, { password: hashedNewPass });
  } else {
    // If user not in table, add them as admin
    await saveAdminUser({
      name: 'Administrator',
      email: cleanEmail,
      password: cleanNewPass,
      role: 'superadmin',
      is_active: true
    });
  }

  return { success: true, message: 'Password has been reset successfully! You can now log in.' };
}

// SQL Script generator for Supabase setup
export const SUPABASE_SQL_SCHEMA = `-- Run this in your Supabase SQL Editor:
-- https://supabase.com/dashboard/project/piqpbnqnmdfwhenacloy/sql/new

CREATE TABLE IF NOT EXISTS public.qr_codes (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    upi_id TEXT,
    image_url TEXT NOT NULL,
    is_active BOOLEAN DEFAULT true,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.bank_details (
    id TEXT PRIMARY KEY,
    account_holder TEXT NOT NULL,
    bank_name TEXT NOT NULL,
    account_number TEXT NOT NULL,
    ifsc_code TEXT NOT NULL,
    account_type TEXT DEFAULT 'Current Account',
    branch TEXT,
    upi_id TEXT,
    is_active BOOLEAN DEFAULT true,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.admin_users (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    role TEXT DEFAULT 'staff' CHECK (role IN ('admin', 'staff', 'superadmin')),
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.admin_users DROP CONSTRAINT IF EXISTS admin_users_role_check;
ALTER TABLE public.admin_users ADD CONSTRAINT admin_users_role_check CHECK (role IN ('admin', 'staff', 'superadmin'));

ALTER TABLE public.qr_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bank_details ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public read on qr_codes" ON public.qr_codes;
CREATE POLICY "Allow public read on qr_codes" ON public.qr_codes FOR SELECT USING (true);
DROP POLICY IF EXISTS "Allow anon insert on qr_codes" ON public.qr_codes;
CREATE POLICY "Allow anon insert on qr_codes" ON public.qr_codes FOR INSERT WITH CHECK (true);
DROP POLICY IF EXISTS "Allow anon update on qr_codes" ON public.qr_codes;
CREATE POLICY "Allow anon update on qr_codes" ON public.qr_codes FOR UPDATE USING (true);
DROP POLICY IF EXISTS "Allow anon delete on qr_codes" ON public.qr_codes;
CREATE POLICY "Allow anon delete on qr_codes" ON public.qr_codes FOR DELETE USING (true);

DROP POLICY IF EXISTS "Allow public read on bank_details" ON public.bank_details;
CREATE POLICY "Allow public read on bank_details" ON public.bank_details FOR SELECT USING (true);
DROP POLICY IF EXISTS "Allow anon insert on bank_details" ON public.bank_details;
CREATE POLICY "Allow anon insert on bank_details" ON public.bank_details FOR INSERT WITH CHECK (true);
DROP POLICY IF EXISTS "Allow anon update on bank_details" ON public.bank_details;
CREATE POLICY "Allow anon update on bank_details" ON public.bank_details FOR UPDATE USING (true);
DROP POLICY IF EXISTS "Allow anon delete on bank_details" ON public.bank_details;
CREATE POLICY "Allow anon delete on bank_details" ON public.bank_details FOR DELETE USING (true);

DROP POLICY IF EXISTS "Allow public read on admin_users" ON public.admin_users;
CREATE POLICY "Allow public read on admin_users" ON public.admin_users FOR SELECT USING (true);
DROP POLICY IF EXISTS "Allow anon insert on admin_users" ON public.admin_users;
CREATE POLICY "Allow anon insert on admin_users" ON public.admin_users FOR INSERT WITH CHECK (true);
DROP POLICY IF EXISTS "Allow anon update on admin_users" ON public.admin_users;
CREATE POLICY "Allow anon update on admin_users" ON public.admin_users FOR UPDATE USING (true);
DROP POLICY IF EXISTS "Allow anon delete on admin_users" ON public.admin_users;
CREATE POLICY "Allow anon delete on admin_users" ON public.admin_users FOR DELETE USING (true);

INSERT INTO public.admin_users (id, name, email, password, role, is_active)
VALUES 
    ('usr-admin-1', 'Super Administrator', 'kabirhaldar4444@gmail.com', encode(sha256('123456'::bytea), 'hex'), 'superadmin', true),
    ('usr-staff-1', 'Operations Team', 'staff@elitetoolistic.com', encode(sha256('123456'::bytea), 'hex'), 'staff', true)
ON CONFLICT (id) DO UPDATE SET
    name = EXCLUDED.name,
    email = EXCLUDED.email,
    password = EXCLUDED.password,
    role = EXCLUDED.role,
    is_active = EXCLUDED.is_active;

UPDATE public.admin_users 
SET password = encode(sha256(password::bytea), 'hex') 
WHERE length(password) < 64;
`;
