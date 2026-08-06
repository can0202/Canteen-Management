import { useState, useMemo } from 'react';
import { useUsersPresent, type UserPresentRecord } from '../hooks/useUsersPresent';
import { format } from 'date-fns';
import { vi } from 'date-fns/locale';
import {
  Users, CheckCircle2, Clock, UtensilsCrossed,
  Search, RefreshCw, Building2, Filter, QrCode, X
} from 'lucide-react';

// ── Badge trạng thái ăn ───────────────────────────────────────────────────────
function EatStatusBadge({ user }: { user: UserPresentRecord }) {
  if (user.scan) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700">
        <CheckCircle2 size={11} />
        Đã ăn · {format(new Date(user.scan.scan_time), 'HH:mm')}
      </span>
    );
  }
  if (user.registration) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-700">
        <Clock size={11} />
        Đã đăng ký
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-bold text-slate-500">
      <UtensilsCrossed size={11} />
      Chưa đăng ký
    </span>
  );
}

// ── Chip loại món ─────────────────────────────────────────────────────────────
function MenuTypeChip({ type }: { type: string }) {
  if (type === 'man') return (
    <span className="text-[10px] font-bold text-orange-600 bg-orange-50 border border-orange-200 px-1.5 py-0.5 rounded-full">Mặn</span>
  );
  if (type === 'chay') return (
    <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded-full">Chay</span>
  );
  return (
    <span className="text-[10px] font-bold text-blue-600 bg-blue-50 border border-blue-200 px-1.5 py-0.5 rounded-full">Uống</span>
  );
}

// ── Avatar chữ cái ─────────────────────────────────────────────────────────────
function UserAvatar({ name, scanned }: { name: string; scanned: boolean }) {
  const initials = name.split(' ').slice(-2).map(w => w[0]?.toUpperCase() ?? '').join('');
  return (
    <div className={`relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-sm font-black ${scanned ? 'bg-emerald-100 text-emerald-700' : 'bg-primary/10 text-primary'}`}>
      {initials || '?'}
      {scanned && (
        <span className="absolute -bottom-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-emerald-500 border-2 border-white">
          <CheckCircle2 size={9} className="text-white" strokeWidth={3} />
        </span>
      )}
    </div>
  );
}

// ── Skeleton row ──────────────────────────────────────────────────────────────
function SkeletonRow() {
  return (
    <div className="flex items-center gap-4 px-4 py-3 animate-pulse">
      <div className="h-10 w-10 rounded-xl bg-slate-100 shrink-0" />
      <div className="flex-1 space-y-2">
        <div className="h-3.5 bg-slate-100 rounded-full w-40" />
        <div className="h-3 bg-slate-100 rounded-full w-28" />
      </div>
      <div className="h-6 w-24 bg-slate-100 rounded-full" />
      <div className="h-6 w-20 bg-slate-100 rounded-full hidden sm:block" />
    </div>
  );
}

// ── Summary stat card ─────────────────────────────────────────────────────────
function StatCard({ label, value, icon: Icon, color }: {
  label: string; value: number; icon: any;
  color: 'blue' | 'green' | 'amber' | 'slate';
}) {
  const styles = {
    blue:  'from-[#1E22AA] to-[#2D32C8] text-white shadow-primary/30',
    green: 'from-emerald-500 to-teal-600 text-white shadow-emerald-200',
    amber: 'from-amber-400 to-orange-500 text-white shadow-amber-200',
    slate: 'from-slate-500 to-slate-700 text-white shadow-slate-200',
  };
  return (
    <div className={`relative overflow-hidden rounded-2xl bg-gradient-to-br p-5 shadow-lg ${styles[color]}`}>
      <div className="absolute -right-4 -top-4 h-20 w-20 rounded-full bg-white/10" />
      <div className="relative">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/20 mb-3">
          <Icon size={18} />
        </div>
        <p className="text-3xl font-black">{value}</p>
        <p className="text-xs mt-1 opacity-80 font-medium">{label}</p>
      </div>
    </div>
  );
}

type FilterStatus = 'all' | 'scanned' | 'registered' | 'none';

