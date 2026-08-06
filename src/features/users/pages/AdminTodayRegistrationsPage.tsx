import { useState, useMemo } from 'react';
import { useAdminTodayRegistrations, type TodayRegistration } from '../hooks/useAdminTodayRegistrations';
import { format } from 'date-fns';
import { vi } from 'date-fns/locale';
import {
  CheckCircle2, Clock, Search, RefreshCw, X,
  Utensils, QrCode, Users, Building2
} from 'lucide-react';

// ── Chip loại món ─────────────────────────────────────────────────────────────
const menuTypeConfig: Record<string, { label: string; dot: string; text: string; bg: string; border: string }> = {
  man: { label: 'Mặn', dot: 'bg-orange-400', text: 'text-orange-700', bg: 'bg-orange-50', border: 'border-orange-200' },
  chay: { label: 'Chay', dot: 'bg-emerald-400', text: 'text-emerald-700', bg: 'bg-emerald-50', border: 'border-emerald-200' },
  douong: { label: 'Uống', dot: 'bg-blue-400', text: 'text-blue-700', bg: 'bg-blue-50', border: 'border-blue-200' },
};

function MenuTypeChip({ type }: { type: string }) {
  const cfg = menuTypeConfig[type] ?? { label: type, dot: 'bg-slate-400', text: 'text-slate-600', bg: 'bg-slate-50', border: 'border-slate-200' };
  return (
    <span className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full border ${cfg.bg} ${cfg.text} ${cfg.border}`}>
      <span className={`h-1.5 w-1.5 rounded-full shrink-0 ${cfg.dot}`} />
      {cfg.label}
    </span>
  );
}

// ── Avatar chữ cái ─────────────────────────────────────────────────────────────
function Avatar({ name, scanned }: { name: string; scanned: boolean }) {
  const initials = name.split(' ').slice(-2).map(w => w[0]?.toUpperCase() ?? '').join('');
  return (
    <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xs font-black ${scanned ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600'
      }`}>
      {initials || '?'}
    </div>
  );
}

// ── Card mỗi nhân viên ────────────────────────────────────────────────────────
function PersonCard({ reg, scanned }: { reg: TodayRegistration; scanned: boolean }) {
  return (
    <div className={`flex items-center gap-3 rounded-2xl border p-3 transition-all duration-200 hover:shadow-md ${scanned
        ? 'border-emerald-200 bg-white hover:-translate-y-0.5'
        : 'border-slate-200 bg-white hover:-translate-y-0.5'
      }`}>
      <Avatar name={reg.users?.full_name ?? reg.user_id} scanned={scanned} />

      <div className="flex-1 min-w-0">
        <p className="text-sm font-bold text-slate-800 truncate leading-tight">
          {reg.users?.full_name ?? reg.user_id}
        </p>
        <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
          {reg.users?.department && (
            <span className="text-[10px] text-slate-400 font-medium truncate max-w-[90px]">
              {reg.users.department}
            </span>
          )}
          {reg.menu_plans && (
            <>
              <span className="text-slate-200 text-[10px]">·</span>
              <MenuTypeChip type={reg.menu_plans.menu_type} />
            </>
          )}
        </div>
        {reg.menu_plans && (
          <p className="text-[11px] text-slate-500 truncate mt-0.5 font-medium" title={reg.menu_plans.menu_name}>
            {reg.menu_plans.menu_name}
          </p>
        )}
      </div>

      {scanned && reg.scan_time && (
        <div className="flex flex-col items-end shrink-0 gap-1">
          <div className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500 shadow-sm shadow-emerald-200">
            <CheckCircle2 size={13} className="text-white" strokeWidth={2.5} />
          </div>
          <span className="text-[10px] font-bold text-emerald-600 tabular-nums">
            {format(new Date(reg.scan_time), 'HH:mm')}
          </span>
        </div>
      )}
    </div>
  );
}

// ── Column header ─────────────────────────────────────────────────────────────
function ColumnHeader({
  title, count, icon: Icon, gradient, textColor
}: { title: string; count: number; icon: any; gradient: string; textColor: string }) {
  return (
    <div className={`rounded-2xl p-4 bg-gradient-to-br ${gradient} mb-4`}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/20">
            <Icon size={18} className="text-white" />
          </div>
          <div>
            <p className="text-white font-black text-base leading-tight">{title}</p>
            <p className="text-white/70 text-[11px] font-medium">nhân viên</p>
          </div>
        </div>
        <span className={`text-4xl font-black ${textColor}`}>{count}</span>
      </div>
    </div>
  );
}

// ── Skeleton card ─────────────────────────────────────────────────────────────
function SkeletonCard() {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-slate-100 bg-white p-3 animate-pulse">
      <div className="h-9 w-9 rounded-xl bg-slate-100 shrink-0" />
      <div className="flex-1 space-y-1.5">
        <div className="h-3.5 bg-slate-100 rounded-full w-3/4" />
        <div className="h-3 bg-slate-100 rounded-full w-1/2" />
        <div className="h-3 bg-slate-100 rounded-full w-2/3" />
      </div>
    </div>
  );
}

