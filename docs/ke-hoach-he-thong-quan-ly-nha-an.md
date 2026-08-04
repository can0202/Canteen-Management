# KẾ HOẠCH XÂY DỰNG HỆ THỐNG QUẢN LÝ NHÀ ĂN (Canteen Management System)

> **Cập nhật:** Database chuyển sang **Supabase (PostgreSQL + Realtime + Storage)**. Quét QR thực hiện bằng **máy POS** tại quầy (user đưa điện thoại có mã QR vào đầu đọc của máy POS), không dùng camera điện thoại của nhân viên để quét.

## 1. TỔNG QUAN GIẢI PHÁP

Hệ thống gồm 3 phần chính:

1. **Frontend (PWA)** — ReactJS + Vite + TailwindCSS + shadcn/ui, tối ưu mobile-first, có 2 giao diện: **App Người dùng** (User) và **App Quản trị/Vận hành** (Admin).
2. **Backend / Supabase Layer** — Supabase (PostgreSQL + Auth + Realtime + Storage + Edge Functions) đóng vai trò backend chính, xử lý logic sinh QR, xác thực, đồng bộ SharePoint, cache và thông báo realtime.
3. **Thiết bị quét tại quầy (POS)** — máy POS có đầu đọc mã QR/barcode (dạng máy quét cầm tay tích hợp hoặc màn hình cảm ứng có scanner rời gắn ngoài), chạy 1 web app/ứng dụng nhỏ kết nối trực tiếp tới Supabase.

Vì yêu cầu **quét < 3s khi đông người** và dữ liệu **tăng liên tục mỗi ngày**, SharePoint List **không phù hợp làm nơi ghi/đọc real-time**. Kiến trúc dùng SharePoint làm "nguồn dữ liệu gốc/master data" đồng bộ định kỳ, còn nghiệp vụ real-time (QR, scan, đăng ký món, thông báo) chạy trên **Supabase**.

---

## 2. VẤN ĐỀ GIỚI HẠN CỦA SHAREPOINT & LÝ DO CHỌN SUPABASE

### Giới hạn thực tế của SharePoint List
- **List View Threshold**: mặc định 5.000 items cho mỗi truy vấn/filter không có index — vượt ngưỡng sẽ lỗi hoặc rất chậm.
- Ghi đồng thời số lượng lớn (nhiều người quét QR cùng lúc giờ cơm) → SharePoint không thiết kế cho OLTP tốc độ cao, độ trễ Graph API dao động 300ms–2s/request, dễ bị throttling (429).
- `ListUserDone` (log quét ăn) sẽ **phình to vô hạn theo thời gian** → chắc chắn vượt ngưỡng chỉ sau vài tháng.

### Vì sao chọn Supabase (PostgreSQL)

| Nhu cầu | Supabase đáp ứng |
|---|---|
| Ghi/đọc tốc độ cao, dữ liệu tăng liên tục | PostgreSQL managed, index tốt, connection pooling (PgBouncer) sẵn có |
| Thông báo realtime khi có người quét ăn (dashboard cập nhật ngay) | **Supabase Realtime** — subscribe trực tiếp thay đổi trên bảng `scan_logs`, `registrations` qua WebSocket, không cần tự dựng SignalR |
| Lưu ảnh (avatar user, ảnh món ăn trong menu tuần) | **Supabase Storage** (bucket public/private, CDN sẵn có) |
| Đăng nhập, phân quyền | **Supabase Auth** (email/password hoặc custom UserId + password qua Auth Admin API), kết hợp **Row Level Security (RLS)** để phân quyền user/scanner/admin ngay ở tầng database |
| Giảm code backend tự viết | **Supabase Edge Functions** (Deno) để xử lý logic sinh/validate QR, đồng bộ SharePoint — không cần dựng server riêng |
| Chi phí & vận hành | Managed service, tự động backup, scale theo nhu cầu, chi phí thấp hơn tự vận hành SQL Server/VM |

### Kiến trúc dữ liệu (Hybrid)

