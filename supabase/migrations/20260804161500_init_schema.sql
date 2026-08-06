-- Tạo các ENUM types
CREATE TYPE user_role AS ENUM ('user', 'scanner', 'admin');
CREATE TYPE menu_type_enum AS ENUM ('man', 'chay', 'douong');
CREATE TYPE reg_type_enum AS ENUM ('single', 'weekly');
CREATE TYPE scan_status_enum AS ENUM ('success', 'duplicate', 'not_registered', 'expired_qr', 'inactive');

-- 1. Bảng users
CREATE TABLE public.users (
    user_id text PRIMARY KEY, -- Mã định danh nhân viên
    full_name text NOT NULL, -- Họ và tên
    department text, -- Phòng ban
    avatar_url text, -- Link ảnh đại diện
    role user_role NOT NULL DEFAULT 'user'::user_role, -- Vai trò
    is_first_login boolean NOT NULL DEFAULT true, -- Đánh dấu lần đầu đăng nhập
    status text NOT NULL DEFAULT 'active', -- Trạng thái (active/inactive)
    auth_uid uuid REFERENCES auth.users(id) ON DELETE SET NULL, -- Liên kết với auth.users của Supabase
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);

-- 2. Bảng menu_plans
CREATE TABLE public.menu_plans (
    menu_id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, -- ID món ăn
    date date NOT NULL, -- Ngày áp dụng
    menu_type menu_type_enum NOT NULL, -- Loại món ăn
    menu_name text NOT NULL, -- Tên món ăn
    image_url text, -- Link ảnh món ăn
    max_quantity int, -- Số lượng tối đa
    is_active boolean NOT NULL DEFAULT true, -- Trạng thái hiển thị
    created_at timestamptz NOT NULL DEFAULT now()
);

-- 3. Bảng registrations
CREATE TABLE public.registrations (
    reg_id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id text NOT NULL REFERENCES public.users(user_id) ON DELETE CASCADE, -- Người đăng ký
    date date NOT NULL, -- Ngày đăng ký ăn
    menu_id bigint NOT NULL REFERENCES public.menu_plans(menu_id) ON DELETE CASCADE, -- Món ăn đã chọn
    reg_type reg_type_enum NOT NULL, -- Đăng ký lẻ hay tuần
    registered_by text, -- Người thực hiện đăng ký (user_id của người thao tác)
    created_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT registrations_user_date_key UNIQUE (user_id, date) -- Mỗi người chỉ đăng ký 1 món/ngày
);

-- 4. Bảng scan_logs
CREATE TABLE public.scan_logs (
    scan_id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id text NOT NULL REFERENCES public.users(user_id) ON DELETE CASCADE, -- Người quét
    date date NOT NULL, -- Ngày quét
    menu_id bigint, -- Món ăn đã lấy
    scan_time timestamptz NOT NULL DEFAULT now(), -- Thời gian quét
    pos_device_id text, -- ID của máy POS
    status scan_status_enum NOT NULL, -- Trạng thái quét
    created_at timestamptz NOT NULL DEFAULT now()
);

-- Chặn trùng quét thành công (Mỗi user chỉ có 1 record success trong 1 ngày)
CREATE UNIQUE INDEX scan_logs_success_unique_idx ON public.scan_logs (user_id, date) WHERE status = 'success';

-- 5. Bảng qr_tokens
CREATE TABLE public.qr_tokens (
    user_id text PRIMARY KEY REFERENCES public.users(user_id) ON DELETE CASCADE, -- Người dùng mã QR
    token text NOT NULL, -- Chuỗi token
    expires_at timestamptz NOT NULL, -- Thời hạn của token
    created_at timestamptz NOT NULL DEFAULT now()
);

-- TẠO INDEX THEO YÊU CẦU
CREATE INDEX idx_registrations_user_date ON public.registrations(user_id, date);
CREATE INDEX idx_scan_logs_user_date ON public.scan_logs(user_id, date);
CREATE INDEX idx_qr_tokens_expires_at ON public.qr_tokens(expires_at);

-- BẬT ROW LEVEL SECURITY (RLS)
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.menu_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.registrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.scan_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.qr_tokens ENABLE ROW LEVEL SECURITY;

-- HELPER FUNCTIONS (DÙNG TRONG POLICY)
-- Lấy role của user hiện tại đang đăng nhập
CREATE OR REPLACE FUNCTION public.get_my_role()
RETURNS user_role
LANGUAGE sql SECURITY DEFINER STABLE
AS $$
  SELECT role FROM public.users WHERE auth_uid = auth.uid() LIMIT 1;