// ── Donut-style progress ring (CSS) ──────────────────────────────────────────
function ProgressRing({ pct, size = 80 }: { pct: number; size?: number }) {
  const r = (size - 12) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (pct / 100) * circ;
  return (
    <svg width={size} height={size} className="-rotate-90">
      <circle cx={size / 2} cy={size / 2} r={r} stroke="#f1f5f9" strokeWidth={10} fill="none" />
      <circle
        cx={size / 2} cy={size / 2} r={r}
        stroke="url(#ringGrad)" strokeWidth={10} fill="none"
        strokeDasharray={circ} strokeDashoffset={offset}
        strokeLinecap="round"
        style={{ transition: 'stroke-dashoffset 0.7s ease' }}
      />
      <defs>
        <linearGradient id="ringGrad" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#10b981" />
          <stop offset="100%" stopColor="#14b8a6" />
        </linearGradient>
      </defs>
    </svg>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export function AdminTodayRegistrationsPage() {
  const { data: regs, isLoading, refetch, isRefetching } = useAdminTodayRegistrations();
  const [search, setSearch] = useState('');
  const [filterDept, setFilterDept] = useState('');
  const [filterMenuType, setFilterMenuType] = useState('');

  const today = format(new Date(), 'EEEE, dd/MM/yyyy', { locale: vi });

  const departments = useMemo(() => {
    if (!regs) return [];
    return [...new Set(regs.map(r => r.users?.department ?? '').filter(Boolean))].sort();
  }, [regs]);

  // Lọc chung
  const filtered = useMemo(() => {
    if (!regs) return regs ?? [];
    return regs.filter(r => {
      if (search) {
        const q = search.toLowerCase();
        if (!r.users?.full_name.toLowerCase().includes(q) && !r.user_id.toLowerCase().includes(q)) return false;
      }
      if (filterDept && r.users?.department !== filterDept) return false;
      if (filterMenuType && r.menu_plans?.menu_type !== filterMenuType) return false;
      return true;
    });
  }, [regs, search, filterDept, filterMenuType]);

  const scanned = filtered.filter(r => r.has_scanned);
  const pending = filtered.filter(r => !r.has_scanned);
  const total = filtered.length;
  const eatPct = total > 0 ? Math.round((scanned.length / total) * 100) : 0;

  return (
    <div className="space-y-5 max-w-[1400px] mx-auto pb-8">
      {/* ── Hero Header ── */}
      <div className="rounded-3xl bg-gradient-to-br from-[#1E22AA] via-[#2D32C8] to-blue-700 p-6 shadow-xl shadow-primary/20 text-white overflow-hidden relative">
        {/* Decoration blobs */}
        <div className="absolute -top-10 -right-10 h-48 w-48 rounded-full bg-white/5 blur-2xl" />
        <div className="absolute bottom-0 left-1/3 h-32 w-32 rounded-full bg-blue-400/10 blur-xl" />

        <div className="relative flex flex-col sm:flex-row sm:items-center gap-5">
          {/* Text */}
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white/15">
                <QrCode size={20} />
              </div>
              <div>
                <h1 className="text-xl font-black">Đăng ký ăn hôm nay</h1>
                <p className="text-blue-200 text-xs capitalize">{today}</p>
              </div>
            </div>

            {/* Mini stat pills */}
            <div className="flex flex-wrap gap-2 mt-3">
              <div className="flex items-center gap-1.5 rounded-full bg-white/10 border border-white/20 px-3 py-1.5">
                <Users size={12} className="text-white/70" />
                <span className="text-xs font-bold">{total} đăng ký</span>
              </div>
              <div className="flex items-center gap-1.5 rounded-full bg-emerald-400/20 border border-emerald-300/30 px-3 py-1.5">
                <CheckCircle2 size={12} className="text-emerald-300" />
                <span className="text-xs font-bold text-emerald-100">{scanned.length} đã ăn</span>
              </div>
              <div className="flex items-center gap-1.5 rounded-full bg-amber-400/20 border border-amber-300/30 px-3 py-1.5">
                <Clock size={12} className="text-amber-300" />
                <span className="text-xs font-bold text-amber-100">{pending.length} chờ ăn</span>
              </div>
            </div>
          </div>

          {/* Ring progress */}
          <div className="flex items-center gap-4 shrink-0">
            <div className="relative">
              <ProgressRing pct={eatPct} size={90} />
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-xl font-black text-white">{eatPct}%</span>
                <span className="text-[9px] text-white/60 font-medium -mt-0.5">đã ăn</span>
              </div>
            </div>

            {/* Realtime + refresh */}
            <div className="flex flex-col items-center gap-2">
              <div className="flex items-center gap-1.5 rounded-full bg-emerald-400/20 border border-emerald-300/30 px-2.5 py-1">
                <span className="flex h-1.5 w-1.5 relative">
                  <span className="animate-ping absolute h-full w-full rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative rounded-full h-1.5 w-1.5 bg-emerald-400" />
                </span>
                <span className="text-[10px] font-bold text-emerald-200">Realtime</span>
              </div>
              <button
                onClick={() => refetch()}
                disabled={isRefetching}
                className="flex items-center gap-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 px-3 py-1.5 text-xs font-semibold text-white/80 transition-all disabled:opacity-50"
              >
                <RefreshCw size={12} className={isRefetching ? 'animate-spin' : ''} />
                Làm mới
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ── Filter bar ── */}
      <div className="flex flex-wrap gap-3 items-center bg-white rounded-2xl border border-slate-200 shadow-sm p-4">
        {/* Search */}
        <div className="relative flex-1 min-w-[200px]">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Tìm theo tên, mã NV..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-8 pr-8 py-2 text-sm text-slate-700 placeholder:text-slate-400 focus:border-primary/50 focus:bg-white focus:outline-none transition-colors"
          />
          {search && (
            <button onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
              <X size={13} />
            </button>
          )}
        </div>

        {/* Phòng ban */}
        <div className="relative">
          <Building2 size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <select
            value={filterDept}
            onChange={e => setFilterDept(e.target.value)}
            className="appearance-none rounded-xl border border-slate-200 bg-slate-50 pl-8 pr-7 py-2 text-sm text-slate-700 focus:border-primary/50 focus:bg-white focus:outline-none transition-colors min-w-[160px]"
          >
            <option value="">Tất cả phòng ban</option>
            {departments.map(d => <option key={d} value={d}>{d}</option>)}
          </select>
        </div>

        {/* Loại món */}
        <div className="flex items-center gap-1.5">
          <Utensils size={14} className="text-slate-400" />
          {[
            { key: '', label: 'Tất cả' },
            { key: 'man', label: 'Mặn' },
            { key: 'chay', label: 'Chay' },
            { key: 'douong', label: 'Uống' },
          ].map(item => (
            <button
              key={item.key}
              onClick={() => setFilterMenuType(item.key)}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold transition-all ${filterMenuType === item.key
                  ? 'bg-primary text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* ── Kanban 2 cột ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* CỘT TRÁI: Chờ ăn (Amber) */}
        <div>
          <ColumnHeader
            title="Chờ ăn"
            count={pending.length}
            icon={Clock}
            gradient="from-amber-400 to-orange-500"
            textColor="text-white"
          />
          <div className="space-y-2 max-h-[calc(100vh-360px)] overflow-y-auto pr-1 scrollbar-thin scrollbar-thumb-slate-200 scrollbar-track-transparent">
            {isLoading ? (
              Array.from({ length: 5 }).map((_, i) => <SkeletonCard key={i} />)
            ) : pending.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 gap-3 rounded-2xl border-2 border-dashed border-amber-200 bg-amber-50/50">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-100">
                  <CheckCircle2 size={24} className="text-amber-400" />
                </div>
                <p className="text-sm font-bold text-amber-700">Chưa có ai đang chờ ăn 🎉</p>
                <p className="text-xs text-amber-500">Không còn ai trong hàng chờ</p>
              </div>
            ) : (
              pending.map(reg => <PersonCard key={reg.reg_id} reg={reg} scanned={false} />)
            )}
          </div>
        </div>

        {/* CỘT PHẢI: Đã ăn (Emerald) */}
        <div>
          <ColumnHeader
            title="Đã ăn"
            count={scanned.length}
            icon={CheckCircle2}
            gradient="from-emerald-500 to-teal-600"
            textColor="text-white"
          />
          <div className="space-y-2 max-h-[calc(100vh-360px)] overflow-y-auto pr-1 scrollbar-thin scrollbar-thumb-slate-200 scrollbar-track-transparent">
            {isLoading ? (
              Array.from({ length: 5 }).map((_, i) => <SkeletonCard key={i} />)
            ) : scanned.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 gap-3 rounded-2xl border-2 border-dashed border-emerald-200 bg-emerald-50/50">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-100">
                  <QrCode size={24} className="text-emerald-400" />
                </div>
                <p className="text-sm font-bold text-emerald-600">Chưa có ai quét QR</p>
                <p className="text-xs text-emerald-400">Đang chờ nhân viên đến quầy...</p>
              </div>
            ) : (
              scanned.map(reg => <PersonCard key={reg.reg_id} reg={reg} scanned={true} />)
            )}
          </div>
        </div>
      </div>

      {/* ── Footer info ── */}
      {!isLoading && total > 0 && (
        <div className="flex items-center justify-between text-xs text-slate-400 px-1">
          <span>
            Lọc: <span className="font-bold text-slate-600">{total}</span> đăng ký
            {(search || filterDept || filterMenuType) && (
              <button
                onClick={() => { setSearch(''); setFilterDept(''); setFilterMenuType(''); }}
                className="ml-2 text-primary font-semibold hover:underline"
              >
                Xóa bộ lọc
              </button>
            )}
          </span>
          <div className="flex items-center gap-1.5">
            <span className="flex h-1.5 w-1.5 relative">
              <span className="animate-ping absolute h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative rounded-full h-1.5 w-1.5 bg-emerald-400" />
            </span>
            Tự động cập nhật mỗi 60 giây
          </div>
        </div>
      )}
    </div>
  );
}