| Loại dữ liệu | Nơi lưu chính | Lý do |
|---|---|---|
| `ListUserAtt` (danh sách có mặt/nhân sự) | **Giữ ở SharePoint**, đồng bộ định kỳ (Edge Function / cron) vào bảng `users` trên Supabase | Do HR quản lý, ít thay đổi trong ngày |
| `ListUserHas` (đăng ký ăn) | **Bảng `registrations` trên Supabase**, đồng bộ ngược lại SharePoint theo lô nếu cần lưu vết | Cần tốc độ ghi cao, tránh throttling |
| `ListUserDone` (log quét) | **Bảng `scan_logs` trên Supabase** (bắt buộc), export định kỳ qua SharePoint nếu cần lưu trữ dài hạn | Ghi liên tục tần suất cao vào giờ cao điểm |
| QR Token (mã 5 phút) | **Bảng `qr_tokens`** (Postgres, có index + cột `expires_at`) hoặc cache nhẹ trong Edge Function | Không cần Redis riêng — Postgres đủ nhanh với index đúng, TTL xử lý bằng cột `expires_at` + job dọn dẹp |
| Ảnh món ăn / avatar | **Supabase Storage** | CDN tích hợp sẵn, tối ưu tải ảnh trên mobile |

---

## 3. KIẾN TRÚC TỔNG THỂ

```
┌─────────────────────┐                         ┌──────────────────────────────┐
│  FRONTEND (PWA)      │   REST / Realtime WS    │           SUPABASE             │
│  React + Vite +      │◄───────────────────────►│  - Postgres DB (users,         │
│  Tailwind + shadcn    │                         │    menu_plans, registrations,  │
│  - App User           │                         │    scan_logs, qr_tokens)       │
│  - App Admin          │                         │  - Auth (JWT + RLS)            │
└─────────────────────┘                         │  - Realtime (subscribe scan_logs)│
        ▲                                        │  - Storage (ảnh món ăn/avatar) │
        │ Realtime cập nhật                       │  - Edge Functions (sinh/validate│
        │ dashboard ngay khi có                    │    QR, đồng bộ SharePoint)     │
        │ người quét                               └───────────┬───────────────────┘
        │                                                       │ Graph API
        │                                                       ▼
┌─────────────────────┐                          ┌────────────────────┐
│   MÁY POS TẠI QUẦY   │   REST call (validate)  │  SharePoint Lists   │
│  - Đầu đọc QR/barcode │─────────────────────────►│  ListUserAtt        │
│  - Web app nhỏ chạy   │                          │  ListUserHas (sync) │
│    trên POS, nhận      │                          │  ListUserDone(sync) │
│    dữ liệu từ scanner  │                          └────────────────────┘
│    → gọi API xác thực  │
└─────────────────────┘
```

---

## 4. THIẾT KẾ CƠ SỞ DỮ LIỆU (Supabase / PostgreSQL)

### Bảng `users`
| Cột | Kiểu | Ghi chú |
|---|---|---|
| user_id (PK) | text | Mã định danh nhân viên |
| full_name | text | |
| department | text | |
| avatar_url | text | Link ảnh trên Supabase Storage |
| role | text | `user` / `scanner` / `admin` |
| is_first_login | boolean | Bắt đổi mật khẩu lần đầu |
| status | text | active/inactive (sync từ ListUserAtt) |
| updated_at | timestamptz | |

> Mật khẩu quản lý qua **Supabase Auth** (bảng `auth.users` nội bộ), liên kết 1-1 với `users.user_id` qua `auth_uid`.

### Bảng `menu_plans` (kế hoạch món theo tuần)
| Cột | Kiểu |
|---|---|
| menu_id (PK) | bigint identity |
| date | date |
| menu_type | text — `man` (mặn) / `chay` / `douong` |
| menu_name | text |
| image_url | text — ảnh món ăn (Supabase Storage) |
| max_quantity | int, nullable |
| is_active | boolean |

