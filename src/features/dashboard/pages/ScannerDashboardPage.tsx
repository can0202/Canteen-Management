import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/features/auth/AuthContext';
import { useDashboardData } from '../hooks/useDashboardData';
import { useRealtimeScanLogs } from '../hooks/useRealtimeScanLogs';
import {
  ScanLine, Users, CheckCircle2, Clock,
  LogOut, Monitor, CheckCircle, AlertTriangle,
  XCircle, AlertCircle, MinusCircle, Activity,
  Utensils,
} from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { format } from 'date-fns';
import { vi } from 'date-fns/locale';

// ─── StatusChip — cùng style với AdminDashboardPage ──────────────────────────
function StatusChip({ status }: { status: string }) {
  switch (status) {
    case 'success':
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
          <CheckCircle size={10} /> Thành công
        </span>
      );
    case 'duplicate':
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700">
          <AlertTriangle size={10} /> Trùng lặp
        </span>
      );
    case 'not_registered':
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 border border-slate-200 px-2.5 py-0.5 text-[11px] font-semibold text-slate-500">
          <MinusCircle size={10} /> Chưa đăng ký
        </span>
      );
    case 'expired_qr':
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-orange-50 border border-orange-200 px-2.5 py-0.5 text-[11px] font-semibold text-orange-700">
          <AlertCircle size={10} /> QR hết hạn
        </span>
      );
    case 'inactive':
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-red-50 border border-red-200 px-2.5 py-0.5 text-[11px] font-semibold text-red-700">
          <XCircle size={10} /> Tài khoản khoá
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-red-50 border border-red-200 px-2.5 py-0.5 text-[11px] font-semibold text-red-700">
          <XCircle size={10} /> {status}
        </span>
      );
  }
}

// ─── MenuTypeChip ─────────────────────────────────────────────────────────────
function MenuTypeChip({ menuType }: { menuType: string }) {
  switch (menuType) {
    case 'man':
      return (
        <span className="inline-flex items-center rounded-full bg-orange-50 border border-orange-200 px-2 py-0.5 text-[10px] font-semibold text-orange-700">
          Mặn
        </span>
      );
    case 'chay':
      return (
        <span className="inline-flex items-center rounded-full bg-green-50 border border-green-200 px-2 py-0.5 text-[10px] font-semibold text-green-700">
          Chay
        </span>
      );
    case 'douong':
      return (
        <span className="inline-flex items-center rounded-full bg-blue-50 border border-blue-200 px-2 py-0.5 text-[10px] font-semibold text-blue-700">
          Đồ uống
        </span>
      );
    default:
      return null;
  }
}

