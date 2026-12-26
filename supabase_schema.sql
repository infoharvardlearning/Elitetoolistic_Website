-- ========================================================
-- EliteToolistic Supabase Schema for QR Codes, Bank Details & Staff Users
-- Project: https://piqpbnqnmdfwhenacloy.supabase.co
-- ========================================================

-- 1. Create QR Codes Table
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

-- 2. Create Bank Details Table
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

-- 3. Create Admin & Staff Users Table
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

-- Ensure existing table constraint is updated to allow 'superadmin'
ALTER TABLE public.admin_users DROP CONSTRAINT IF EXISTS admin_users_role_check;
ALTER TABLE public.admin_users ADD CONSTRAINT admin_users_role_check CHECK (role IN ('admin', 'staff', 'superadmin'));

-- 4. Enable Row Level Security (RLS)
ALTER TABLE public.qr_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bank_details ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;

-- 5. Create Policies for Anon Access (Read & Write)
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

-- 6. Insert Default Master Admin & Staff Users (Stored as secure SHA-256 hashes)
-- Note: '123456' hashes to '8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92'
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

-- 6.1 Automatically hash any existing plaintext passwords in admin_users
UPDATE public.admin_users 
SET password = encode(sha256(password::bytea), 'hex') 
WHERE length(password) < 64;

-- 7. Insert Initial Default Records for QR and Bank
INSERT INTO public.qr_codes (id, title, upi_id, image_url, is_active, notes)
VALUES (
    'qr-default-1',
    'Elite Toolistic Primary UPI QR',
    'paytm-83967761@ptybl',
    'https://api.qrserver.com/v1/create-qr-code/?size=320x320&data=upi://pay?pa=paytm-83967761@ptybl%26pn=ELITE%20TOOLISTIC%26mc=7372%26cu=INR',
    true,
    'Scan with GPay, PhonePe, Paytm, or BHIM'
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.bank_details (id, account_holder, bank_name, account_number, ifsc_code, account_type, branch, upi_id, is_active, notes)
VALUES (
    'bank-default-1',
    'ELITE TOOLISTIC',
    'Test Bank',
    '000000001234',
    'Test0000000',
    'Current Account',
    'Connaught Place, New Delhi',
    'test@ptybl',
    true,
    'Direct IMPS / NEFT / RTGS Transfer'
)
ON CONFLICT (id) DO NOTHING;