### Bảng `registrations` (đăng ký ăn)
| Cột | Kiểu |
|---|---|
| reg_id (PK) | bigint identity |
| user_id (FK) | text |
| date | date |
| menu_id (FK) | bigint |
| reg_type | text — `single` / `weekly` |
| registered_by | text |
| created_at | timestamptz |
| **Unique index**: `(user_id, date)` — chống đăng ký trùng |

### Bảng `scan_logs` (= ListUserDone)
| Cột | Kiểu |
|---|---|
| scan_id (PK) | bigint identity |
| user_id (FK) | text |
| date | date |
| menu_id | bigint |
| scan_time | timestamptz |
| pos_device_id | text — mã máy POS thực hiện quét |
| status | text — `success` / `duplicate` / `not_registered` / `expired_qr` |
| **Unique index**: `(user_id, date)` — chống quét 2 lần lấy 2 suất |

### Bảng `qr_tokens`
| Cột | Kiểu |
|---|---|
| user_id (PK) | text |
| token | text |
| expires_at | timestamptz |
| created_at | timestamptz |

- Sinh token = `HMAC-SHA256(user_id + yyyymmdd + rotating_secret)`.
- Index trên `expires_at` để job dọn token hết hạn (Supabase Scheduled Edge Function chạy mỗi 5-10 phút) hoặc dùng bảng `UNLOGGED TABLE` để ghi/đọc rất nhanh, không cần bền vững lâu dài.

### Row Level Security (RLS)
- `users`: user chỉ xem/sửa được record của chính mình; `admin` xem tất cả.
- `registrations`: user chỉ tạo/sửa đăng ký của mình (trước deadline); admin toàn quyền.
- `scan_logs`: chỉ role `scanner`/`admin` được insert; user chỉ được đọc log của chính mình.
- Áp dụng RLS ngay ở tầng DB giúp giảm rủi ro lộ dữ liệu ngay cả khi frontend có lỗi.

---

## 5. LUỒNG NGHIỆP VỤ CHI TIẾT

### 5.1. Đăng ký món ăn
- **User tự đăng ký**: trước 1 ngày (deadline cấu hình được, ví dụ 20h hôm trước):
  - **Đăng ký lẻ**: chọn 1 món (mặn/chay) + đồ uống cho 1 ngày cụ thể.
  - **Đăng ký tuần**: chọn món cho cả 7 ngày (màn hình lịch tuần).
- **Admin đăng ký hộ**: chọn user/phòng ban, gán món hàng loạt.
- Sau deadline: khóa đăng ký, hiển thị "Đã chốt suất ăn".
- Khi có đăng ký mới/thay đổi → **Supabase Realtime** đẩy cập nhật ngay tới Dashboard Admin (không cần refresh).

### 5.2. Sinh mã QR
- Khi user mở màn hình chính trên điện thoại, Frontend gọi Edge Function `generate-qr` → sinh token gắn `user_id + ngày hiện tại + rotating secret`, lưu vào `qr_tokens` với `expires_at = now() + 5 phút`.
- QR code hiển thị chuỗi token này (không lộ thông tin nhạy cảm).
- Countdown 5 phút trên UI; hết giờ tự động gọi lại API sinh token mới.
- Token cũ hết hạn **không dùng lại được** kể cả chưa quét (kiểm tra `expires_at` khi validate).

### 5.3. Quét QR bằng máy POS tại quầy
**Thiết bị:** máy POS có đầu đọc mã QR/barcode (built-in scanner hoặc scanner rời cắm USB hoạt động ở chế độ "keyboard wedge" — đọc mã và gõ ra như bàn phím). User chỉ cần **đưa màn hình điện thoại (mã QR) vào đầu đọc**, không cần nhân viên thao tác camera thủ công.

