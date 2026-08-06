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

## TÓM TẮT NGHIỆP VỤ (đọc trước khi code bất kỳ tính năng nào)
- Tài liệu đầy đủ: docs/ke-hoach-he-thong-quan-ly-nha-an.md — luôn đọc file này 
  trước khi làm các task liên quan QR, đăng ký món, quét POS, dashboard.
- Luồng chính: user đăng ký món trước 1 ngày -> hệ thống sinh QR (reset 5 phút) 
  -> quét bằng máy POS (chế độ USB-Keyboard) -> ghi scan_logs -> dashboard realtime.
- 3 role: user / scanner / admin.