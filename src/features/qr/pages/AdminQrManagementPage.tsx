import { useState, useMemo, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { useQuery } from '@tanstack/react-query';
import { format } from 'date-fns';
import { vi } from 'date-fns/locale';
import { QRCodeSVG } from 'qrcode.react';
import {
  QrCode, Shield, ShieldOff, ShieldCheck, RefreshCw,
  Search, X, Clock, CheckCircle2, Users, Activity,
  Eye, EyeOff, Zap
} from 'lucide-react';

// ─── Types ───────────────────────────────────────────────────────────────────
interface QrRecord {
  user_id: string;
  full_name: string;
  department: string;
  token: string | null;
  expires_at: string | null;
  created_at: string | null;
  // computed
  qr_status: 'active' | 'expired' | 'none';
  seconds_left: number;
}

// ─── Hook: lấy toàn bộ QR tokens + user info ─────────────────────────────────
function useQrManagement() {
  const now = new Date();
  return useQuery<QrRecord[]>({
    queryKey: ['qrManagement'],
    queryFn: async () => {
      // Lấy tất cả user active
      const { data: users, error: uErr } = await supabase
        .from('users')
        .select('user_id, full_name, department')
        .eq('status', 'active')
        .order('full_name');
      if (uErr) throw new Error(uErr.message);

      // Lấy tất cả qr_tokens
      const { data: tokens, error: tErr } = await supabase
        .from('qr_tokens')
        .select('user_id, token, expires_at, created_at');
      if (tErr) throw new Error(tErr.message);

      const tokenMap = new Map<string, { token: string; expires_at: string; created_at: string }>();
      tokens?.forEach(t => tokenMap.set(t.user_id, t));

      const now = new Date();
      return (users || []).map(u => {
        const t = tokenMap.get(u.user_id);
        if (!t) {
          return { ...u, token: null, expires_at: null, created_at: null, qr_status: 'none' as const, seconds_left: 0 };
        }
        const exp = new Date(t.expires_at);
        const secsLeft = Math.max(0, Math.round((exp.getTime() - now.getTime()) / 1000));
        const qr_status: 'active' | 'expired' = secsLeft > 0 ? 'active' : 'expired';
        return { ...u, token: t.token, expires_at: t.expires_at, created_at: t.created_at, qr_status, seconds_left: secsLeft };
      });
    },
    staleTime: 10 * 1000,
    refetchInterval: 30 * 1000,
  });
}

// ─── Hook: scan logs hôm nay ──────────────────────────────────────────────────
function useTodayScanLogs() {
  const today = format(new Date(), 'yyyy-MM-dd');
  return useQuery({
    queryKey: ['todayScanLogs'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('scan_logs')
        .select('scan_id, user_id, scan_time, status, users(full_name)')
        .eq('date', today)
        .order('scan_time', { ascending: false })
        .limit(30);
      if (error) throw new Error(error.message);
      return data || [];
    },
    staleTime: 10 * 1000,
    refetchInterval: 30 * 1000,
  });
}

// ─── QR Preview Modal ─────────────────────────────────────────────────────────
function QrModal({ rec, onClose }: { rec: QrRecord; onClose: () => void }) {
  const [secsLeft, setSecsLeft] = useState(rec.seconds_left);
  useEffect(() => {
    const iv = setInterval(() => setSecsLeft(s => Math.max(0, s - 1)), 1000);
    return () => clearInterval(iv);
  }, []);
  const pct = rec.expires_at
    ? Math.max(0, (secsLeft / 300) * 100)
    : 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-3xl shadow-2xl p-8 max-w-xs w-full relative"
        onClick={e => e.stopPropagation()}
      >
        <button onClick={onClose} className="absolute top-4 right-4 text-slate-400 hover:text-slate-700 transition-colors">
          <X size={20} />
        </button>
        <div className="text-center space-y-4">
          <div>
            <p className="font-black text-slate-800 text-lg leading-tight">{rec.full_name}</p>
            <p className="text-xs text-slate-400">{rec.department}</p>
          </div>

          {rec.token && secsLeft > 0 ? (
            <>
              <div className="flex justify-center p-4 bg-white rounded-2xl border-2 border-slate-100 shadow-inner">
                <QRCodeSVG value={rec.token} size={180} level="M" />
              </div>
              {/* Countdown arc */}
              <div className="flex flex-col items-center gap-1">
                <div className="relative">
                  <svg width="56" height="56" className="-rotate-90">
                    <circle cx="28" cy="28" r="22" stroke="#f1f5f9" strokeWidth="6" fill="none" />
                    <circle
                      cx="28" cy="28" r="22"
                      stroke={secsLeft > 60 ? '#10b981' : secsLeft > 20 ? '#f59e0b' : '#ef4444'}
                      strokeWidth="6" fill="none"
                      strokeDasharray={2 * Math.PI * 22}
                      strokeDashoffset={2 * Math.PI * 22 * (1 - pct / 100)}
                      strokeLinecap="round"
                      style={{ transition: 'stroke-dashoffset 1s linear, stroke 0.5s' }}
                    />
                  </svg>
                  <span className="absolute inset-0 flex items-center justify-center text-sm font-black text-slate-700">
                    {secsLeft}
                  </span>
                </div>
                <p className="text-xs text-slate-400">giây còn lại</p>
              </div>
            </>
          ) : (
            <div className="flex flex-col items-center gap-3 py-8">
              <ShieldOff size={40} className="text-slate-300" />
              <p className="text-sm font-semibold text-slate-400">Token đã hết hạn</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Status badge ─────────────────────────────────────────────────────────────
function QrStatusBadge({ status, secsLeft }: { status: QrRecord['qr_status']; secsLeft: number }) {
  if (status === 'active') {
    const color = secsLeft > 60 ? 'text-emerald-700 bg-emerald-50 border-emerald-200'
      : secsLeft > 20 ? 'text-amber-700 bg-amber-50 border-amber-200'
        : 'text-red-700 bg-red-50 border-red-200';
    const Icon = secsLeft > 60 ? ShieldCheck : Clock;
    return (
      <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold ${color}`}>
        <Icon size={11} />
        {secsLeft > 60 ? `${Math.ceil(secsLeft / 60)}p còn lại` : `${secsLeft}s`}
      </span>
    );
  }
  if (status === 'expired') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-bold text-slate-500">
        <ShieldOff size={11} /> Hết hạn
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-100 bg-slate-50 px-2.5 py-1 text-[11px] font-bold text-slate-400">
      <QrCode size={11} /> Chưa tạo
    </span>
  );
}

// ─── Scan log row ─────────────────────────────────────────────────────────────
function ScanLogRow({ log }: { log: any }) {
  const isOk = log.status === 'success';
  return (
    <div className="flex items-center gap-3 py-2.5 border-b border-slate-50 last:border-0">
      <div className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${isOk ? 'bg-emerald-100' : 'bg-red-100'}`}>
        {isOk
          ? <CheckCircle2 size={14} className="text-emerald-600" />
          : <X size={14} className="text-red-500" />}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-xs font-semibold text-slate-800 truncate">
          {(log.users as any)?.full_name ?? log.user_id}
        </p>
        <p className="text-[10px] text-slate-400 font-mono">
          {format(new Date(log.scan_time), 'HH:mm:ss')}
        </p>
      </div>
      {!isOk && (
        <span className="text-[10px] font-bold text-red-500 bg-red-50 border border-red-100 px-1.5 py-0.5 rounded-full shrink-0">
          {log.status}
        </span>
      )}
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export function AdminQrManagementPage() {
  const { data: records, isLoading, refetch, isRefetching } = useQrManagement();
  const { data: scanLogs, isLoading: logsLoading } = useTodayScanLogs();
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'active' | 'expired' | 'none'>('all');
  const [previewRec, setPreviewRec] = useState<QrRecord | null>(null);
  const [showTokens, setShowTokens] = useState(false);

  const today = format(new Date(), 'EEEE, dd/MM/yyyy', { locale: vi });

  const filtered = useMemo(() => {
    if (!records) return [];
    return records.filter(r => {
      if (search) {
        const q = search.toLowerCase();
        if (!r.full_name.toLowerCase().includes(q) && !r.user_id.toLowerCase().includes(q)) return false;
      }
      if (filterStatus !== 'all' && r.qr_status !== filterStatus) return false;
      return true;
    });
  }, [records, search, filterStatus]);

  const stats = useMemo(() => {
    if (!records) return { total: 0, active: 0, expired: 0, none: 0 };
    return {
      total: records.length,
      active: records.filter(r => r.qr_status === 'active').length,
      expired: records.filter(r => r.qr_status === 'expired').length,
      none: records.filter(r => r.qr_status === 'none').length,
    };
  }, [records]);

  const filterTabs = [
    { key: 'all' as const, label: 'Tất cả', count: stats.total, icon: Users },
    { key: 'active' as const, label: 'Đang hiệu lực', count: stats.active, icon: ShieldCheck },
    { key: 'expired' as const, label: 'Hết hạn', count: stats.expired, icon: ShieldOff },
    { key: 'none' as const, label: 'Chưa tạo', count: stats.none, icon: QrCode },
  ];

  return (
    <div className="space-y-5 max-w-[1400px] mx-auto pb-8">
      {/* ── Page header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-4">
        <div className="flex items-start gap-4 flex-1">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600 to-purple-700 text-white shadow-lg shadow-violet-300">
            <Shield size={22} />
          </div>
          <div>
            <h1 className="text-2xl font-black text-slate-800">Quản lý QR Token</h1>
            <p className="text-sm text-slate-500 mt-0.5 capitalize">{today}</p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            onClick={() => setShowTokens(v => !v)}
            className={`flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold shadow-sm transition-all ${showTokens
                ? 'border-violet-300 bg-violet-50 text-violet-700'
                : 'border-slate-200 bg-white text-slate-600 hover:border-violet-300 hover:text-violet-600'
              }`}
          >
            {showTokens ? <EyeOff size={14} /> : <Eye size={14} />}
            {showTokens ? 'Ẩn token' : 'Hiện token'}
          </button>
          <button
            onClick={() => refetch()}
            disabled={isRefetching}
            className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 hover:border-primary/40 hover:text-primary shadow-sm transition-all disabled:opacity-60"
          >
            <RefreshCw size={14} className={isRefetching ? 'animate-spin' : ''} />
            Làm mới
          </button>
        </div>
      </div>

      {/* ── Main grid: 3/4 table + 1/4 sidebar ── */}
      <div className="grid grid-cols-1 xl:grid-cols-[1fr_300px] gap-5">

        {/* ─ LEFT: Token table ─ */}
        <div className="space-y-4">
          {/* Filter bar */}
          <div className="rounded-2xl border border-slate-200 bg-white shadow-sm p-4 space-y-3">
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Tìm theo tên hoặc mã nhân viên..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-8 pr-8 py-2 text-sm text-slate-700 placeholder:text-slate-400 focus:border-violet-400 focus:bg-white focus:outline-none transition-colors"
              />
              {search && (
                <button onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700">
                  <X size={13} />
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {filterTabs.map(tab => (
                <button
                  key={tab.key}
                  onClick={() => setFilterStatus(tab.key)}
                  className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition-all ${filterStatus === tab.key
                      ? 'bg-violet-600 text-white shadow-sm'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                >
                  <tab.icon size={11} />
                  {tab.label}
                  <span className={`rounded-full px-1.5 text-[10px] font-black ${filterStatus === tab.key ? 'bg-white/20 text-white' : 'bg-white text-slate-600'
                    }`}>{tab.count}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Table */}
          <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
            {/* Header */}
            <div className="grid grid-cols-[auto_1fr_auto_auto_auto] gap-3 px-4 py-3 bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-400">
              <div className="w-8">#</div>
              <div>Nhân viên</div>
              <div className="hidden md:block w-36 text-center">Token</div>
              <div className="w-32 text-center">Trạng thái QR</div>
              <div className="w-16 text-center">Xem</div>
            </div>

            <div className="divide-y divide-slate-50">
              {isLoading ? (
                Array.from({ length: 8 }).map((_, i) => (
                  <div key={i} className="flex items-center gap-3 px-4 py-3 animate-pulse">
                    <div className="h-8 w-8 rounded-xl bg-slate-100 shrink-0" />
                    <div className="flex-1 space-y-2">
                      <div className="h-3 bg-slate-100 rounded-full w-40" />
                      <div className="h-2.5 bg-slate-100 rounded-full w-24" />
                    </div>
                    <div className="h-6 w-24 bg-slate-100 rounded-full" />
                  </div>
                ))
              ) : filtered.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-20 gap-3">
                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100">
                    <QrCode size={28} className="text-slate-300" />
                  </div>
                  <p className="text-sm font-semibold text-slate-400">Không có kết quả</p>
                </div>
              ) : (
                filtered.map((rec, idx) => {
                  const isActive = rec.qr_status === 'active';
                  return (
                    <div
                      key={rec.user_id}
                      className={`group grid grid-cols-[auto_1fr_auto_auto_auto] gap-3 items-center px-4 py-3 hover:bg-violet-50/30 transition-colors ${isActive ? 'bg-emerald-50/20' : ''}`}
                    >
                      {/* Index */}
                      <div className="w-8 text-xs font-mono text-slate-300 text-center">
                        {(records?.indexOf(rec) ?? 0) + 1}
                      </div>

                      {/* User info */}
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-slate-800 truncate">{rec.full_name}</p>
                        <div className="flex items-center gap-2 mt-0.5">
                          <span className="text-xs font-mono text-slate-400">{rec.user_id}</span>
                          {rec.department && (
                            <span className="text-[10px] text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded-md truncate max-w-[100px]">{rec.department}</span>
                          )}
                        </div>
                      </div>

                      {/* Token string */}
                      <div className="hidden md:flex w-36 justify-center">
                        {rec.token ? (
                          <span className={`font-mono text-[10px] px-2 py-1 rounded-lg border truncate max-w-full ${showTokens
                              ? 'bg-violet-50 border-violet-200 text-violet-700'
                              : 'bg-slate-50 border-slate-200 text-slate-400'
                            }`}>
                            {showTokens ? rec.token.slice(0, 16) + '…' : '••••••••••••••••'}
                          </span>
                        ) : (
                          <span className="text-xs text-slate-300">—</span>
                        )}
                      </div>

                      {/* Status */}
                      <div className="w-32 flex justify-center">
                        <QrStatusBadge status={rec.qr_status} secsLeft={rec.seconds_left} />
                      </div>

                      {/* Preview button */}
                      <div className="w-16 flex justify-center">
                        {rec.token && rec.qr_status === 'active' ? (
                          <button
                            onClick={() => setPreviewRec(rec)}
                            className="flex h-8 w-8 items-center justify-center rounded-xl bg-violet-100 text-violet-600 hover:bg-violet-600 hover:text-white transition-all duration-150"
                            title="Xem QR"
                          >
                            <QrCode size={14} />
                          </button>
                        ) : (
                          <div className="flex h-8 w-8 items-center justify-center rounded-xl text-slate-200">
                            <QrCode size={14} />
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Table footer */}
            {!isLoading && (
              <div className="px-4 py-3 border-t border-slate-100 bg-slate-50 flex items-center justify-between">
                <p className="text-xs text-slate-400">
                  <span className="font-bold text-slate-600">{filtered.length}</span> / {stats.total} nhân viên
                </p>
                <div className="flex items-center gap-1.5 text-xs text-slate-400">
                  <Activity size={11} />
                  <span>Auto refresh mỗi 30s</span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* ─ RIGHT: Sidebar scan logs + stats ─ */}
        <div className="space-y-4">
          {/* Stat mini cards */}
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: 'Đang hiệu lực', value: stats.active, icon: ShieldCheck, color: 'text-emerald-600 bg-emerald-50 border-emerald-200' },
              { label: 'Hết hạn', value: stats.expired, icon: ShieldOff, color: 'text-slate-500 bg-slate-50 border-slate-200' },
            ].map(card => (
              <div key={card.label} className={`rounded-2xl border p-4 ${card.color.split(' ').slice(1).join(' ')}`}>
                <card.icon size={18} className={card.color.split(' ')[0] + ' mb-2'} />
                <p className={`text-2xl font-black ${card.color.split(' ')[0]}`}>{card.value}</p>
                <p className="text-[11px] font-medium text-slate-500 mt-0.5">{card.label}</p>
              </div>
            ))}
          </div>

          {/* Scan log hôm nay */}
          <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 bg-slate-50">
              <div className="flex items-center gap-2">
                <Zap size={14} className="text-amber-500" />
                <span className="text-xs font-bold text-slate-700">Lịch sử quét hôm nay</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="flex h-2 w-2 relative">
                  <span className="animate-ping absolute h-full w-full rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative rounded-full h-2 w-2 bg-emerald-400" />
                </span>
                <span className="text-[10px] text-slate-400 font-semibold">Live</span>
              </div>
            </div>
            <div className="px-4 py-2 max-h-[420px] overflow-y-auto scrollbar-thin scrollbar-thumb-slate-200">
              {logsLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="flex items-center gap-3 py-2.5 animate-pulse border-b border-slate-50">
                    <div className="h-7 w-7 rounded-lg bg-slate-100 shrink-0" />
                    <div className="flex-1 space-y-1.5">
                      <div className="h-3 bg-slate-100 rounded-full w-28" />
                      <div className="h-2.5 bg-slate-100 rounded-full w-16" />
                    </div>
                  </div>
                ))
              ) : !scanLogs || scanLogs.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-10 gap-2">
                  <Activity size={20} className="text-slate-300" />
                  <p className="text-xs text-slate-400">Chưa có lượt quét nào</p>
                </div>
              ) : (
                scanLogs.map((log: any) => <ScanLogRow key={log.scan_id} log={log} />)
              )}
            </div>
            {!logsLoading && scanLogs && scanLogs.length > 0 && (
              <div className="px-4 py-2.5 border-t border-slate-100 bg-slate-50">
                <p className="text-[10px] text-center text-slate-400">
                  {scanLogs.length} lượt quét gần nhất · Hôm nay
                </p>
              </div>
            )}
          </div>

          {/* Info box */}
          <div className="rounded-2xl border border-violet-200 bg-violet-50 p-4 space-y-2">
            <p className="text-xs font-bold text-violet-700 flex items-center gap-1.5">
              <Shield size={12} /> Về QR Token
            </p>
            <ul className="space-y-1.5 text-[11px] text-violet-600 leading-relaxed">
              <li>• Token tự động tạo khi user mở app</li>
              <li>• Hiệu lực <strong>5 phút</strong> từ lúc tạo</li>
              <li>• Mỗi user chỉ có 1 token tại 1 thời điểm</li>
              <li>• Máy POS đọc token qua USB-HID</li>
            </ul>
          </div>
        </div>
      </div>

      {/* ── QR Preview Modal ── */}
      {previewRec && (
        <QrModal rec={previewRec} onClose={() => setPreviewRec(null)} />
      )}
    </div>
  );
}