**Luồng xử lý:**
1. Trên máy POS chạy 1 **web app nhỏ (chế độ kiosk)** — 1 ô input luôn ở trạng thái focus, sẵn sàng nhận dữ liệu từ đầu đọc.
2. Đầu đọc quét mã QR trên điện thoại user → tự động "gõ" chuỗi token vào ô input + Enter (hành vi chuẩn của scanner keyboard-wedge) → app tự động submit, không cần chạm màn hình.
3. App POS gọi Edge Function `validate-scan` với `token + pos_device_id`:
   - Kiểm tra token còn hạn (`expires_at > now()`).
   - Kiểm tra `user_id` đã đăng ký ăn hôm nay chưa (`registrations`).
   - Kiểm tra đã quét (ăn) hôm nay chưa (`scan_logs` unique index).
4. Nếu hợp lệ: insert vào `scan_logs`, trả về **món đã đăng ký** (mặn/chay/đồ uống) → hiển thị **to, rõ, có màu nền xanh** trên màn hình POS để nhân viên phát đúng món; kèm âm thanh "beep" thành công.
5. Nếu lỗi: hiển thị **màu đỏ + âm thanh cảnh báo khác**, thông báo rõ nguyên nhân:
   - `EXPIRED_QR`: Mã đã hết hạn, yêu cầu user mở lại app để lấy mã mới.
   - `NOT_REGISTERED`: Chưa đăng ký ăn hôm nay.
   - `ALREADY_SCANNED`: Đã quét lúc HH:mm (hiện tên + giờ đã quét để tránh tranh cãi).
   - `USER_INACTIVE`: Tài khoản không hoạt động.
6. Ô input tự động clear và focus lại ngay sau mỗi lần quét → sẵn sàng cho lượt tiếp theo, không cần thao tác tay của nhân viên giữa 2 lượt quét.

**Lưu ý phần cứng:**
- Nên chọn scanner hỗ trợ đọc QR trên **màn hình điện thoại** (loại 2D/imager, không phải loại laser 1D chỉ đọc barcode giấy).
- Máy POS/scanner nên đặt cố định, có giá đỡ để user tự đưa điện thoại vào — giảm thao tác cho nhân viên, tăng tốc độ xử lý hàng chờ.
- Có thể dùng nhiều máy POS song song ở nhiều quầy → cùng gọi chung Edge Function stateless, dễ scale ngang.

**Cấu hình cụ thể cho máy Datalogic QuickScan QW2500 (đã có sẵn):**

| Mục | Chi tiết |
|---|---|
| Loại imager | 2D (VGA 640x480) — đọc tốt QR, DataMatrix, PDF417 trên màn hình điện thoại |
| Chế độ kết nối khuyến nghị | **USB Keyboard (HID)** — mặc định của máy, cắm USB vào POS là nhận diện như 1 bàn phím, không cần driver riêng. Về hành vi, chế độ này tương đương "keyboard-wedge" (tự gõ chuỗi token + Enter vào ô input đang focus) |
| Lưu ý về "Keyboard Wedge" cổ điển | Interface Wedge kiểu PS/2 truyền thống trên dòng QuickScan 2500 chỉ áp dụng cho model QD2590; với QW2500 dùng đúng chế độ **USB Keyboard** mặc định là đủ, không cần chỉnh gì thêm |
| Chế độ đặt cố định | Bật **Motionix Presentation Mode** — máy tự nhận diện và quét khi user đưa điện thoại vào, không cần nhân viên bấm cò, phù hợp gắn trên giá đỡ tại quầy |
| Phản hồi quét | **Green Spot** — chấm sáng xanh xác nhận quét thành công ngay trên vật được quét, giúp user biết đã quét được trước khi app kịp xử lý kết quả |
| Công cụ cấu hình (nếu cần tùy biến) | Phần mềm **Datalogic Aladdin** — dùng để đổi ký tự kết thúc chuỗi, thêm prefix/suffix, hoặc chuyển sang chế độ interface khác nếu cần |
| Cách setup nhanh | 1) Cắm USB vào máy POS → mặc định đã ở chế độ USB Keyboard. 2) Trên web app kiosk, đặt 1 `<input>` luôn `autoFocus`, submit form khi nhận sự kiện Enter. 3) Bật Presentation Mode + gắn giá đỡ cố định. |

