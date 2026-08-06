import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { format } from 'date-fns';

export interface UserPresentRecord {
  user_id: string;
  full_name: string;
  department: string;
  status: 'active' | 'inactive';
  role: string;
  // Từ bảng registrations (hôm nay)
  registration: {
    reg_id: number;
    menu_id: number;
    menu_name: string;
    menu_type: string;
  } | null;
  // Từ bảng scan_logs (hôm nay)
  scan: {
    scan_id: number;
    scan_time: string;
    status: string;
  } | null;
}

/**
 * Lấy toàn bộ user active + trạng thái đăng ký và quét QR hôm nay.
 * Dùng cho trang "User có mặt" của admin.
 */
export function useUsersPresent() {
  const today = format(new Date(), 'yyyy-MM-dd');

  return useQuery<UserPresentRecord[]>({
    queryKey: ['usersPresent', today],
    queryFn: async () => {
      // 1. Lấy tất cả user active
      const { data: users, error: userErr } = await supabase
        .from('users')
        .select('user_id, full_name, department, status, role')
        .eq('status', 'active')
        .order('full_name', { ascending: true });

      if (userErr) throw new Error(userErr.message);

      // 2. Lấy đăng ký hôm nay (kèm tên món)
      const { data: regs, error: regErr } = await supabase
        .from('registrations')
        .select('reg_id, user_id, menu_id, menu_plans(menu_name, menu_type)')
        .eq('date', today);

      if (regErr) throw new Error(regErr.message);

      // 3. Lấy scan_logs hôm nay (chỉ lấy 1 record mới nhất mỗi user)
      const { data: scans, error: scanErr } = await supabase
        .from('scan_logs')
        .select('scan_id, user_id, scan_time, status')
        .eq('date', today)
        .eq('status', 'success')
        .order('scan_time', { ascending: false });

      if (scanErr) throw new Error(scanErr.message);

      // Tạo map để lookup nhanh O(1)
      const regMap = new Map<string, any>();
      regs?.forEach(r => {
        const plans = r.menu_plans as any;
        regMap.set(r.user_id, {
          reg_id: r.reg_id,
          menu_id: r.menu_id,
          menu_name: Array.isArray(plans) ? plans[0]?.menu_name : plans?.menu_name,
          menu_type: Array.isArray(plans) ? plans[0]?.menu_type : plans?.menu_type,
        });
      });

      const scanMap = new Map<string, any>();
      scans?.forEach(s => {
        // Chỉ giữ lần quét đầu tiên (mới nhất) theo order đã sort
        if (!scanMap.has(s.user_id)) {
          scanMap.set(s.user_id, {
            scan_id: s.scan_id,
            scan_time: s.scan_time,
            status: s.status,
          });
        }
      });

      // Kết hợp dữ liệu
      return (users || []).map(u => ({
        user_id: u.user_id,
        full_name: u.full_name,
        department: u.department,
        status: u.status,
        role: u.role,
        registration: regMap.get(u.user_id) ?? null,
        scan: scanMap.get(u.user_id) ?? null,
      }));
    },
    staleTime: 30 * 1000, // Refresh mỗi 30s
    refetchInterval: 60 * 1000, // Auto poll mỗi 60s
  });
}
