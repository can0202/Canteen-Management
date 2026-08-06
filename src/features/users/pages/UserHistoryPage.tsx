import { useAuth } from '@/features/auth/AuthContext';
import { supabase } from '@/lib/supabase';
import { useQuery } from '@tanstack/react-query';
import { format, startOfMonth } from 'date-fns';
import { vi } from 'date-fns/locale';
import { CheckCircle2, XCircle, Clock, Utensils } from 'lucide-react';

interface ScanLog {
  scan_id: number;
  date: string;
  scan_time: string;
  status: string;
  menu_id: number | null;
  menu_plans: { menu_name: string; menu_type: string } | null;
}

function StatusBadge({ status }: { status: string }) {
  if (status === 'success') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-green-700 bg-green-100 px-2.5 py-1 rounded-full">
        <CheckCircle2 size={11} /> Đã ăn
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-xs font-medium text-red-700 bg-red-100 px-2.5 py-1 rounded-full">
      <XCircle size={11} /> Thất bại
    </span>
  );
}

export function UserHistoryPage() {
  const { user } = useAuth();
  const monthStart = format(startOfMonth(new Date()), 'yyyy-MM-dd');

  const { data: logs, isLoading } = useQuery<ScanLog[]>({
    queryKey: ['history-logs', user?.user_id],
    queryFn: async () => {
      // 1. Lấy danh sách logs
      const { data: logData, error: logError } = await supabase
        .from('scan_logs')
        .select('scan_id, date, scan_time, status, menu_id')
        .eq('user_id', user!.user_id)
        .gte('date', monthStart)
        .order('scan_time', { ascending: false })
        .limit(60);

      if (logError) throw logError;
      if (!logData || logData.length === 0) return [];

      // 2. Lấy danh sách menu_plans liên quan
      const menuIds = Array.from(new Set(logData.map(log => log.menu_id).filter(Boolean)));
      let menusMap: Record<number, any> = {};

      if (menuIds.length > 0) {
        const { data: menuData, error: menuError } = await supabase
          .from('menu_plans')
          .select('menu_id, menu_name, menu_type')
          .in('menu_id', menuIds);

        if (!menuError && menuData) {
          menusMap = menuData.reduce((acc, menu) => {
            acc[menu.menu_id] = { menu_name: menu.menu_name, menu_type: menu.menu_type };
            return acc;
          }, {} as Record<number, any>);
        }
      }

      // 3. Map dữ liệu lại với nhau
      return logData.map(log => ({
        ...log,
        menu_plans: log.menu_id ? menusMap[log.menu_id] : null
      })) as ScanLog[];
    },
    enabled: !!user?.user_id,
  });

  const groupByDate = (logs: ScanLog[]) => {
    return logs.reduce((acc, log) => {
      const date = log.date;
      if (!acc[date]) acc[date] = [];
      acc[date].push(log);
      return acc;
    }, {} as Record<string, ScanLog[]>);
  };

  const grouped = logs ? groupByDate(logs) : {};
  const sortedDates = Object.keys(grouped).sort((a, b) => b.localeCompare(a));

  const getMenuTypeLabel = (type: string) => {
    if (type === 'man') return 'Mặn';
    if (type === 'chay') return 'Chay';
    return 'Uống';
  };

  const getMenuTypeColor = (type: string) => {
    if (type === 'man') return 'text-orange-600 bg-orange-100';
    if (type === 'chay') return 'text-green-600 bg-green-100';
    return 'text-blue-600 bg-blue-100';
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-4">
        <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
        <p className="text-sm text-slate-400">Đang tải lịch sử...</p>
      </div>
    );
  }

  return (
    <div className="min-h-full bg-slate-50">
      {/* Header hero nhỏ */}
      <div className="bg-gradient-to-r from-primary to-blue-700 px-5 pt-6 pb-5">
        <h1 className="text-white font-black text-xl">Lịch sử ăn uống</h1>
        <p className="text-blue-200 text-xs mt-1">
          Tháng {format(new Date(), 'MM/yyyy')} — {logs?.length ?? 0} lượt quét
        </p>
      </div>

      <div className="px-4 pt-4 space-y-4 pb-6">
        {sortedDates.length === 0 ? (
          <div className="bg-white rounded-2xl shadow-sm border border-slate-100 flex flex-col items-center justify-center py-16 gap-3">
            <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center">
              <Utensils size={28} className="text-slate-300" />
            </div>
            <p className="text-sm font-semibold text-slate-500">Chưa có lịch sử ăn</p>
            <p className="text-xs text-slate-400">Bữa ăn của bạn sẽ hiển thị ở đây</p>
          </div>
        ) : (
          sortedDates.map((date) => (
            <div key={date} className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
              {/* Date header */}
              <div className="px-4 py-3 bg-slate-50 border-b border-slate-100 flex items-center gap-2">
                <div className="p-1.5 bg-primary/10 rounded-lg">
                  <Clock size={13} className="text-primary" />
                </div>
                <p className="text-sm font-bold text-slate-700 capitalize">
                  {format(new Date(date), 'EEEE, dd/MM/yyyy', { locale: vi })}
                </p>
              </div>

              {/* Logs */}
              <div className="divide-y divide-slate-50">
                {grouped[date].map((log) => (
                  <div key={log.scan_id} className="flex items-center gap-3 px-4 py-3">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-xs font-bold shrink-0 ${log.menu_plans ? getMenuTypeColor(log.menu_plans.menu_type) : 'text-slate-400 bg-slate-100'}`}>
                      {log.menu_plans ? getMenuTypeLabel(log.menu_plans.menu_type) : '?'}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-slate-800 truncate">
                        {log.menu_plans?.menu_name ?? 'Không rõ món'}
                      </p>
                      <p className="text-xs text-slate-400 mt-0.5">
                        {format(new Date(log.scan_time), 'HH:mm:ss')}
                      </p>
                    </div>
                    <StatusBadge status={log.status} />
                  </div>
                ))}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