### 5.4. Tối ưu hiệu năng quét < 3s
- **Preload cache**: Edge Function `validate-scan` query trực tiếp Postgres với index `(user_id, date)` — thời gian truy vấn thường < 50ms nếu index tốt, không cần thêm tầng cache phức tạp.
- **Connection pooling**: dùng Supabase **Supavisor/PgBouncer** (transaction mode) để chịu tải nhiều kết nối đồng thời từ các máy POS mà không làm cạn connection Postgres.
- **Idempotency / chống race condition**: dùng **unique constraint** `(user_id, date)` trên `scan_logs` ở tầng database — Postgres tự chặn insert trùng ngay cả khi 2 request đến gần như đồng thời (an toàn hơn xử lý ở tầng ứng dụng).
- **Realtime cho Dashboard**, không cho luồng quét: dashboard admin subscribe `scan_logs` qua Supabase Realtime để cập nhật số liệu ngay lập tức, nhưng luồng quét chính vẫn dùng REST call trực tiếp (đơn giản, độ trễ thấp, dễ đảm bảo SLA 3s).
- **Nhiều máy POS song song**: mỗi máy độc lập gọi cùng 1 Edge Function stateless → dễ scale ngang khi đông.
- Test tải: giả lập 200-300 lượt quét/phút (tương đương giờ cao điểm) để đảm bảo P95 < 3s trước khi go-live.

---

## 6. DANH SÁCH MÀN HÌNH (SCREENS)

### A. App Quản trị (Admin)
1. **Đăng nhập**
2. **Dashboard tổng quan** — số liệu hôm nay: đã đăng ký / đã quét / còn lại, biểu đồ theo giờ, **cập nhật realtime** (Supabase Realtime subscribe `scan_logs`) kèm **thông báo đẩy (toast/notification)** mỗi khi có người quét thành công hoặc lỗi bất thường.
3. **Danh sách User có mặt** (từ `ListUserAtt`) — xem, lọc theo phòng ban, trạng thái.
4. **Danh sách đăng ký ăn hôm nay** (`registrations`) — lọc theo loại món, trạng thái quét.
5. **Quản lý mã QR** — giám sát token đang hoạt động, cấu hình thời gian sống (mặc định 5 phút).
6. **Quản lý thực đơn theo tuần** — tạo/sửa món cho 7 ngày (mặn, chay, đồ uống), upload ảnh món qua Supabase Storage.
7. **Đăng ký ăn hộ user** — chọn nhiều user, gán món (lẻ hoặc cả tuần).
8. **Quản lý máy POS** — danh sách thiết bị đang hoạt động, trạng thái kết nối (online/offline theo `pos_device_id`).
9. **Báo cáo / Lịch sử quét** (`scan_logs`) — lọc theo ngày, xuất Excel.
10. **Quản lý tài khoản người dùng** — tạo user, reset mật khẩu, phân quyền.

### B. Ứng dụng chạy trên máy POS (chế độ Kiosk)
- Giao diện **tối giản tối đa**: 1 vùng hiển thị kết quả lớn ở giữa, không có menu/điều hướng gây phân tâm.
- Trạng thái chờ: hiển thị "Đưa mã QR vào đầu đọc" + icon.
- Kết quả thành công: nền xanh, tên user, món ăn (chữ lớn), âm thanh beep.
- Kết quả lỗi: nền đỏ, lý do lỗi rõ ràng, âm thanh cảnh báo.
- Tự động quay lại trạng thái chờ sau 2-3 giây.

### C. App Người dùng (User)
1. **Đăng nhập** (ID + mật khẩu)
2. **Đặt lại mật khẩu** (đổi mật khẩu lần đầu / quên mật khẩu)
3. **Trang chủ** — thông tin cá nhân, mã QR lớn ở giữa (kèm đồng hồ đếm ngược 5 phút), trạng thái đăng ký hôm nay, món đã chọn.
4. **Đăng ký món ăn** — chọn nhanh hôm nay hoặc xem/chỉnh lịch cả tuần (thẻ 7 ngày, vuốt ngang).
5. **Lịch sử ăn** — các ngày đã quét ăn, món đã nhận.
6. **Hồ sơ cá nhân** — thông tin cơ bản, đổi mật khẩu.

