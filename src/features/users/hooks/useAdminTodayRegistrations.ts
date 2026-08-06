import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { format } from 'date-fns';

export interface TodayRegistration {
  reg_id: number;
  user_id: string;
  menu_id: number;
  created_at: string;
  // Joined
  users: { full_name: string; department: string } | null;
  menu_plans: { menu_name: string; menu_type: string } | null;
  // Computed sau khi merge với scan_logs
  has_scanned: boolean;
  scan_time: string | null;
}

/**
 * Lấy tất cả đăng ký ăn hôm nay + trạng thái đã quét QR chưa
 */
export function useAdminTodayRegistrations() {
  const today = format(new Date(), 'yyyy-MM-dd');

  return useQuery<TodayRegistration[]>({
    queryKey: ['adminTodayRegistrations', today],
    queryFn: async () => {
      // 1. Lấy toàn bộ đăng ký hôm nay kèm user và menu
      const { data: regs, error: regErr } = await supabase
        .from('registrations')
        .select(`
          reg_id,
          user_id,
          menu_id,
          created_at,
          users (full_name, department),
          menu_plans (menu_name, menu_type)
        `)
        .eq('date', today)
        .order('created_at', { ascending: true });

      if (regErr) throw new Error(regErr.message);

      // 2. Lấy danh sách user_id đã quét QR thành công hôm nay
      const { data: scans, error: scanErr } = await supabase
        .from('scan_logs')
        .select('user_id, scan_time')
        .eq('date', today)
        .eq('status', 'success')
        .order('scan_time', { ascending: false });

      if (scanErr) throw new Error(scanErr.message);

      // Tạo Map user_id -> scan_time để lookup O(1)
      const scanMap = new Map<string, string>();
      scans?.forEach(s => {
        if (!scanMap.has(s.user_id)) scanMap.set(s.user_id, s.scan_time);
      });

      // Merge: bổ sung has_scanned và scan_time
      return (regs || []).map(r => {
        const plans = r.menu_plans as any;
        const usrs = r.users as any;
        return {
          reg_id: r.reg_id,
          user_id: r.user_id,
          menu_id: r.menu_id,
          created_at: r.created_at,
          users: usrs ? { full_name: usrs.full_name, department: usrs.department } : null,
          menu_plans: plans
            ? {
                menu_name: Array.isArray(plans) ? plans[0]?.menu_name : plans.menu_name,
                menu_type: Array.isArray(plans) ? plans[0]?.menu_type : plans.menu_type,
              }
            : null,
          has_scanned: scanMap.has(r.user_id),
          scan_time: scanMap.get(r.user_id) ?? null,
        };
      });
    },
    staleTime: 30 * 1000,
    refetchInterval: 60 * 1000,
  });
}