// ─── StatCard — gradient style giống AdminDashboardPage ──────────────────────
interface StatCardProps {
  label: string;
  value: number | string;
  icon: React.ElementType;
  gradient: string;
  sub?: string;
}
function StatCard({ label, value, icon: Icon, gradient, sub }: StatCardProps) {
  return (
    <div className={`relative overflow-hidden rounded-2xl p-6 ${gradient} shadow-lg text-white`}>
      {/* Background decoration */}
      <div className="absolute -right-6 -top-6 h-28 w-28 rounded-full bg-white/10" />
      <div className="absolute -right-2 -bottom-8 h-20 w-20 rounded-full bg-white/5" />
      <div className="relative flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-white/70">{label}</p>
          <p className="mt-2 text-4xl font-black tracking-tight">{value}</p>
          {sub && <p className="mt-1 text-xs text-white/60">{sub}</p>}
        </div>
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/20">
          <Icon size={22} />
        </div>
      </div>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export function ScannerDashboardPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { statsQuery, recentScansQuery } = useDashboardData();

  // Kích hoạt realtime cập nhật khi có lượt quét mới
  useRealtimeScanLogs();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const todayStr = format(new Date(), 'EEEE, dd/MM/yyyy', { locale: vi });

  // Avatar initials từ tên
  const avatarInitial = (user?.full_name || user?.user_id || 'S')
    .split(' ')
    .slice(-1)[0]?.[0]
    ?.toUpperCase() || 'S';

  return (
    <div className="min-h-screen bg-slate-50">

      {/* ── Topbar — giống AdminLayout header ── */}
      <header className="sticky top-0 z-10 flex h-16 items-center gap-4 border-b border-slate-200/80 bg-white/80 backdrop-blur-md px-4 lg:px-6 shadow-sm">
        {/* Logo + breadcrumb */}
        <div className="relative z-10">
          <div className="flex items-center gap-3 font-bold text-2xl tracking-tight text-primary">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 ">
              <Utensils size={24} className="text-primary" />
            </div>
            FGL Canteen
          </div>
        </div>

        <div className="ml-auto flex items-center gap-3">

          {/* Avatar + tên */}
          <div className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary text-white text-xs font-bold shrink-0">
              {avatarInitial}
            </div>
            <span className="hidden sm:block text-sm font-medium text-slate-700 max-w-[120px] truncate">
              {user?.full_name || user?.user_id}
            </span>
          </div>

          {/* Nút đăng xuất */}
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-slate-500 hover:bg-red-50 hover:text-red-600 border border-slate-200 transition-all cursor-pointer"
          >
            <LogOut size={15} />
            <span className="hidden sm:inline">Đăng xuất</span>
          </button>
        </div>
      </header>

      {/* ── Main Content ── */}
      <main className="max-w-6xl mx-auto px-4 py-6 space-y-6">

        {/* Page title + ngày */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-2xl font-black text-slate-800">Dashboard Vận hành</h1>
            <p className="text-sm text-slate-500 mt-0.5 capitalize">{todayStr}</p>
          </div>
          <button
            onClick={() => navigate('/pos')}
            className="flex items-center gap-2.5 self-start sm:self-auto bg-gradient-to-r from-primary to-[#2D32C8] text-white font-bold px-5 py-2.5 rounded-xl shadow-lg shadow-primary/30 hover:shadow-primary/50 hover:-translate-y-0.5 transition-all duration-200 text-sm"
          >
            <Monitor size={17} />
            Mở màn hình quét
          </button>
        </div>

        {/* ── Stat Cards — gradient giống Admin ── */}
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <StatCard
            label="Tổng đăng ký"
            value={statsQuery.isLoading ? '—' : (statsQuery.data?.totalRegistered ?? 0)}
            icon={Users}
            gradient="bg-gradient-to-br from-[#1E22AA] to-[#2D32C8]"
            sub="hôm nay"
          />
          <StatCard
            label="Đã ăn"
            value={statsQuery.isLoading ? '—' : (statsQuery.data?.totalScanned ?? 0)}
            icon={CheckCircle2}
            gradient="bg-gradient-to-br from-emerald-500 to-teal-600"
            sub="lượt quét thành công"
          />
          <StatCard
            label="Còn lại chưa ăn"
            value={statsQuery.isLoading ? '—' : (statsQuery.data?.remaining ?? 0)}
            icon={Clock}
            gradient="bg-gradient-to-br from-amber-400 to-orange-500"
            sub="chưa quét QR"
          />
        </section>

        {/* ── Bảng lịch sử quét gần nhất ── */}
        <section className="rounded-2xl bg-white border border-slate-100 shadow-sm overflow-hidden">
          {/* Table header */}
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
            <div>
              <p className="font-bold text-slate-800">Lịch sử quét gần nhất</p>
              <p className="text-xs text-slate-400 mt-0.5">20 lượt gần nhất trong ngày</p>
            </div>
            <span className="flex items-center gap-1.5">
              {recentScansQuery.isFetching ? (
                <span className="text-xs text-slate-400 animate-pulse flex items-center gap-1">
                  <Activity size={12} className="animate-spin" />
                  Đang cập nhật...
                </span>
              ) : (
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                </span>
              )}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-[11px] text-slate-400 uppercase tracking-wide bg-slate-50/70 border-b border-slate-100">
                <tr>
                  <th className="px-5 py-3 font-semibold">Thời gian</th>
                  <th className="px-5 py-3 font-semibold">Nhân viên</th>
                  <th className="px-5 py-3 font-semibold hidden md:table-cell">Mã NV</th>
                  <th className="px-5 py-3 font-semibold hidden lg:table-cell">Phòng ban</th>
                  <th className="px-5 py-3 font-semibold">Suất ăn</th>
                  <th className="px-5 py-3 font-semibold">Trạng thái</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {recentScansQuery.isLoading ? (
                  // Skeleton rows khi đang tải
                  Array.from({ length: 5 }).map((_, i) => (
                    <tr key={i}>
                      <td className="px-5 py-3.5"><Skeleton className="h-4 w-14" /></td>
                      <td className="px-5 py-3.5"><Skeleton className="h-4 w-28" /></td>
                      <td className="px-5 py-3.5 hidden md:table-cell"><Skeleton className="h-4 w-16" /></td>
                      <td className="px-5 py-3.5 hidden lg:table-cell"><Skeleton className="h-4 w-20" /></td>
                      <td className="px-5 py-3.5"><Skeleton className="h-4 w-20" /></td>
                      <td className="px-5 py-3.5"><Skeleton className="h-5 w-24 rounded-full" /></td>
                    </tr>
                  ))
                ) : !recentScansQuery.data || recentScansQuery.data.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-12 text-center text-slate-400">
                      <ScanLine size={32} className="mx-auto mb-2 opacity-25" />
                      <p className="text-sm">Chưa có lượt quét nào hôm nay.</p>
                    </td>
                  </tr>
                ) : (
                  recentScansQuery.data.map((log) => (
                    <tr key={log.scan_id} className="hover:bg-slate-50/60 transition-colors">
                      {/* Thời gian */}
                      <td className="px-5 py-3.5 font-mono text-xs text-slate-400 whitespace-nowrap">
                        {format(new Date(log.scan_time), 'HH:mm:ss')}
                      </td>

                      {/* Tên nhân viên + avatar initials */}
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-2.5">
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-xs font-bold text-primary">
                            {(log.users?.full_name || log.user_id || 'U')
                              .split(' ')
                              .slice(-1)[0]?.[0]
                              ?.toUpperCase() || 'U'}
                          </div>
                          <span className="font-semibold text-slate-800 truncate max-w-[130px]">
                            {log.users?.full_name ?? (
                              <span className="text-slate-400 font-normal italic">—</span>
                            )}
                          </span>
                        </div>
                      </td>

                      {/* Mã NV */}
                      <td className="px-5 py-3.5 hidden md:table-cell">
                        <span className="font-mono text-xs text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md">
                          {log.user_id}
                        </span>
                      </td>

                      {/* Phòng ban */}
                      <td className="px-5 py-3.5 text-slate-500 text-xs hidden lg:table-cell">
                        {log.users?.department ?? '—'}
                      </td>

                      {/* Suất ăn (join menu_plans) */}
                      <td className="px-5 py-3.5">
                        {log.menu_plans ? (
                          <div className="flex flex-col gap-0.5">
                            <span className="text-slate-700 font-medium text-xs leading-tight line-clamp-1">
                              {log.menu_plans.menu_name}
                            </span>
                            <MenuTypeChip menuType={log.menu_plans.menu_type} />
                          </div>
                        ) : (
                          <span className="text-slate-400 text-xs italic">—</span>
                        )}
                      </td>

                      {/* Trạng thái */}
                      <td className="px-5 py-3.5 w-fit">
                        <StatusChip status={log.status} />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Table footer */}
          {recentScansQuery.data && recentScansQuery.data.length > 0 && (
            <div className="px-5 py-3 border-t border-slate-100 bg-slate-50/50">
              <p className="text-xs text-slate-400 text-center">
                Hiển thị {recentScansQuery.data.length} lượt quét gần nhất · Cập nhật tự động
              </p>
            </div>
          )}
        </section>

      </main>
    </div>
  );
}