### Bottom Navigation (Mobile — App User)
```
[ Trang chủ ]   [ Đăng ký món ]   [ Lịch sử ]   [ Cá nhân ]
```
- Icon rõ ràng (lucide-react), active state dùng màu chủ đạo `#1E22AA`, nền trắng, shadow nhẹ, cố định đáy màn hình, an toàn vùng home-indicator (safe-area-inset).

---

## 7. THIẾT KẾ UI/UX & MÀU SẮC

- **Màu chủ đạo**: `#1E22AA` (xanh tím đậm — chuyên nghiệp, tin cậy).
- **Bảng màu đề xuất**:
  - Primary: `#1E22AA`
  - Primary hover/dark: `#161A80`
  - Success: `#16A34A` (quét thành công)
  - Error: `#DC2626` (quét lỗi)
  - Warning: `#F59E0B` (sắp hết giờ QR)
  - Background: `#F8F9FC`, Card: `#FFFFFF`
- **Typography**: Inter/System font; màn hình POS dùng **cỡ chữ rất lớn** cho kết quả (đọc được từ xa 1-2m).
- **Nguyên tắc UI**: tối giản, thao tác chính luôn trong tầm ngón cái (bottom area) trên App User, 1 hành động chính rõ ràng mỗi màn hình, skeleton loading thay vì spinner khi tải danh sách dài.
- **Component library**: shadcn/ui (Card, Dialog, Tabs, Badge, Table, Toast cho thông báo lỗi/thành công realtime).

---

## 8. CHỨC NĂNG ĐĂNG NHẬP & BẢO MẬT

- Đăng nhập bằng **UserId + mật khẩu mặc định** (cấu hình được, vd = UserId hoặc 6 số cuối).
- Dùng **Supabase Auth** (custom hoặc email giả lập `userid@noidungnoibo.local`), quản lý session bằng JWT do Supabase phát hành.
- Bắt buộc đổi mật khẩu ở lần đăng nhập đầu (`is_first_login = true`).
- Màn hình **đặt lại mật khẩu**: user tự đổi (nhập mật khẩu cũ) hoặc admin reset về mặc định qua Supabase Admin API.
- Phân quyền theo `role` (`user`/`scanner`/`admin`) kết hợp **Row Level Security** ngay ở tầng database — an toàn hơn so với chỉ kiểm tra ở frontend.
- Rate limiting đăng nhập chống brute-force (Supabase Auth có sẵn cơ chế giới hạn, có thể bổ sung thêm ở Edge Function).

---

## 9. PWA & TỐI ƯU MOBILE

- Dùng `vite-plugin-pwa` — sinh `manifest.json`, service worker cache assets tĩnh, cho phép "Thêm vào màn hình chính".
- Offline fallback: hiển thị màn hình "Không có kết nối" thân thiện.
- Responsive: mobile-first cho App User; Admin Dashboard tối ưu cho desktop/tablet.
- **App POS không cần là PWA đầy đủ** — chạy trình duyệt ở chế độ kiosk (fullscreen, tự động phục hồi khi mất kết nối, tự reload nếu treo).

---

## 10. STACK CÔNG NGHỆ TỔNG HỢP (CẬP NHẬT)