// ── Main Page ─────────────────────────────────────────────────────────────────
export function AdminUsersPresentPage() {
  const { data: users, isLoading, refetch, isRefetching } = useUsersPresent();
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState<FilterStatus>('all');
  const [filterDept, setFilterDept] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const PAGE_SIZE = 10;

  const today = format(new Date(), 'EEEE, dd/MM/yyyy', { locale: vi });

  // Lấy danh sách phòng ban duy nhất
  const departments = useMemo(() => {
    if (!users) return [];
    return [...new Set(users.map(u => u.department).filter(Boolean))].sort();
  }, [users]);

  // Lọc và tìm kiếm
  const filtered = useMemo(() => {
    if (!users) return [];
    return users.filter(u => {
      // Tìm kiếm theo tên hoặc mã NV
      if (search) {
        const q = search.toLowerCase();
        if (!u.full_name.toLowerCase().includes(q) && !u.user_id.toLowerCase().includes(q)) {
          return false;
        }
      }
      // Lọc theo phòng ban
      if (filterDept && u.department !== filterDept) return false;
      // Lọc theo trạng thái ăn
      if (filterStatus === 'scanned' && !u.scan) return false;
      if (filterStatus === 'registered' && (u.scan || !u.registration)) return false;
      if (filterStatus === 'none' && (u.scan || u.registration)) return false;
      return true;
    });
  }, [users, search, filterStatus, filterDept]);

  // Reset về trang 1 khi filter/search thay đổi
  const totalPages = Math.ceil(filtered.length / PAGE_SIZE);
  const paginated = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  // Helper reset page
  const handleSetSearch = (v: string) => { setSearch(v); setCurrentPage(1); };
  const handleSetFilterStatus = (v: FilterStatus) => { setFilterStatus(v); setCurrentPage(1); };
  const handleSetFilterDept = (v: string) => { setFilterDept(v); setCurrentPage(1); };

  // Thống kê
  const stats = useMemo(() => {
    if (!users) return { total: 0, scanned: 0, registered: 0, notReg: 0 };
    const scanned = users.filter(u => u.scan).length;
    const registered = users.filter(u => !u.scan && u.registration).length;
    return {
      total: users.length,
      scanned,
      registered,
      notReg: users.length - scanned - registered,
    };
  }, [users]);

  const filterButtons: { key: FilterStatus; label: string; count: number }[] = [
    { key: 'all', label: 'Tất cả', count: stats.total },
    { key: 'scanned', label: 'Đã ăn', count: stats.scanned },
    { key: 'registered', label: 'Chờ ăn', count: stats.registered },
    { key: 'none', label: 'Chưa đăng ký', count: stats.notReg },
  ];

  return (
    <div className="space-y-5 max-w-[1400px] mx-auto pb-8">
      {/* ── Page header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-4">
        <div className="flex items-start gap-4 flex-1">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primary text-white shadow-lg shadow-primary/30">
            <Users size={22} />
          </div>
          <div>
            <h1 className="text-2xl font-black text-slate-800">Nhân viên có mặt</h1>
            <p className="text-sm text-slate-500 mt-0.5 capitalize">{today}</p>
          </div>
        </div>
        <button
          onClick={() => refetch()}
          disabled={isRefetching}
          className="flex items-center gap-2 self-start sm:self-auto rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 hover:border-primary/40 hover:text-primary shadow-sm transition-all disabled:opacity-60"
        >
          <RefreshCw size={14} className={isRefetching ? 'animate-spin' : ''} />
          {isRefetching ? 'Đang cập nhật...' : 'Làm mới'}
        </button>
      </div>

      {/* ── Stat cards ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Tổng nhân viên" value={stats.total} icon={Users} color="blue" />
        <StatCard label="Đã quét QR (ăn)" value={stats.scanned} icon={CheckCircle2} color="green" />
        <StatCard label="Đã đăng ký (chờ)" value={stats.registered} icon={Clock} color="amber" />
        <StatCard label="Chưa đăng ký" value={stats.notReg} icon={UtensilsCrossed} color="slate" />
      </div>

      {/* ── Progress bar tỉ lệ ── */}
      {!isLoading && stats.total > 0 && (
        <div className="rounded-2xl bg-white border border-slate-100 shadow-sm p-4">
          <div className="flex items-center justify-between mb-2 text-xs font-semibold text-slate-500">
            <span>Tỉ lệ đã ăn hôm nay</span>
            <span className="text-primary font-black">
              {Math.round((stats.scanned / stats.total) * 100)}%
            </span>
          </div>
          <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden flex">
            <div
              className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-700 rounded-l-full"
              style={{ width: `${(stats.scanned / stats.total) * 100}%` }}
            />
            <div
              className="h-full bg-gradient-to-r from-amber-400 to-orange-400 transition-all duration-700"
              style={{ width: `${(stats.registered / stats.total) * 100}%` }}
            />
          </div>
          <div className="flex gap-4 mt-2 text-[10px] text-slate-400">
            <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-emerald-500 inline-block" />Đã ăn</span>
            <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-amber-400 inline-block" />Chờ ăn</span>
            <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-slate-200 inline-block" />Chưa đăng ký</span>
          </div>
        </div>
      )}

      {/* ── Filter & Search ── */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm p-4 space-y-3">
        <div className="flex flex-col sm:flex-row gap-3">
          {/* Search */}
          <div className="relative flex-1">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={e => handleSetSearch(e.target.value)}
              placeholder="Tìm theo tên hoặc mã nhân viên..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-4 py-2.5 text-sm text-slate-700 placeholder:text-slate-400 focus:border-primary/50 focus:bg-white focus:outline-none transition-colors"
            />
            {search && (
              <button onClick={() => handleSetSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                <X size={14} />
              </button>
            )}
          </div>

          {/* Filter phòng ban */}
          <div className="relative">
            <Building2 size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <select
              value={filterDept}
              onChange={e => handleSetFilterDept(e.target.value)}
              className="appearance-none rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-8 py-2.5 text-sm text-slate-700 focus:border-primary/50 focus:bg-white focus:outline-none transition-colors min-w-[180px]"
            >
              <option value="">Tất cả phòng ban</option>
              {departments.map(d => <option key={d} value={d}>{d}</option>)}
            </select>
            <Filter size={12} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          </div>
        </div>

        {/* Filter tabs trạng thái */}
        <div className="flex gap-2 flex-wrap">
          {filterButtons.map(btn => (
            <button
              key={btn.key}
              onClick={() => handleSetFilterStatus(btn.key)}
              className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition-all duration-150 ${
                filterStatus === btn.key
                  ? 'bg-primary text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {btn.label}
              <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-black ${filterStatus === btn.key ? 'bg-white/20 text-white' : 'bg-white text-slate-600'}`}>
                {btn.count}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* ── Table ── */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        {/* Table header */}
        <div className="grid grid-cols-[auto_1fr_auto_auto_auto] gap-4 px-4 py-3 bg-slate-50 border-b border-slate-200 text-xs font-bold uppercase tracking-wide text-slate-400">
          <div className="w-10" />
          <div>Nhân viên</div>
          <div className="hidden md:block w-28 text-center">Phòng ban</div>
          <div className="hidden sm:block w-36 text-center">Món đăng ký</div>
          <div className="w-32 text-center">Trạng thái</div>
        </div>

        {/* Body */}
        <div className="divide-y divide-slate-100">
          {isLoading ? (
            Array.from({ length: 8 }).map((_, i) => <SkeletonRow key={i} />)
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 gap-3">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100">
                <Users size={28} className="text-slate-300" />
              </div>
              <p className="text-sm font-semibold text-slate-400">Không tìm thấy nhân viên</p>
              <p className="text-xs text-slate-400">Thử thay đổi bộ lọc hoặc từ khóa tìm kiếm</p>
            </div>
          ) : (
            paginated.map(user => (
              <div
                key={user.user_id}
                className={`group grid grid-cols-[auto_1fr_auto_auto_auto] gap-4 items-center px-4 py-3 hover:bg-slate-50 transition-colors ${user.scan ? 'bg-emerald-50/30' : ''}`}
              >
                {/* Avatar */}
                <UserAvatar name={user.full_name} scanned={!!user.scan} />

                {/* Tên + mã NV */}
                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate-800 truncate">{user.full_name}</p>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-xs text-slate-400 font-mono">{user.user_id}</span>
                    {user.role !== 'user' && (
                      <span className="text-[10px] font-bold text-primary bg-primary/10 border border-primary/20 px-1.5 py-0.5 rounded-full">
                        {user.role}
                      </span>
                    )}
                  </div>
                </div>

                {/* Phòng ban */}
                <div className="hidden md:flex w-28 justify-center">
                  <span className="text-xs text-center text-slate-500 font-medium bg-slate-100 px-2 py-1 rounded-lg max-w-[112px] truncate" title={user.department}>
                    {user.department || '—'}
                  </span>
                </div>

                {/* Món ăn đăng ký */}
                <div className="hidden sm:flex w-36 flex-col items-center gap-1">
                  {user.registration ? (
                    <>
                      <p className="text-xs font-semibold text-slate-700 text-center line-clamp-1 max-w-full" title={user.registration.menu_name}>
                        {user.registration.menu_name}
                      </p>
                      <MenuTypeChip type={user.registration.menu_type} />
                    </>
                  ) : (
                    <span className="text-xs text-slate-300">—</span>
                  )}
                </div>

                {/* Trạng thái */}
                <div className="flex w-32 justify-end">
                  <EatStatusBadge user={user} />
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer + Pagination */}
        {!isLoading && filtered.length > 0 && (
          <div className="px-4 py-3 border-t border-slate-100 bg-slate-50">
            {/* Info row */}
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs text-slate-400">
                Hiển thị{' '}
                <span className="font-bold text-slate-600">
                  {(currentPage - 1) * PAGE_SIZE + 1}–{Math.min(currentPage * PAGE_SIZE, filtered.length)}
                </span>
                {' '}/ <span className="font-bold text-slate-600">{filtered.length}</span> nhân viên
              </p>
              <div className="flex items-center gap-1.5 text-xs text-slate-400">
                <QrCode size={12} />
                <span className="hidden sm:inline">Tự động cập nhật mỗi 60 giây</span>
              </div>
            </div>
            {/* Paginator */}
            {totalPages > 1 && (
              <div className="flex items-center justify-center gap-1">
                <button
                  onClick={() => setCurrentPage(1)}
                  disabled={currentPage === 1}
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-xs font-bold text-slate-500 hover:bg-slate-200 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                  title="Trang đầu"
                >
                  «
                </button>
                <button
                  onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-xs font-bold text-slate-500 hover:bg-slate-200 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                >
                  ‹
                </button>
                {Array.from({ length: totalPages }, (_, i) => i + 1)
                  .filter(p => p === 1 || p === totalPages || Math.abs(p - currentPage) <= 1)
                  .reduce<(number | 'ellipsis')[]>((acc, p, idx, arr) => {
                    if (idx > 0 && p - (arr[idx - 1] as number) > 1) acc.push('ellipsis');
                    acc.push(p);
                    return acc;
                  }, [])
                  .map((item, idx) =>
                    item === 'ellipsis' ? (
                      <span key={`e-${idx}`} className="flex h-8 w-8 items-center justify-center text-xs text-slate-400">…</span>
                    ) : (
                      <button
                        key={item}
                        onClick={() => setCurrentPage(item as number)}
                        className={`flex h-8 w-8 items-center justify-center rounded-lg text-xs font-bold transition-all ${
                          currentPage === item
                            ? 'bg-primary text-white shadow-sm'
                            : 'text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        {item}
                      </button>
                    )
                  )}
                <button
                  onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-xs font-bold text-slate-500 hover:bg-slate-200 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                >
                  ›
                </button>
                <button
                  onClick={() => setCurrentPage(totalPages)}
                  disabled={currentPage === totalPages}
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-xs font-bold text-slate-500 hover:bg-slate-200 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                  title="Trang cuối"
                >
                  »
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
