-- Cho phép role scanner đọc thông tin cơ bản của tất cả users
-- Cần thiết để dashboard quét hiển thị full_name khi join scan_logs -> users
-- (Policy cũ chỉ cho phép user xem chính mình hoặc admin)
CREATE POLICY "Scanners can view all users"
  ON public.users
  FOR SELECT
  USING (public.is_scanner());