| Thành phần | Công nghệ |
|---|---|
| Frontend | ReactJS + Vite + TailwindCSS + shadcn/ui |
| State/Data fetching | TanStack Query (React Query) + Zustand |
| QR Generate | `qrcode.react` |
| Quét QR | **Máy POS + đầu đọc QR/barcode (chế độ keyboard-wedge)** — không dùng camera phần mềm |
| PWA | `vite-plugin-pwa` |
| **Database** | **Supabase (PostgreSQL)** |
| **Realtime** | **Supabase Realtime** (subscribe thay đổi `scan_logs`, `registrations`) |
| **Storage (ảnh món ăn, avatar)** | **Supabase Storage** |
| **Auth** | **Supabase Auth** + Row Level Security (RLS) |
| **Backend logic** | **Supabase Edge Functions** (sinh/validate QR, đồng bộ SharePoint theo lịch) |
| Master data sync | Microsoft Graph API (đọc SharePoint List) gọi từ Scheduled Edge Function |
| Hosting Frontend | Vercel / Azure Static Web Apps |
| CI/CD | GitHub Actions |

---

## 11. LỘ TRÌNH TRIỂN KHAI (ROADMAP)

| Giai đoạn | Nội dung | Thời gian ước tính |
|---|---|---|
| **Phase 0** | Setup Supabase project (DB schema, RLS, Auth), kết nối SharePoint qua Graph API | 3-5 ngày |
| **Phase 1** | Auth (login, đổi/reset mật khẩu), đồng bộ `ListUserAtt` → bảng `users` | 5-7 ngày |
| **Phase 2** | Quản lý thực đơn tuần + màn hình đăng ký món (user & admin) + upload ảnh (Storage) | 7-10 ngày |
| **Phase 3** | Sinh mã QR + xây app POS (chế độ kiosk nhận input từ đầu đọc) + Edge Function validate-scan | 7-10 ngày |
| **Phase 4** | Dashboard realtime (Supabase Realtime), thông báo, báo cáo, xuất Excel | 5 ngày |
| **Phase 5** | Tối ưu performance (index, connection pooling, load test), hoàn thiện PWA, UI polish | 5-7 ngày |
| **Phase 6** | UAT nội bộ, test thực tế với máy POS + đầu đọc, đào tạo nhân viên, go-live | 3-5 ngày |

**Tổng ước tính**: ~6-8 tuần (1 team 2-3 dev fullstack).

---

## 12. RỦI RO & GIẢI PHÁP

| Rủi ro | Giải pháp |
|---|---|
| SharePoint bị throttle khi đồng bộ dữ liệu lớn | Đồng bộ batch (100-200 record/lần), chạy off-peak, dùng delta query của Graph API |
| Đầu đọc QR không đọc được màn hình điện thoại (độ sáng thấp, ám kính cường lực) | Chọn scanner 2D chất lượng tốt, tăng độ sáng QR/màn hình tự động khi mở app, test với nhiều dòng máy phổ biến trước khi mua hàng loạt |
| Mất kết nối mạng tại quầy giờ cao điểm | App POS cache tạm kết quả gần nhất, hiển thị cảnh báo mất mạng rõ ràng; cân nhắc lưu local queue và đồng bộ lại khi có mạng |
| User quên mã QR / hết pin điện thoại | Cho phép admin tra cứu thủ công theo `UserId` như phương án dự phòng tại quầy |
| Trùng lặp quét do 2 request gần như đồng thời | Unique constraint `(user_id, date)` ở tầng Postgres — database tự chặn, không phụ thuộc logic ứng dụng |
| Đổi giờ hệ thống ảnh hưởng token QR | Dùng `now()` của Postgres (server time) làm chuẩn, không dựa vào giờ client |

---

## 13. BƯỚC TIẾP THEO

Nếu anh/chị đồng ý với kiến trúc cập nhật trên, bước tiếp theo tôi có thể triển khai:
1. Scaffold project Frontend (React + Vite + Tailwind + shadcn/ui) với cấu trúc thư mục, routing, theme màu `#1E22AA`, cấu hình PWA.
2. Viết SQL schema chi tiết (bảng, index, RLS policy) để chạy trực tiếp trên Supabase.
3. Xây dựng Edge Function mẫu cho luồng sinh QR + `validate-scan` để demo performance.
4. Thiết kế giao diện app POS chế độ kiosk (nhận input từ đầu đọc, hiển thị kết quả lớn).

Cho tôi biết muốn bắt đầu từ phần nào trước.
