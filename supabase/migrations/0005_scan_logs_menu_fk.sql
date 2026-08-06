-- Thêm FK constraint cho scan_logs.menu_id -> menu_plans.menu_id
-- Dùng SET NULL khi menu bị xóa (scan log vẫn giữ lại)
ALTER TABLE public.scan_logs
  ADD CONSTRAINT scan_logs_menu_id_fkey
  FOREIGN KEY (menu_id)
  REFERENCES public.menu_plans (menu_id)
  ON DELETE SET NULL;
