import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { format } from 'date-fns';

export function useDashboardData() {
  const today = format(new Date(), 'yyyy-MM-dd');

  const statsQuery = useQuery({
    queryKey: ['dashboardStats', today],
    queryFn: async () => {
      const { count: regCount, error: regErr } = await supabase
        .from('registrations')
        .select('*', { count: 'exact', head: true })
        .eq('date', today);
      if (regErr) throw new Error(regErr.message);

      const { count: scanCount, error: scanErr } = await supabase
        .from('scan_logs')
        .select('*', { count: 'exact', head: true })
        .eq('date', today)
        .eq('status', 'success');
      if (scanErr) throw new Error(scanErr.message);

      return {
        totalRegistered: regCount || 0,
        totalScanned: scanCount || 0,
        remaining: Math.max(0, (regCount || 0) - (scanCount || 0))
      };
    },
    staleTime: 60 * 1000,
  });

  // Kiểu dữ liệu scan log sau khi join users và gắn thêm menu_plans thủ công
  type ScanLogRow = {
    scan_id: number;
    scan_time: string;
    status: string;
    user_id: string;
    menu_id: number | null;
    pos_device_id: string | null;
    users: { full_name: string; department: string | null } | null;
    menu_plans: { menu_name: string; menu_type: string } | null;
  };

  const recentScansQuery = useQuery({
    queryKey: ['recentScans', today],
    queryFn: async (): Promise<ScanLogRow[]> => {
      // Bước 1: Fetch scan_logs + join users (có FK thực sự)
      // menu_plans không có FK trong schema nên phải join thủ công
      const { data: logsRaw, error: logsErr } = await supabase
        .from('scan_logs')
        .select(`
          scan_id,
          scan_time,
          status,
          user_id,
          menu_id,
          pos_device_id,
          users (full_name, department)
        `)
        .eq('date', today)
        .order('scan_time', { ascending: false })
        .limit(20);

      if (logsErr) throw new Error(logsErr.message);
      if (!logsRaw || logsRaw.length === 0) return [];

      // Bước 2: Lấy danh sách menu_id duy nhất (loại bỏ null)
      const menuIds = [...new Set(
        logsRaw.map((l) => l.menu_id).filter((id): id is number => id !== null)
      )];

      // Bước 3: Fetch menu_plans theo danh sách menu_id (1 query thay vì N)
      let menuMap: Record<number, { menu_name: string; menu_type: string }> = {};
      if (menuIds.length > 0) {
        const { data: menus, error: menuErr } = await supabase
          .from('menu_plans')
          .select('menu_id, menu_name, menu_type')
          .in('menu_id', menuIds);

        if (menuErr) throw new Error(menuErr.message);

        // Tạo map để tra cứu O(1)
        menuMap = Object.fromEntries(
          (menus ?? []).map((m) => [m.menu_id, { menu_name: m.menu_name, menu_type: m.menu_type }])
        );
      }

      // Bước 4: Merge menu_plans vào từng scan log
      return (logsRaw as unknown as ScanLogRow[]).map((log) => ({
        ...log,
        menu_plans: log.menu_id !== null ? (menuMap[log.menu_id] ?? null) : null,
      }));
    },
    staleTime: 60 * 1000,
  });


  const hourlyStatsQuery = useQuery({
    queryKey: ['hourlyStats', today],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('scan_logs')
        .select('scan_time')
        .eq('date', today)
        .eq('status', 'success');

      if (error) throw new Error(error.message);

      const hourCounts: Record<string, number> = {};
      for (let i = 9; i <= 14; i++) {
        hourCounts[`${i}:00`] = 0;
      }
      for (let i = 17; i <= 20; i++) {
        hourCounts[`${i}:00`] = 0;
      }

      data.forEach(scan => {
        const hour = new Date(scan.scan_time).getHours();
        const key = `${hour}:00`;
        if (hourCounts[key] !== undefined) {
          hourCounts[key] += 1;
        } else {
          hourCounts[key] = 1;
        }
      });

      return Object.entries(hourCounts)
        .map(([hour, count]) => ({ hour, count }))
        .sort((a, b) => parseInt(a.hour) - parseInt(b.hour));
    },
    staleTime: 60 * 1000,
  });

  return { statsQuery, recentScansQuery, hourlyStatsQuery };
}
