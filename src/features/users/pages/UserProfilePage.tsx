import { useAuth } from '@/features/auth/AuthContext';
import { supabase } from '@/lib/supabase';
import { useQuery } from '@tanstack/react-query';
import { format, startOfMonth, endOfMonth } from 'date-fns';
import { CalendarDays, Utensils, LogOut, ChevronRight, Star, TrendingUp } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { useState } from 'react';

export function UserProfilePage() {
  const { user, setUser } = useAuth() as any;
  const navigate = useNavigate();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const today = new Date();
  const monthStart = format(startOfMonth(today), 'yyyy-MM-dd');
  const monthEnd = format(endOfMonth(today), 'yyyy-MM-dd');

  // Đếm số bữa đã ăn trong tháng
  const { data: monthStats } = useQuery({
    queryKey: ['profile-stats', user?.user_id, monthStart],
    queryFn: async () => {
      const { count } = await supabase
        .from('scan_logs')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', user?.user_id)
        .eq('status', 'success')
        .gte('date', monthStart)
        .lte('date', monthEnd);
      return count ?? 0;
    },
    enabled: !!user?.user_id,
  });

  // Đếm tổng số bữa đã ăn
  const { data: totalStats } = useQuery({
    queryKey: ['profile-total', user?.user_id],
    queryFn: async () => {
      const { count } = await supabase
        .from('scan_logs')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', user?.user_id)
        .eq('status', 'success');
      return count ?? 0;
    },
    enabled: !!user?.user_id,
  });

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await supabase.auth.signOut();
      // AuthContext sẽ lắng nghe sự kiện SIGNED_OUT và tự clear user
      navigate('/login', { replace: true });
    } catch {
      toast.error('Có lỗi khi đăng xuất. Vui lòng thử lại.');
      setIsLoggingOut(false);
    }
  };

  const menuItems = [
    {
      label: 'Đăng ký thực đơn',
      icon: CalendarDays,
      onClick: () => navigate('/register-menu'),
      color: 'text-primary bg-primary/10',
    },
    {
      label: 'Lịch sử ăn uống',
      icon: Utensils,
      onClick: () => navigate('/history'),
      color: 'text-green-600 bg-green-100',
    },
  ];

  return (
    <div className="min-h-full bg-slate-50 pb-6">
      {/* Profile Hero */}
      <div className="relative bg-gradient-to-br from-primary via-blue-700 to-blue-800 pt-8 pb-8 px-5 overflow-hidden">
        <div className="absolute -top-10 -right-10 w-44 h-44 bg-white/10 rounded-full" />
        <div className="absolute -bottom-6 -left-6 w-32 h-32 bg-white/5 rounded-full" />
        <div className="relative flex flex-col items-center text-center gap-3">
          <div className="w-24 h-24 rounded-3xl bg-white/25 backdrop-blur-sm flex items-center justify-center text-white font-black text-4xl shadow-xl border-2 border-white/40">
            {user?.full_name?.charAt(0) || user?.user_id?.charAt(0)}
          </div>
          <div>
            <h1 className="text-white font-black text-2xl">{user?.full_name || 'Nhân viên'}</h1>
            <p className="text-blue-200 text-sm mt-0.5">Mã NV: {user?.user_id}</p>
            {user?.department && (
              <span className="inline-block mt-2 px-3 py-1 bg-white/20 text-white text-xs rounded-full backdrop-blur-sm">
                {user.department}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Stats cards */}
      <div className="px-4 pt-4 mb-4">
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-white rounded-2xl p-4 shadow-md border border-slate-100 text-center">
            <div className="flex justify-center mb-2">
              <div className="p-2 bg-primary/10 rounded-xl">
                <TrendingUp size={18} className="text-primary" />
              </div>
            </div>
            <p className="text-3xl font-black text-primary">{monthStats ?? '—'}</p>
            <p className="text-xs text-slate-400 mt-0.5">Bữa trong tháng</p>
          </div>
          <div className="bg-white rounded-2xl p-4 shadow-md border border-slate-100 text-center">
            <div className="flex justify-center mb-2">
              <div className="p-2 bg-green-100 rounded-xl">
                <Star size={18} className="text-green-600" />
              </div>
            </div>
            <p className="text-3xl font-black text-green-600">{totalStats ?? '—'}</p>
            <p className="text-xs text-slate-400 mt-0.5">Tổng bữa đã ăn</p>
          </div>
        </div>
      </div>

      {/* Info */}
      <div className="px-4 space-y-3 mb-4">
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden divide-y divide-slate-50">
          {menuItems.map((item) => (
            <button
              key={item.label}
              onClick={item.onClick}
              className="w-full flex items-center gap-4 px-4 py-3.5 hover:bg-slate-50 active:bg-slate-100 transition-colors text-left"
            >
              <div className={`p-2 rounded-xl ${item.color}`}>
                <item.icon size={18} />
              </div>
              <span className="flex-1 text-sm font-medium text-slate-800">{item.label}</span>
              <ChevronRight size={16} className="text-slate-300" />
            </button>
          ))}
        </div>
      </div>

      {/* Thông tin tài khoản */}
      <div className="px-4 mb-4">
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-4 space-y-3">
          <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Thông tin tài khoản</p>
          <div className="space-y-2">
            {[
              { label: 'Họ và tên', value: user?.full_name },
              { label: 'Mã nhân viên', value: user?.user_id },
              { label: 'Phòng ban', value: user?.department || 'Chưa cập nhật' },
              { label: 'Vai trò', value: user?.role === 'admin' ? 'Quản trị viên' : user?.role === 'scanner' ? 'Nhân viên quầy' : 'Nhân viên' },
            ].map((row) => (
              <div key={row.label} className="flex justify-between items-center py-1">
                <span className="text-sm text-slate-400">{row.label}</span>
                <span className="text-sm font-semibold text-slate-700">{row.value || '—'}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Logout */}
      <div className="px-4">
        <Button
          variant="destructive"
          className="w-full h-12 rounded-2xl font-bold shadow-sm"
          onClick={handleLogout}
          disabled={isLoggingOut}
        >
          <LogOut size={18} className="mr-2" />
          {isLoggingOut ? 'Đang đăng xuất...' : 'Đăng xuất'}
        </Button>
      </div>
    </div>
  );
}
