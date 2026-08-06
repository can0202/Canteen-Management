-- Tạo ENUM cho trạng thái đồng bộ
CREATE TYPE sync_status_enum AS ENUM ('success', 'partial_error', 'failed');

-- Bảng sync_logs
CREATE TABLE public.sync_logs (
    sync_id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    triggered_by text REFERENCES public.users(user_id) ON DELETE SET NULL, -- admin thực hiện
    source text NOT NULL, -- 'excel_upload' hoặc 'power_automate'
    file_name text,
    started_at timestamptz NOT NULL DEFAULT now(),
    finished_at timestamptz,
    new_users_count int DEFAULT 0,
    updated_users_count int DEFAULT 0,
    error_count int DEFAULT 0,
    error_detail jsonb, -- lưu danh sách lỗi { row, reason }
    status sync_status_enum NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
);

-- RLS
ALTER TABLE public.sync_logs ENABLE ROW LEVEL SECURITY;

-- Chỉ Admin được xem và thực hiện ghi đè (cho chức năng upload excel)
CREATE POLICY "Admins can view sync logs" ON public.sync_logs FOR SELECT USING (public.is_admin());
CREATE POLICY "Admins can insert sync logs" ON public.sync_logs FOR INSERT WITH CHECK (public.is_admin());
CREATE POLICY "Admins can update sync logs" ON public.sync_logs FOR UPDATE USING (public.is_admin());

-- Edge Function từ Power Automate có thể cần bypass RLS hoặc dùng service_role key nên không cần Policy bổ sung cho Power Automate ở mức public.
