import { useDashboardData } from '../hooks/useDashboardData';
import { useRealtimeScanLogs } from '../hooks/useRealtimeScanLogs';
import { format } from 'date-fns';
import { vi } from 'date-fns/locale';
import {
  Users, CheckCircle2, Clock, TrendingUp,
  Utensils, Activity, ArrowUpRight
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Cell
} from 'recharts';

// ─── Badge trạng thái ────────────────────────────────────────────────────────
function StatusChip({ status }: { status: string }) {
  if (status === 'success')
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
        <CheckCircle2 size={10} /> Thành công
      </span>
    );
  if (status === 'duplicate')
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700">
        Trùng lặp
      </span>
    );
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-red-50 border border-red-200 px-2.5 py-0.5 text-[11px] font-semibold text-red-700">
      Lỗi
    </span>
  );
}

// ─── Stat Card ────────────────────────────────────────────────────────────────
interface StatCardProps {
  label: string;
  value: number | string;
  icon: React.ElementType;
  gradient: string;
  iconBg: string;
  sub?: string;
}
function StatCard({ label, value, icon: Icon, gradient, iconBg, sub }: StatCardProps) {
  return (
    <div className={`relative overflow-hidden rounded-2xl p-6 ${gradient} shadow-lg text-white`}>
      {/* Background decoration */}
      <div className="absolute -right-6 -top-6 h-28 w-28 rounded-full bg-white/10" />
      <div className="absolute -right-2 -bottom-8 h-20 w-20 rounded-full bg-white/5" />

      <div className="relative flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-white/70">{label}</p>
          <p className="mt-2 text-4xl font-black tracking-tight">{value}</p>
          {sub && (
            <p className="mt-1 text-xs text-white/60">{sub}</p>
          )}
        </div>
        <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${iconBg}`}>
          <Icon size={22} />
        </div>
      </div>
    </div>
  );
}

// ─── Custom Tooltip cho biểu đồ ──────────────────────────────────────────────
function CustomTooltip({ active, payload, label }: any) {
  if (active && payload && payload.length) {
    return (
      <div className="rounded-xl bg-white shadow-xl border border-slate-100 px-4 py-3">
        <p className="text-xs font-semibold text-slate-500 mb-1">Giờ {label}</p>
        <p className="text-lg font-black text-primary">{payload[0].value}</p>
        <p className="text-xs text-slate-400">lượt quét</p>
      </div>
    );
  }
  return null;
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export function AdminDashboardPage() {
  useRealtimeScanLogs();
  const { statsQuery, recentScansQuery, hourlyStatsQuery } = useDashboardData();

  const stats = statsQuery.data;
  const recentScans = recentScansQuery.data || [];
  const hourlyData = hourlyStatsQuery.data || [];

  const todayStr = format(new Date(), 'EEEE, dd/MM/yyyy', { locale: vi });

  // Tính tỉ lệ đã ăn
  const eatRate = stats?.totalRegistered
    ? Math.round(((stats.totalScanned || 0) / stats.totalRegistered) * 100)
    : 0;

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-8">
      {/* ── Page Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black text-slate-800">Dashboard</h1>
          <p className="text-sm text-slate-500 mt-0.5 capitalize">{todayStr}</p>
        </div>
        <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 shadow-sm text-sm font-medium text-slate-600">
          <Activity size={15} className="text-primary" />
          Cập nhật realtime
        </div>
      </div>

      {/* ── Stat Cards ── */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          label="Tổng đăng ký"
          value={statsQuery.isLoading ? '—' : (stats?.totalRegistered ?? 0)}
          icon={Users}
          gradient="bg-gradient-to-br from-[#1E22AA] to-[#2D32C8]"
          iconBg="bg-white/20"
          sub="hôm nay"
        />
        <StatCard
          label="Đã ăn"
          value={statsQuery.isLoading ? '—' : (stats?.totalScanned ?? 0)}
          icon={CheckCircle2}
          gradient="bg-gradient-to-br from-emerald-500 to-teal-600"
          iconBg="bg-white/20"
          sub={`${eatRate}% tỉ lệ ăn`}
        />
        <StatCard
          label="Còn lại chưa ăn"
          value={statsQuery.isLoading ? '—' : (stats?.remaining ?? 0)}
          icon={Clock}
          gradient="bg-gradient-to-br from-amber-400 to-orange-500"
          iconBg="bg-white/20"
          sub="chưa quét QR"
        />
      </div>

      {/* ── Progress bar tỉ lệ ── */}
      {!statsQuery.isLoading && stats && (
        <div className="rounded-2xl bg-white border border-slate-100 shadow-sm p-5">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <TrendingUp size={16} className="text-primary" />
              <span className="text-sm font-semibold text-slate-700">Tiến độ bữa ăn hôm nay</span>
            </div>
            <span className="text-sm font-black text-primary">{eatRate}%</span>
          </div>
          <div className="h-3 w-full rounded-full bg-slate-100 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-primary to-blue-400 transition-all duration-700"
              style={{ width: `${eatRate}%` }}
            />
          </div>
          <div className="flex justify-between mt-2 text-xs text-slate-400">
            <span>{stats.totalScanned} đã ăn</span>
            <span>{stats.totalRegistered} tổng đăng ký</span>
          </div>
        </div>
      )}

      {/* ── Charts + Recent Scans ── */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        {/* Biểu đồ - 3/5 */}
        <div className="lg:col-span-3 rounded-2xl bg-white border border-slate-100 shadow-sm p-5">
          <div className="flex items-center justify-between mb-5">
            <div>
              <p className="font-bold text-slate-800">Lượt quét theo giờ</p>
              <p className="text-xs text-slate-400 mt-0.5">Biểu đồ trong ngày</p>
            </div>
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary/10">
              <Activity size={15} className="text-primary" />
            </div>
          </div>

          {hourlyStatsQuery.isLoading ? (
            <div className="h-[260px] flex flex-col items-center justify-center gap-3">
              <div className="w-8 h-8 border-3 border-primary border-t-transparent rounded-full animate-spin" />
              <p className="text-xs text-slate-400">Đang tải dữ liệu...</p>
            </div>
          ) : hourlyData.length === 0 ? (
            <div className="h-[260px] flex flex-col items-center justify-center gap-3">
              <div className="w-14 h-14 rounded-2xl bg-slate-100 flex items-center justify-center">
                <Utensils size={24} className="text-slate-300" />
              </div>
              <p className="text-sm text-slate-400">Chưa có lượt quét nào</p>
            </div>
          ) : (
            <div className="h-[260px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={hourlyData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis
                    dataKey="hour"
                    tick={{ fontSize: 11, fill: '#94a3b8' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 11, fill: '#94a3b8' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(30,34,170,0.04)', radius: 8 }} />
                  <Bar dataKey="count" name="Lượt quét" radius={[6, 6, 0, 0]} maxBarSize={40}>
                    {hourlyData.map((entry, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={entry.count > 0 ? '#1E22AA' : '#e2e8f0'}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Recent scans - 2/5 */}
        <div className="lg:col-span-2 rounded-2xl bg-white border border-slate-100 shadow-sm p-5 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="font-bold text-slate-800">Quét gần nhất</p>
              <p className="text-xs text-slate-400 mt-0.5">Cập nhật tự động</p>
            </div>
            <span className="flex h-2 w-2 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
          </div>

          <div className="flex-1 overflow-y-auto -mx-1 px-1">
            {recentScansQuery.isLoading ? (
              <div className="flex flex-col items-center justify-center h-32 gap-3">
                <div className="w-7 h-7 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                <p className="text-xs text-slate-400">Đang tải...</p>
              </div>
            ) : recentScans.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-32 gap-2">
                <p className="text-sm text-slate-400">Chưa có lượt quét nào</p>
              </div>
            ) : (
              <div className="space-y-1">
                {recentScans.map((scan: any) => (
                  <div
                    key={scan.scan_id}
                    className="group flex items-center gap-3 rounded-xl px-3 py-2.5 hover:bg-slate-50 transition-colors"
                  >
                    {/* Avatar */}
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-xs font-bold text-primary">
                      {(scan.users?.full_name || scan.user_id || 'U')
                        .split(' ')
                        .slice(-1)[0]?.[0]
                        ?.toUpperCase() || 'U'}
                    </div>
                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-slate-800 truncate">
                        {scan.users?.full_name || scan.user_id}
                      </p>
                      <p className="text-xs text-slate-400 truncate">
                        {format(new Date(scan.scan_time), 'HH:mm:ss')}
                        {scan.menu_plans?.menu_name && (
                          <> · {scan.menu_plans.menu_name}</>
                        )}
                      </p>
                    </div>
                    <StatusChip status={scan.status} />
                  </div>
                ))}
              </div>
            )}
          </div>

          {recentScans.length > 0 && (
            <div className="mt-3 pt-3 border-t border-slate-100">
              <p className="text-xs text-center text-slate-400">
                Hiển thị {recentScans.length} lượt quét gần nhất
              </p>
            </div>
          )}
        </div>
      </div>

      {/* ── Quick Actions ── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Thực đơn tuần', to: '/admin/menu-plans', color: 'bg-violet-50 text-violet-600 border-violet-200', icon: Utensils },
          { label: 'Đăng ký hộ', to: '/admin/register-for-user', color: 'bg-blue-50 text-blue-600 border-blue-200', icon: Users },
          { label: 'Đồng bộ', to: '/admin/sync', color: 'bg-emerald-50 text-emerald-600 border-emerald-200', icon: Activity },
          { label: 'Báo cáo', to: '/admin/reports', color: 'bg-amber-50 text-amber-600 border-amber-200', icon: TrendingUp },
        ].map((action) => (
          <a
            key={action.to}
            href={action.to}
            className={`group flex items-center gap-3 rounded-2xl border p-4 transition-all duration-200 hover:shadow-md hover:-translate-y-0.5 ${action.color}`}
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white shadow-sm">
              <action.icon size={16} />
            </div>
            <span className="text-sm font-semibold truncate">{action.label}</span>
            <ArrowUpRight size={14} className="ml-auto opacity-0 group-hover:opacity-100 transition-opacity" />
          </a>
        ))}
      </div>
    </div>
  );
}
