# Canteen Management System - Progress

## Prompt 1 — Khởi tạo Project
- [x] 1. Dùng Vite + React + TypeScript.
- [x] 2. Cài và cấu hình TailwindCSS, khai báo màu `primary: #1E22AA` và các màu phụ.
- [x] 3. Có dark mode theme.
- [x] 4. Cài đặt shadcn/ui, khởi tạo style mặc định và thêm các component.
- [x] 5. Cài đặt: `@supabase/supabase-js`, `@tanstack/react-query`, `zustand`, `react-router-dom`, `qrcode.react`, `lucide-react`, `date-fns`.
- [x] 6. Tạo cấu trúc thư mục src/ (app, components, features, hooks, lib, types).
- [x] Di chuyển App.tsx vào src/app, tạo các file route/provider.
- [x] Tạo file định nghĩa types cho model dữ liệu (User, MenuPlan, Registration, ScanLog).

## Prompt 2 — Schema Database + RLS trên Supabase
- [x] Tạo file migration `.sql` theo chuẩn Supabase (`supabase/migrations/20260804161500_init_schema.sql`).
- [x] Tạo các bảng với `snake_case`, bao gồm: `users`, `menu_plans`, `registrations`, `scan_logs`, `qr_tokens`.
- [x] Khai báo đầy đủ các khoá chính, khoá ngoại (`auth.users`, `users`, `menu_plans`), các thuộc tính mặc định, và check constraints.
- [x] Tạo indexes cho `registrations(user_id, date)`, `scan_logs(user_id, date)`, `qr_tokens(expires_at)`.
- [x] Bật RLS cho tất cả các bảng.
- [x] Định nghĩa SQL functions tiện ích: `is_admin()`, `is_scanner()`.
- [x] Áp dụng các policy RLS chặt chẽ theo yêu cầu phân quyền của 3 role.
- [x] Khởi chạy lại dự án và kiểm tra cây thư mục.

## Prompt 3 — Supabase Client + Auth Context
- [x] Khởi tạo Supabase client tại `src/lib/supabase.ts`.
- [x] Viết `AuthContext.tsx` chứa `session`, `user` (lấy từ bảng `users`), và các hàm `login`, `logout`, `changePassword`.
- [x] Tích hợp `onAuthStateChange` tự động cập nhật session/user.
- [x] Xây dựng `ProtectedRoute` để bảo vệ route theo `allowedRoles` (redirect về `/login` hoặc `/403`).
- [x] Cấu hình cấu trúc React Router cơ bản tại `src/app/routes.tsx` cho tất cả màn hình chính.
- [x] Khởi chạy lại và kiểm tra toàn bộ ứng dụng không có lỗi.

## Prompt 4 — Màn hình Đăng nhập & Đổi mật khẩu
- [x] Cài đặt và cấu hình thêm các component shadcn/ui: `card`, `input`, `label`, `sonner`.
- [x] Viết `LoginPage.tsx`: form đăng nhập (UserId, Password, toggle hiện/ẩn), gọi hàm `login`, xử lý lỗi (sonner toast), và tự động redirect (chú ý `is_first_login`).
- [x] Viết `ResetPasswordPage.tsx`: form cho phép user tự đổi mật khẩu, hoặc bắt buộc đổi trong lần đầu tiên, validate độ dài và xác nhận khớp. Tự động redirect về dashboard tương ứng.
- [x] Cập nhật hệ thống routing và cài đặt global `Toaster`.
- [x] Chạy ngầm `npm run dev` để kiểm tra.

## Prompt 5 — Layout cho User & Admin
- [x] Tạo `AppUserLayout.tsx` với Header đơn giản, `<Outlet />`, và Bottom Navigation bar (fixed, sử dụng `safe-area-inset-bottom`).
- [x] Tạo `AdminLayout.tsx` với Sidebar cho desktop và Drawer (Sheet) cho mobile, kèm theo Header chứa tên người dùng.
- [x] Cập nhật lại các route để gắn layout vào đúng ngữ cảnh (AppUserLayout cho user bình thường, AdminLayout cho router `/admin/*`).
- [x] Chạy ứng dụng kiểm tra tính ổn định.

## Prompt 6 — Gọi QR Token & Màn hình chính (User)
- [x] Viết Edge Function `generate-qr` bằng Deno: xác thực user qua JWT, hash `HMAC-SHA256` token, lưu vào bảng `qr_tokens` với thời hạn 5 phút.
- [x] Tạo `useQrToken` hook sử dụng TanStack Query để fetch token từ hàm Edge.
- [x] Tạo `HomePage.tsx`:
  - Hiện mã QR bự, rõ nét với thẻ `<QRCodeSVG>`.
  - Có thanh tiến trình đếm ngược thời gian hết hạn (5 phút), tự động fetch mã mới (seamlessly) khi về 0.
  - Hiện thông tin "Món ăn hôm nay" (fetch thông qua hook `useTodayRegistration`).
  - Cảnh báo "Chưa đăng ký" nếu không có dữ liệu cho ngày hôm nay.
