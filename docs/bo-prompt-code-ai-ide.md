# BỘ PROMPT & QUY TRÌNH CODE BẰNG AI IDE
### (Cursor, Antigravity, Windsurf, Copilot Workspace...)

> Dùng kèm với file `ke-hoach-he-thong-quan-ly-nha-an.md` — nên đính kèm (attach) file đó vào context của IDE trước khi bắt đầu, hoặc paste **Prompt 0** bên dưới vào đầu để AI nắm toàn bộ bối cảnh dự án.

---

## 0. CÁCH DÙNG BỘ PROMPT NÀY

1. **Tạo 1 repo Git trống** trước, mở bằng Cursor/Antigravity.
2. Tạo file `AGENTS.md` và dán **Prompt 0** vào — đây là "bộ nhớ nền" giúp AI hiểu dự án xuyên suốt, không phải giải thích lại mỗi lần.
3. Thực hiện lần lượt **Prompt 1 → 13** theo đúng thứ tự — mỗi prompt là 1 task nhỏ, làm xong review code, chạy thử, `git commit`, rồi mới sang prompt tiếp theo. **Không dán tất cả prompt cùng lúc** — AI code chính xác hơn nhiều khi làm từng phần nhỏ, có kiểm tra giữa chừng.
4. Sau mỗi prompt, luôn:
   - Đọc lại code AI sinh ra trước khi chấp nhận.
   - Yêu cầu AI giải thích phần nào chưa rõ (`Giải thích đoạn code vừa viết`).
   - Chạy thử (`npm run dev`) trước khi qua bước tiếp theo.
5. Nếu IDE hỗ trợ **MCP (Model Context Protocol)** — Cursor và Antigravity đều hỗ trợ — nên **kết nối MCP Server của Supabase** ngay từ Prompt 2, để AI có thể tự chạy SQL, tạo bảng, tạo policy trực tiếp trên project Supabase thay vì bạn phải copy/paste tay.

---

## PROMPT 0 — BỐI CẢNH DỰ ÁN `AGENTS.md` / context đầu tiên