$$;

-- Kiểm tra xem user hiện tại có phải admin không
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql SECURITY DEFINER STABLE
AS $$
  SELECT public.get_my_role() = 'admin'::user_role;
$$;

-- Kiểm tra xem user hiện tại có quyền scanner không (bao gồm cả admin)
CREATE OR REPLACE FUNCTION public.is_scanner()
RETURNS boolean
LANGUAGE sql SECURITY DEFINER STABLE
AS $$
  SELECT public.get_my_role() IN ('scanner'::user_role, 'admin'::user_role);
$$;

-- Lấy user_id hiện tại từ auth.uid()
CREATE OR REPLACE FUNCTION public.get_my_user_id()
RETURNS text
LANGUAGE sql SECURITY DEFINER STABLE
AS $$
  SELECT user_id FROM public.users WHERE auth_uid = auth.uid() LIMIT 1;
$$;

-- POLICIES

-- Bảng users
-- user chỉ SELECT/UPDATE được row của chính mình; admin full access.
CREATE POLICY "Users can view own profile" ON public.users FOR SELECT USING (auth_uid = auth.uid() OR public.is_admin());
CREATE POLICY "Users can update own profile" ON public.users FOR UPDATE USING (auth_uid = auth.uid() OR public.is_admin());
CREATE POLICY "Admins can insert users" ON public.users FOR INSERT WITH CHECK (public.is_admin());
CREATE POLICY "Admins can delete users" ON public.users FOR DELETE USING (public.is_admin());

-- Bảng registrations
-- user chỉ INSERT/SELECT/UPDATE được registration của chính mình; admin/scanner full access.
CREATE POLICY "Users can view own registrations" ON public.registrations FOR SELECT USING (user_id = public.get_my_user_id() OR public.is_scanner());
CREATE POLICY "Users can insert own registrations" ON public.registrations FOR INSERT WITH CHECK (user_id = public.get_my_user_id() OR public.is_scanner());
CREATE POLICY "Users can update own registrations" ON public.registrations FOR UPDATE USING (user_id = public.get_my_user_id() OR public.is_scanner());
CREATE POLICY "Admins and scanners can delete registrations" ON public.registrations FOR DELETE USING (public.is_scanner());

-- Bảng scan_logs
-- chỉ role scanner/admin được INSERT; user chỉ SELECT được log của chính mình; admin full access.
CREATE POLICY "Users can view own scan logs" ON public.scan_logs FOR SELECT USING (user_id = public.get_my_user_id() OR public.is_admin() OR public.is_scanner());
CREATE POLICY "Scanner and admin can insert scan logs" ON public.scan_logs FOR INSERT WITH CHECK (public.is_scanner());
CREATE POLICY "Admins can update scan logs" ON public.scan_logs FOR UPDATE USING (public.is_admin());
CREATE POLICY "Admins can delete scan logs" ON public.scan_logs FOR DELETE USING (public.is_admin());

-- Bảng menu_plans
-- mọi user đã đăng nhập được SELECT; chỉ admin được INSERT/UPDATE/DELETE.
CREATE POLICY "Anyone authenticated can view menus" ON public.menu_plans FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "Admins can insert menus" ON public.menu_plans FOR INSERT WITH CHECK (public.is_admin());
CREATE POLICY "Admins can update menus" ON public.menu_plans FOR UPDATE USING (public.is_admin());
CREATE POLICY "Admins can delete menus" ON public.menu_plans FOR DELETE USING (public.is_admin());

-- Bảng qr_tokens
-- user chỉ SELECT/INSERT/UPDATE token của chính mình; scanner/admin được SELECT để phục vụ validate.
CREATE POLICY "Users can view own qr token" ON public.qr_tokens FOR SELECT USING (user_id = public.get_my_user_id() OR public.is_scanner());
CREATE POLICY "Users can insert own qr token" ON public.qr_tokens FOR INSERT WITH CHECK (user_id = public.get_my_user_id());
CREATE POLICY "Users can update own qr token" ON public.qr_tokens FOR UPDATE USING (user_id = public.get_my_user_id());
CREATE POLICY "Scanner and admin cannot modify tokens" ON public.qr_tokens FOR DELETE USING (public.is_admin());