- [x] Kiểm tra lại project, dev server và cập nhật PROGRESS.md.

## Prompt 7 — Đăng ký món ăn (Lẻ theo ngày & Theo tuần)
- [x] Tạo `useMenuPlans(startDate, endDate)`: Lấy menu theo khoảng ngày, group lại theo ngày `date`.
- [x] Tạo `useRegistrations(userId, startDate, endDate)`: Fetch đăng ký hiện có và chứa Mutation để upsert (cập nhật nếu trùng `user_id, date`).
- [x] Tạo `RegisterMenuPage.tsx` có 2 tab: Hôm nay & Cả tuần (`shadcn/tabs`).
- [x] Tích hợp Carousel (scroll ngang) cho tab Cả tuần (`shadcn/scroll-area`).
- [x] Validation deadline (khóa thẻ nếu sau 20h hôm trước), hiển thị các Badge màu phân biệt (Đã khóa, Đã đăng ký, Chưa đăng ký).
- [x] Áp dụng Optimistic update qua TanStack Query (gọi `invalidateQueries`) ngay khi lưu thành công.
- [x] Kiểm tra và khởi chạy thành công.

## Prompt 8 — Admin: Quản lý thực đơn tuần + Upload ảnh món ăn
- [x] Tạo file Migration SQL (`0002_storage_bucket.sql`) để khởi tạo Bucket `menu-images` và các Access Policies.
- [x] Tạo hook `useAdminMenuPlans.ts` với đầy đủ tính năng: fetch theo tuần, thêm/sửa/xóa (`delete`), upload ảnh vào storage và lấy public URL, cùng logic `copyWeekMutation`.
- [x] Xây dựng trang `AdminMenuPlanPage.tsx` dạng Grid Calendar 7 ngày x 3 loại món, đáp ứng layout Desktop và có scroll ngang.
- [x] Dùng `Dialog` shadcn để thực hiện form thêm/sửa, tự động lock loại món (chỉ 1 món thuộc loại Mặn/Chay/Nước/1 ngày).
- [x] Cập nhật Route `/admin/menu-plans` kết nối tới Sidebar.
- [x] Cập nhật lại trạng thái và Walkthrough.

## Prompt 9 — Admin: Đăng ký hộ + Dashboard Realtime
- [x] Tạo trang `AdminRegisterOnBehalfPage.tsx`: Hỗ trợ Multi-select nhân viên bằng `Command` + `Popover`, chọn món theo tuần như UI User, upsert bulk bằng ID của Admin.
- [x] Tạo trang `AdminDashboardPage.tsx`: Hiển thị 3 chỉ số chính, bảng 20 lượt quét mới nhất.
- [x] Vẽ Biểu đồ số lượt quét theo từng giờ trong ngày sử dụng thư viện `recharts`.
- [x] Tích hợp tính năng **Realtime** qua hook `useRealtimeScanLogs.ts`, tự động nghe sự kiện `INSERT` bảng `scan_logs` và update thông số không cần F5, đính kèm Toast hiển thị lượt quét mới nhất.

## Prompt 10 — Edge Function validate-scan + Màn hình POS Kiosk
- [x] Tạo file Migration SQL (`0003_validate_scan_rpc.sql`) chứa logic PL/pgSQL xử lý xác thực `token`, kiểm tra ngày đăng ký, insert `scan_logs` và detect Duplicate chỉ trong 1 lần Query RPC duy nhất, tối đa tốc độ quét.
- [x] Tạo Edge Function Deno (`validate-scan`) nhận JSON payload và gọi RPC, trả về JSON cho phía máy quét.
- [x] Cập nhật trang `PosKioskPage.tsx` dạng full-screen, độc lập Layout.
- [x] Hỗ trợ hidden input với auto-focus mạnh (useRef + setInterval) ép buộc con trỏ luôn nhập từ máy đọc mã vạch Keyboard-wedge.
- [x] Màn hình hiện trạng thái Xanh lá (thành công - có tiếng bíp) và Đỏ (Lỗi). Tự động trả về màn chờ sau 2.5s.

## Prompt 11 — ĐỒNG BỘ SHAREPOINT (Phương án A - Upload File Excel/CSV)
- [x] Tạo `0004_sync_logs.sql` thêm bảng lưu log trạng thái đồng bộ (`sync_logs`) và RLS.
- [x] Viết Edge Function `sync-users-from-excel` (Deno) xử lý upload file qua `multipart/form-data`. Đọc dữ liệu bằng `npm:xlsx`.
- [x] Áp dụng nghiệp vụ: Lọc `Work = In`, lấy `Code`, `Name`, `Department`. Tạo user qua `supabase.auth.admin.createUser` (đuôi `@hirdaramani.com`) hoặc update.
- [x] Tạo trang `AdminSyncPage.tsx`: Hỗ trợ upload file, hiển thị preview 5 dòng trước khi upload, báo cáo chi tiết thành công/lỗi qua Dialog.
- [x] Tích hợp trang Đồng bộ vào `AdminLayout` và hệ thống Routing.