```
Bạn là AI coding assistant hỗ trợ xây dựng hệ thống "Quản lý nhà ăn nội bộ" (Canteen Management System).

BỐI CẢNH NGHIỆP VỤ:
- Công ty có nhà ăn nội bộ, cần quản lý: danh sách nhân sự có mặt, đăng ký ăn cơm hàng ngày/hàng tuần, sinh mã QR cá nhân để check-in tại quầy, quét QR bằng máy POS (đầu đọc barcode chế độ USB-Keyboard/HID), ghi log ăn cơm, dashboard realtime.
- Có 3 role: `user` (nhân viên ăn cơm), `scanner` (nhân viên vận hành quầy/máy POS), `admin` (quản trị).
- Dữ liệu gốc nhân sự đồng bộ từ SharePoint List (ListUserAtt) — KHÔNG dùng Microsoft Graph API trực tiếp (không có quyền tạo App Registration/OAuth2). Thay vào đó dùng: (A) admin upload file Excel/CSV export thủ công từ SharePoint, hoặc (B) Power Automate flow đẩy dữ liệu qua webhook. Không code phần này trước, để cuối (xem Prompt 11, 12).

STACK BẮT BUỘC:
- Frontend: ReactJS + Vite + TypeScript + TailwindCSS + shadcn/ui + TanStack Query + Zustand + React Router.
- PWA: vite-plugin-pwa.
- Backend/Database: Supabase (PostgreSQL + Auth + Realtime + Storage + Edge Functions viết bằng Deno/TypeScript).
- QR code: thư viện `qrcode.react` để sinh mã, không cần thư viện đọc camera (vì quét bằng máy POS phần cứng hoạt động như bàn phím — input tự nhận chuỗi ký tự qua sự kiện keypress/Enter, không qua camera).
- Icon: lucide-react.

QUY ƯỚC CODE:
- Dùng TypeScript strict, không dùng `any` nếu tránh được.
- Cấu trúc thư mục theo tính năng (feature-based): `src/features/auth`, `src/features/menu`, `src/features/scan`, `src/features/dashboard`, dùng chung `src/components/ui` (shadcn), `src/lib` (supabase client, utils).
- Toàn bộ gọi Supabase đi qua các hook riêng trong `src/features/*/hooks`, không gọi thẳng trong component UI.
- Màu chủ đạo: `#1E22AA` (primary), khai báo trong `tailwind.config.ts` theo tên `primary`, không hardcode mã màu rải rác trong component.
- Comment code bằng tiếng Việt ngắn gọn ở những đoạn logic nghiệp vụ quan trọng (tính deadline đăng ký, validate QR...).
- Mọi bảng Supabase dùng snake_case, mọi biến/hàm TypeScript dùng camelCase.
- Không tự ý thêm thư viện ngoài danh sách trên nếu chưa được yêu cầu — nếu thấy cần, hãy đề xuất trước, đừng cài luôn.

MỤC TIÊU PHI CHỨC NĂNG QUAN TRỌNG NHẤT:
- Luồng quét QR tại quầy phải phản hồi dưới 3 giây kể cả khi nhiều người quét liên tiếp — ưu tiên code đơn giản, ít round-trip, có index đúng trên Postgres.
- UI phải đơn giản, rõ ràng, thao tác nhanh — đặc biệt màn hình quét QR (chữ to, màu rõ, không có thao tác thừa).
```

---

## PROMPT 1 — KHỞI TẠO PROJECT

```
Khởi tạo project React theo cấu hình sau:
1. Dùng Vite + React + TypeScript (template react-ts).
2. Cài và cấu hình TailwindCSS, khai báo màu `primary: #1E22AA` và các màu phụ:
   success #16A34A, error #DC2626, warning #F59E0B, background #F8F9FC.
3. Có dark mode theme.   
4. Cài đặt shadcn/ui, khởi tạo với style mặc định, thêm sẵn các component: button, card, input, dialog, tabs, badge, table, toast, avatar, skeleton, sonner.
5. Cài đặt: @supabase/supabase-js, @tanstack/react-query, zustand, react-router-dom, qrcode.react, lucide-react, date-fns.
6. Tạo cấu trúc thư mục:
   src/
     app/            (App.tsx, routes.tsx, providers.tsx)
     components/ui/  (shadcn components)
     features/
       auth/
       menu/
       scan/
       dashboard/
       users/
     lib/             (supabase.ts, utils.ts)
     hooks/
     types/           (định nghĩa type cho User, MenuPlan, Registration, ScanLog)
6. Tạo file `.env.example` với các biến VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY.
7. Setup ESLint + Prettier cơ bản.
Sau khi xong, chạy thử `npm run dev` và báo cáo lỗi nếu có.
```

---

## PROMPT 2 — SCHEMA DATABASE + RLS TRÊN SUPABASE

```
Viết SQL migration (file .sql) để tạo schema Supabase cho hệ thống quản lý nhà ăn, gồm các bảng sau (dùng snake_case, có comment tiếng Việt mô tả từng bảng/cột):

1. users: user_id (text, PK), full_name, department, avatar_url, role (enum: user/scanner/admin, default 'user'),
   is_first_login (bool default true), status (text default 'active'), auth_uid (uuid, liên kết auth.users), created_at, updated_at.

2. menu_plans: menu_id (bigint identity PK), date (date), menu_type (enum: man/chay/douong),
   menu_name (text), image_url (text nullable), max_quantity (int nullable), is_active (bool default true), created_at.

3. registrations: reg_id (bigint identity PK), user_id (FK -> users), date (date), menu_id (FK -> menu_plans),
   reg_type (enum: single/weekly), registered_by (text), created_at.
   UNIQUE (user_id, date).

4. scan_logs: scan_id (bigint identity PK), user_id (FK -> users), date (date), menu_id (bigint),
   scan_time (timestamptz default now()), pos_device_id (text), status (enum: success/duplicate/not_registered/expired_qr/inactive),
   created_at.
   UNIQUE (user_id, date) WHERE status = 'success'  -- chỉ chặn trùng khi quét thành công.

5. qr_tokens: user_id (text PK, FK -> users), token (text), expires_at (timestamptz), created_at.

Yêu cầu thêm:
- Tạo index cho registrations(user_id, date), scan_logs(user_id, date), qr_tokens(expires_at).
- Bật Row Level Security (RLS) cho tất cả bảng.
- Viết policy RLS:
  + users: user chỉ SELECT/UPDATE được row của chính mình (so khớp auth.uid() với auth_uid); admin full access.
  + registrations: user chỉ INSERT/SELECT/UPDATE được registration của chính mình; admin/scanner full access.
  + scan_logs: chỉ role scanner/admin được INSERT; user chỉ SELECT được log của chính mình; admin full access.
  + menu_plans: mọi user đã đăng nhập được SELECT; chỉ admin được INSERT/UPDATE/DELETE.
  + qr_tokens: user chỉ SELECT/INSERT/UPDATE token của chính mình; scanner/admin được SELECT để phục vụ validate.
- Viết kèm 1 SQL function `is_admin()` và `is_scanner()` dùng trong policy để tránh lặp code, dựa vào bảng users.role join với auth.uid().
- Nếu đã kết nối Supabase MCP, hãy áp dụng (apply) migration này trực tiếp lên project Supabase và xác nhận lại danh sách bảng đã tạo.
```

---

## PROMPT 3 — SUPABASE CLIENT + AUTH CONTEXT

```
1. Tạo file src/lib/supabase.ts khởi tạo Supabase client từ biến môi trường VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY.
2. Tạo src/features/auth/AuthContext.tsx (React Context + hook useAuth()):
   - Lưu session hiện tại, thông tin user (join từ bảng users theo auth_uid).
   - Hàm login(userId, password): quy đổi userId thành email nội bộ dạng `${userId}@nhirdaramani.com` để gọi supabase.auth.signInWithPassword.
   - Hàm logout().
   - Hàm changePassword(newPassword).
   - Tự động lắng nghe onAuthStateChange để cập nhật state.
3. Tạo src/features/auth/ProtectedRoute.tsx: component bọc route yêu cầu đăng nhập, có tham số allowedRoles để giới hạn theo role (user/scanner/admin), redirect về /login nếu chưa đăng nhập hoặc /403 nếu sai role.
4. Cấu hình React Router trong src/app/routes.tsx với các route placeholder: /login, /reset-password, /, /register-menu, /history, /profile (app user), /admin/*  (app admin), /pos (app quét).
```

---

## PROMPT 4 — MÀN HÌNH ĐĂNG NHẬP & ĐẶT LẠI MẬT KHẨU

```
Xây dựng 2 màn hình dùng shadcn/ui, tối ưu mobile-first, theme màu primary #1E22AA:

1. LoginPage (src/features/auth/pages/LoginPage.tsx):
   - Form gồm: input "Mã nhân viên" (UserId), input password (có toggle hiện/ẩn), nút "Đăng nhập".
   - Validate: không để trống, hiển thị lỗi rõ ràng nếu sai thông tin (dùng toast từ sonner).
   - Sau khi login thành công: nếu is_first_login = true → điều hướng sang /reset-password (bắt buộc đổi mật khẩu); ngược lại điều hướng theo role (user -> "/", scanner -> "/pos", admin -> "/admin").
   - Logo/branding đơn giản ở trên cùng, layout căn giữa, card bo góc, phù hợp cả mobile lẫn desktop.

2. ResetPasswordPage (src/features/auth/pages/ResetPasswordPage.tsx):
   - Nếu vào từ luồng bắt buộc đổi mật khẩu lần đầu: chỉ cần nhập mật khẩu mới 2 lần (xác nhận khớp).
   - Nếu user tự vào đổi mật khẩu khi đã đăng nhập: yêu cầu nhập mật khẩu cũ trước.
   - Validate độ mạnh mật khẩu cơ bản (tối thiểu 6 ký tự).
   - Sau khi đổi thành công: cập nhật is_first_login = false trong bảng users, điều hướng về trang chính theo role.

Viết kèm loading state khi submit và disable nút trong lúc xử lý.
```

---

## PROMPT 5 — LAYOUT & NAVIGATION (BOTTOM NAV MOBILE + ADMIN SIDEBAR)

```
1. Tạo AppUserLayout (src/features/menu... hoặc src/app/layouts/AppUserLayout.tsx):
   - Header đơn giản trên cùng (logo công ty, tên user, avatar).
   - <Outlet /> ở giữa cho nội dung trang.
   - Bottom Navigation cố định đáy màn hình gồm 4 tab: "Trang chủ" (home icon), "Đăng ký món" (calendar icon),
     "Lịch sử" (history icon), "Cá nhân" (user icon) — dùng lucide-react, active tab tô màu primary #1E22AA,
     có safe-area-inset-bottom cho thiết bị có home indicator (dùng class Tailwind pb-[env(safe-area-inset-bottom)]).

2. Tạo AdminLayout (src/app/layouts/AdminLayout.tsx):
   - Sidebar bên trái (desktop) chứa menu: Dashboard, User có mặt, Đăng ký ăn hôm nay, Quản lý QR,
     Thực đơn tuần, Đăng ký hộ, Quản lý POS, Báo cáo, Tài khoản.
   - Trên mobile/tablet: sidebar thu gọn thành drawer (dùng shadcn Sheet component).
   - Header có tên admin đang đăng nhập + nút đăng xuất.

Gắn 2 layout này vào routes.tsx ở Prompt 3 (route con nằm trong layout tương ứng).
```

---

## PROMPT 6 — TRANG CHỦ USER: THÔNG TIN + MÃ QR TỰ RESET 5 PHÚT

```
Trước tiên tạo Edge Function `generate-qr` (Supabase Edge Function, Deno):
- Input: user_id lấy từ JWT của request (auth.uid() -> join bảng users).
- Sinh token = HMAC-SHA256(user_id + ngày hiện tại theo định dạng YYYYMMDD + secret lấy từ biến môi trường QR_SECRET).
- Upsert vào bảng qr_tokens: token, expires_at = now() + interval '5 minutes'.
- Trả về { token, expiresAt }.

Sau đó xây dựng HomePage (src/features/menu/pages/HomePage.tsx hoặc src/features/qr/pages/HomePage.tsx):
- Hiển thị thông tin cá nhân (tên, phòng ban, avatar) lấy từ AuthContext.
- Gọi Edge Function generate-qr khi vào trang, hiển thị mã QR bằng component <QRCodeSVG value={token} /> (qrcode.react), kích thước lớn, dễ quét.
- Đồng hồ đếm ngược dạng thanh progress hoặc số giây còn lại tính từ expiresAt.
- Khi còn 0 giây: tự động gọi lại generate-qr để lấy token mới, không cần user thao tác gì, không giật/nháy giao diện khi đổi mã.
- Hiển thị trạng thái đăng ký ăn hôm nay (đã đăng ký món gì / chưa đăng ký) lấy từ bảng registrations.
- Nếu chưa đăng ký hôm nay: hiển thị card cảnh báo + nút "Đăng ký ngay" dẫn tới trang đăng ký món.

Dùng TanStack Query để quản lý fetch/refetch, tách logic gọi Edge Function ra 1 hook riêng src/features/qr/hooks/useQrToken.ts.
```

---

## PROMPT 7 — ĐĂNG KÝ MÓN ĂN (LẺ THEO NGÀY & THEO TUẦN)

```
1. Tạo hook useMenuPlans(dateRange) lấy danh sách menu_plans theo khoảng ngày, group theo date + menu_type.
2. Tạo hook useRegistrations(userId) lấy đăng ký hiện tại của user trong tuần.
3. Xây dựng RegisterMenuPage (src/features/menu/pages/RegisterMenuPage.tsx) với 2 tab (dùng shadcn Tabs):
   - Tab "Hôm nay": hiển thị các lựa chọn món mặn/chay/đồ uống trong ngày (dạng card có ảnh, tên món, radio chọn 1 món mặn hoặc chay + 1 đồ uống). Nút "Xác nhận đăng ký" — kiểm tra deadline (ví dụ chưa qua 20h hôm trước), nếu quá hạn thì disable kèm thông báo rõ lý do.
   - Tab "Cả tuần": hiển thị 7 thẻ ngày dạng carousel/scroll ngang, mỗi thẻ cho chọn món tương tự như trên, có nút "Áp dụng cho cả tuần" để đăng ký 1 lần cho 7 ngày (reg_type = 'weekly').
4. Sau khi đăng ký thành công: upsert vào bảng registrations (nếu đã có row cùng user_id+date thì update thay vì tạo mới), hiển thị toast xác nhận, cập nhật lại UI ngay (optimistic update với TanStack Query).
5. Hiển thị rõ trạng thái từng ngày: "Đã đăng ký" (badge xanh) / "Chưa đăng ký" (badge xám) / "Đã khóa đăng ký" (badge đỏ, khi qua deadline).
```

---

## PROMPT 8 — ADMIN: QUẢN LÝ THỰC ĐƠN TUẦN + UPLOAD ẢNH MÓN ĂN

```
Xây dựng trang AdminMenuPlanPage (src/features/menu/pages/AdminMenuPlanPage.tsx):
- Hiển thị bảng/lưới thực đơn theo tuần (7 cột ngày x 3 hàng loại món: mặn/chay/đồ uống).
- Cho phép thêm/sửa/xóa món cho từng ô: tên món, upload ảnh (lưu vào Supabase Storage bucket "menu-images", lấy public URL lưu vào menu_plans.image_url), giới hạn số suất (max_quantity, optional).
- Dùng shadcn Dialog cho form thêm/sửa món, shadcn Table hoặc Card grid để hiển thị tổng quan tuần.
- Cho phép "Copy thực đơn tuần này sang tuần sau" để giảm thao tác lặp lại.
- Validate: không cho lưu món trùng loại (man/chay/douong) trong cùng 1 ngày trừ khi là sửa món đã có.
```

---

## PROMPT 9 — ADMIN: ĐĂNG KÝ HỘ + DASHBOARD REALTIME

```
1. Trang AdminRegisterOnBehalfPage: cho phép chọn nhiều user (multi-select có tìm kiếm theo tên/phòng ban, dùng shadcn Command/Combobox), chọn món, chọn áp dụng cho 1 ngày hoặc cả tuần, rồi insert/upsert hàng loạt vào registrations với registered_by = admin đang đăng nhập.

2. Trang AdminDashboardPage:
   - Hiển thị 3 số liệu chính hôm nay: Tổng đăng ký / Đã quét (ăn) / Còn lại chưa quét — dạng thẻ số lớn.
   - Biểu đồ đơn giản số lượt quét theo từng giờ trong ngày (dùng recharts nếu đã có sẵn trong stack, nếu chưa có thì đề xuất trước khi cài).
   - Bảng danh sách quét gần nhất (10-20 dòng mới nhất): tên, giờ quét, món, trạng thái.
   - Dùng Supabase Realtime: subscribe channel trên bảng scan_logs (INSERT event) để cập nhật số liệu và bảng danh sách ngay lập tức không cần refresh, kèm hiệu ứng toast nhỏ "Nguyễn Văn A vừa quét thành công lúc 11:32".
   - Tách logic subscribe realtime ra hook riêng src/features/dashboard/hooks/useRealtimeScanLogs.ts, nhớ unsubscribe khi component unmount.
```

---

## PROMPT 10 — EDGE FUNCTION VALIDATE-SCAN + MÀN HÌNH POS KIOSK

```
1. Viết Edge Function `validate-scan` (Deno):
   Input: { token, posDeviceId }
   Xử lý:
   - Tìm token trong bảng qr_tokens theo token, kiểm tra expires_at > now() -> nếu hết hạn trả về { status: 'expired_qr' }.
   - Lấy user_id tương ứng, kiểm tra users.status = 'active' -> nếu không trả về { status: 'inactive' }.
   - Kiểm tra registrations có row (user_id, ngày hôm nay) -> nếu không có trả về { status: 'not_registered' }.
   - Thử INSERT vào scan_logs (user_id, date, menu_id, pos_device_id, status='success') -> nếu vi phạm UNIQUE constraint (đã quét rồi) thì bắt lỗi, query lại scan_logs để lấy giờ đã quét trước đó, trả về { status: 'duplicate', scannedAt }.
   - Nếu insert thành công: JOIN lấy tên món (menu_name, menu_type) từ menu_plans, trả về { status: 'success', userName, menuName, menuType }.
   Tối ưu: viết toàn bộ logic trên trong 1 Postgres function (PL/pgSQL) rồi Edge Function chỉ gọi RPC — giảm số round-trip giữa Edge Function và Database xuống còn 1 lần gọi duy nhất, đảm bảo tốc độ < 3s.

2. Xây dựng trang PosKioskPage (src/features/scan/pages/PosKioskPage.tsx), thiết kế full-screen, tối giản:
   - 1 input ẩn hoặc input rất nhỏ luôn giữ autoFocus (useRef + useEffect để refocus liên tục, kể cả sau khi user lỡ click ra ngoài).
   - Lắng nghe sự kiện onKeyDown/onChange, khi nhận ký tự Enter thì lấy toàn bộ chuỗi đã gõ làm token, gọi Edge Function validate-scan, sau đó clear input ngay.
   - Hiển thị kết quả to giữa màn hình:
     + success: nền xanh (#16A34A), tên user + tên món hiển thị cỡ chữ rất lớn, icon check, phát âm thanh "beep" thành công (dùng thẻ audio có sẵn file .mp3 ngắn).
     + lỗi (duplicate/expired_qr/not_registered/inactive): nền đỏ (#DC2626), thông báo rõ nguyên nhân bằng tiếng Việt dễ hiểu, âm thanh cảnh báo khác.
   - Sau 2.5 giây tự động quay lại trạng thái chờ "Đưa mã QR vào đầu đọc" (nền trung tính, icon quét).
   - Không hiển thị bất kỳ menu điều hướng nào khác trên màn hình này (đúng tinh thần kiosk mode).
```

---

## PROMPT 11 — ĐỒNG BỘ SHAREPOINT: PHƯƠNG ÁN A (UPLOAD FILE EXCEL/CSV THỦ CÔNG)

```
Bối cảnh nghiệp vụ: KHÔNG có quyền tạo App Registration/OAuth2 trên Azure AD, nên KHÔNG gọi trực
tiếp Microsoft Graph API. Quy trình thực tế thay thế:
  1. Khoảng 9h sáng hàng ngày, HR chốt điểm danh, cập nhật SharePoint List "ListUserAtt".
  2. Admin (người có quyền xem SharePoint list, không cần quyền Azure AD) vào SharePoint, bấm
     "Export to Excel" (tính năng có sẵn của SharePoint) để tải file .xlsx về máy.
  3. Admin vào app Canteen → màn hình "Đồng bộ dữ liệu" → chọn file .xlsx vừa tải → Upload.
  4. Hệ thống đọc file, đối chiếu và cập nhật bảng users.

Yêu cầu triển khai:

1. Tạo bảng sync_logs (nếu chưa có trong Prompt 2): sync_id (bigint identity PK),
   triggered_by (text, user_id admin thực hiện), source (text, giá trị 'excel_upload' hoặc
   'power_automate' để phân biệt sau này với Prompt 12), file_name (text nullable),
   started_at, finished_at, new_users_count (int), updated_users_count (int),
   error_count (int), error_detail (jsonb nullable — lưu danh sách dòng lỗi cụ thể),
   status (enum: success/partial_error/failed).

2. Xác định trước cấu trúc cột chuẩn của file Excel export từ SharePoint List "ListUserAtt"
   (thường gồm các cột như: ID, Title/UserId, FullName, Department, Status...). Nếu chưa rõ tên cột
   chính xác, tạm giả định các cột: MaNhanVien, HoTen, PhongBan, TrangThai — và ghi chú rõ trong
   code để dễ chỉnh lại khi có file mẫu thật.

3. Viết Edge Function `sync-users-from-excel` (Deno):
   - Nhận file upload dạng multipart/form-data (hoặc base64 nếu multipart phức tạp trong Deno,
     tuỳ hỗ trợ của Supabase Edge Functions).
   - Chỉ cho phép role admin gọi (kiểm tra JWT + role trong DB).
   - Dùng thư viện đọc xlsx phù hợp với Deno (ví dụ xlsx qua esm.sh, hoặc parse CSV nếu admin export
     dạng CSV thay vì xlsx — CSV đơn giản và ít lỗi hơn, ưu tiên hỗ trợ CSV trước, xlsx là tuỳ chọn
     thêm sau).
   - Parse từng dòng, validate dữ liệu bắt buộc (mã nhân viên, họ tên không được trống).
   - Với mỗi dòng hợp lệ: upsert vào bảng users (user_id, full_name, department, status) — chỉ update
     trường thay đổi so với dữ liệu hiện có.
   - Với user mới hoàn toàn (user_id chưa từng có trong hệ thống): tạo auth account qua
     supabase.auth.admin.createUser với email giả `${userId}@noibo.local`, mật khẩu mặc định lấy
     từ biến môi trường DEFAULT_PASSWORD, đặt is_first_login = true.
   - Dòng nào lỗi (thiếu dữ liệu, sai định dạng) thì bỏ qua, ghi lại vào error_detail kèm số thứ tự
     dòng trong file để admin biết dòng nào cần sửa lại trên SharePoint, KHÔNG làm dừng toàn bộ quá
     trình vì 1 dòng lỗi.
   - Ghi kết quả vào sync_logs (source = 'excel_upload'), trả về tóm tắt:
     { newUsers, updatedUsers, errors: [{ row, reason }], durationMs }.

4. Xây dựng màn hình AdminSyncPage (hoặc tích hợp vào AdminUsersPage đã có):
   - Khu vực upload file (dùng shadcn, kéo-thả hoặc bấm chọn file), chỉ nhận .xlsx/.csv, giới hạn
     dung lượng hợp lý (ví dụ tối đa 5MB).
   - Preview nhanh vài dòng đầu file trước khi xác nhận upload (giúp admin kiểm tra đúng file, đúng
     định dạng cột trước khi chạy đồng bộ thật).
   - Nút "Xác nhận đồng bộ" → gọi Edge Function, hiển thị loading rõ ràng trong lúc xử lý.
   - Sau khi xong: hiển thị dialog tóm tắt kết quả (số user mới/cập nhật/lỗi), nếu có lỗi thì liệt
     kê bảng chi tiết dòng lỗi + lý do để admin sửa file gốc rồi upload lại.
   - Hiển thị "Lần đồng bộ gần nhất: [thời gian] bởi [tên admin], nguồn: Excel" lấy từ sync_logs
     mới nhất.
```

---

## PROMPT 12 — ĐỒNG BỘ SHAREPOINT: PHƯƠNG ÁN B (POWER AUTOMATE ĐẨY DỮ LIỆU QUA WEBHOOK)

```
Bối cảnh nghiệp vụ: đây là phương án nâng cấp, thực hiện SAU khi bộ phận IT hỗ trợ tạo 1 Power
Automate flow (dùng chính tài khoản Microsoft 365 của người tạo flow để đọc SharePoint, KHÔNG cần
App Registration/OAuth2 Client Credentials). Flow bên Power Automate sẽ tự đọc SharePoint List
"ListUserAtt" và gửi dữ liệu sang hệ thống qua 1 webhook URL do chúng ta cung cấp. Nhiệm vụ ở đây
là chuẩn bị phía backend để SẴN SÀNG nhận dữ liệu đó — phần cấu hình Power Automate flow sẽ do
IT/admin M365 tự làm trên giao diện Power Automate, không thuộc phạm vi code.

Yêu cầu triển khai:

1. Viết Edge Function `webhook-sharepoint-sync` (Deno) đóng vai trò webhook nhận dữ liệu:
   - Endpoint public nhưng bảo vệ bằng 1 secret key riêng (KHÔNG dùng JWT user thông thường, vì
     bên gọi là Power Automate, không phải người dùng đăng nhập app):
     + Yêu cầu header `x-webhook-secret` khớp với biến môi trường WEBHOOK_SECRET (chuỗi ngẫu nhiên
       dài, tự sinh 1 lần, cấu hình cả 2 phía: Supabase secrets và trong Power Automate flow).
     + Từ chối request nếu thiếu hoặc sai secret, trả về 401.
   - Input mong đợi: JSON dạng mảng các object, mỗi object gồm { userId, fullName, department,
     status }, do Power Automate tổng hợp sẵn từ SharePoint List rồi gửi sang.
   - Logic xử lý giống hệt Prompt 11 (upsert vào bảng users, tạo auth account cho user mới,
     is_first_login = true, ghi sync_logs với source = 'power_automate', triggered_by = 'power-automate-flow').
   - Trả về JSON tóm tắt kết quả để Power Automate flow có thể hiển thị lại hoặc gửi email thông báo
     nếu muốn (không bắt buộc phải xử lý ở phía mình).

2. Viết thêm 1 đoạn hướng dẫn dạng comment/README ngắn (file docs/power-automate-setup.md) mô tả
   CHO PHÍA IT/ADMIN M365 các bước cần làm trên Power Automate (không phải code, chỉ là tài liệu):
   - Tạo Instant Cloud Flow hoặc Scheduled Cloud Flow.
   - Action "Get items" (SharePoint) lấy toàn bộ ListUserAtt.
   - Action "HTTP" gửi POST tới webhook URL của Edge Function, header x-webhook-secret, body là
     JSON mảng dữ liệu đã map đúng field.
   - Gợi ý: có thể để Trigger dạng "Manual trigger a flow" nếu vẫn muốn giữ tính "chủ động bấm"
     giống Phương án A, hoặc dùng Recurrence trigger nếu sau này công ty đồng ý cho chạy tự động.

3. Bổ sung vào AdminSyncPage (đã tạo ở Prompt 11) thêm 1 tab/khu vực hiển thị:
   - Trạng thái đồng bộ từ nguồn "Power Automate" (nếu có) song song với nguồn "Excel upload" —
     dùng chung 1 bảng sync_logs, chỉ lọc theo cột source để phân biệt hiển thị.
   - Không cần nút bấm nào ở đây vì trigger nằm bên phía Power Automate, chỉ hiển thị lịch sử.
```

---

## PROMPT 13 — CẤU HÌNH PWA

```
1. Cài và cấu hình vite-plugin-pwa trong vite.config.ts: registerType 'autoUpdate', tạo manifest.json với tên "Nhà Ăn Nội Bộ", theme_color #1E22AA, background_color #F8F9FC, icons (tạo placeholder 192x192 và 512x512).
2. Cấu hình cache assets tĩnh (JS/CSS/font/ảnh) theo chiến lược CacheFirst, không cache các API call tới Supabase (NetworkOnly cho request tới domain supabase.co).
3. Thêm màn hình fallback offline đơn giản khi mất mạng (thông báo "Không có kết nối, vui lòng kiểm tra mạng").
4. Đảm bảo app cài được lên màn hình chính trên iOS Safari và Android Chrome, kiểm tra bằng Lighthouse PWA audit, báo cáo lại điểm số.
```

---
## PROMPT 14 — LOAD TEST LUỒNG QUÉT QR

```
Viết 1 script (Node.js, dùng thư viện autocannon hoặc k6) để giả lập load test Edge Function validate-scan:
- Giả lập 300 request quét trong 1 phút (tương đương giờ cao điểm), token hợp lệ khác nhau cho từng request (chuẩn bị sẵn danh sách token test qua 1 script seed dữ liệu trước).
- Đo P50/P95/P99 latency, in ra báo cáo dạng bảng.
- Mục tiêu: P95 < 3000ms. Nếu không đạt, phân tích nguyên nhân (query chậm do thiếu index, cold start Edge Function, connection pool nghẽn...) và đề xuất hướng tối ưu cụ thể.
```

---

## GHI CHÚ THÊM KHI LÀM VIỆC VỚI CURSOR / ANTIGRAVITY

- **Bật chế độ Agent/Composer** (không dùng chế độ chat thường) khi thực thi các Prompt 1, 2, 6, 10 vì chúng cần tạo/sửa nhiều file cùng lúc.
- **Kết nối Supabase MCP** (Cursor: Settings → MCP → thêm Supabase MCP Server; Antigravity tương tự trong phần Tools/Integrations) để AI có thể tự chạy migration, tự tạo Edge Function, tự xem log lỗi mà không cần bạn copy/paste qua lại giữa IDE và Supabase Dashboard.
- Sau mỗi prompt lớn (2, 6, 10), nên yêu cầu thêm: `Viết vài dòng test cơ bản (Vitest) cho phần vừa code` để tăng độ tin cậy trước khi qua bước sau.
- Nếu AI đề xuất thêm thư viện ngoài danh sách đã chốt — cân nhắc kỹ trước khi đồng ý, để tránh phình project không cần thiết.
- Luôn giữ file `ke-hoach-he-thong-quan-ly-nha-an.md` mở trong context (attach) khi làm các bước liên quan tới nghiệp vụ (đăng ký món, quét QR) để AI bám sát đúng luồng đã thống nhất.
