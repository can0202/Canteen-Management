import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { format, subDays } from 'date-fns';
import { vi } from 'date-fns/locale';
import {
  Monitor, Activity, CheckCircle2, XCircle, Clock,
  RefreshCw, Search, X, Zap, AlertCircle, Wifi
} from 'lucide-react';

interface PosDevice {
  pos_device_id: string;
  total_scans: number;
  success_scans: number;
  error_scans: number;
  last_scan_time: string | null;
  last_user: string | null;
}

function usePosDevices(days: number) {
  const from = format(subDays(new Date(), days - 1), 'yyyy-MM-dd');
  return useQuery<PosDevice[]>({
    queryKey: ['posDevices', days],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('scan_logs')
        .select(`
          pos_device_id,
          status,
          scan_time,
          users(full_name)
        `)
        .gte('date', from)
        .order('scan_time', { ascending: false });

      if (error) throw new Error(error.message);

      // Tổng hợp theo pos_device_id
      const deviceMap = new Map<string, PosDevice>();
      (data || []).forEach((log: any) => {
        const id = log.pos_device_id ?? 'UNKNOWN';
        if (!deviceMap.has(id)) {
          deviceMap.set(id, {
            pos_device_id: id,
            total_scans: 0,
            success_scans: 0,
            error_scans: 0,
            last_scan_time: null,
            last_user: null,
          });
        }
        const dev = deviceMap.get(id)!;
        dev.total_scans++;
        if (log.status === 'success') dev.success_scans++;
        else dev.error_scans++;
        // Lấy lần quét gần nhất (đã sort desc)
        if (!dev.last_scan_time) {
          dev.last_scan_time = log.scan_time;
          dev.last_user = log.users?.full_name ?? null;
        }
      });

      return Array.from(deviceMap.values()).sort((a, b) => b.total_scans - a.total_scans);
    },
    staleTime: 30 * 1000,
    refetchInterval: 60 * 1000,
  });
}

// ── Scan log tổng hợp theo giờ trong ngày ────────────────────────────────────
function useTodayHourlyScans() {
  const today = format(new Date(), 'yyyy-MM-dd');
  return useQuery({
    queryKey: ['hourlyScans', today],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('scan_logs')
        .select('scan_time, status, pos_device_id')
        .eq('date', today)
        .order('scan_time');
      if (error) throw new Error(error.message);

      // Tổng hợp theo giờ (6h–14h)
      const hours: Record<number, { success: number; error: number }> = {};
      for (let h = 6; h <= 14; h++) hours[h] = { success: 0, error: 0 };
      (data || []).forEach((log: any) => {
        const h = new Date(log.scan_time).getHours();
        if (hours[h]) {
          if (log.status === 'success') hours[h].success++;
          else hours[h].error++;
        }
      });
      return Object.entries(hours).map(([h, v]) => ({ hour: Number(h), ...v }));
    },
    staleTime: 30 * 1000,
    refetchInterval: 60 * 1000,
  });
}

// ── Kết nối gần đây (tổng hợp trong ngày) ────────────────────────────────────
function useTodayScansByDevice() {
  const today = format(new Date(), 'yyyy-MM-dd');
  return useQuery({
    queryKey: ['todayByDevice', today],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('scan_logs')
        .select('pos_device_id, status, scan_time, users(full_name)')
        .eq('date', today)
        .order('scan_time', { ascending: false })
        .limit(50);
      if (error) throw new Error(error.message);
      return data || [];
    },
    staleTime: 15 * 1000,
    refetchInterval: 30 * 1000,
  });
}

// ─── Mini bar chart ───────────────────────────────────────────────────────────
function HourlyBar({ hour, success, error }: { hour: number; success: number; error: number }) {
  const total = success + error;
  const maxVal = 20; // max hiển thị
  const h = Math.min(total, maxVal);
  const pct = (h / maxVal) * 100;
  const now = new Date().getHours();
  const isNow = hour === now;
  return (
    <div className="flex flex-col items-center gap-1 flex-1">
      <span className="text-[9px] text-slate-400 font-mono tabular-nums">{total > 0 ? total : ''}</span>
      <div className="relative w-full bg-slate-100 rounded-t-sm" style={{ height: 48 }}>
        <div
          className={`absolute bottom-0 w-full rounded-t-sm transition-all duration-500 ${
            isNow ? 'bg-primary' : error > 0 ? 'bg-amber-400' : 'bg-slate-300'
          }`}
          style={{ height: `${pct}%` }}
        />
      </div>
      <span className={`text-[9px] tabular-nums font-mono ${isNow ? 'text-primary font-bold' : 'text-slate-400'}`}>
        {hour}h
      </span>
    </div>
  );
}

// ─── Status badge ─────────────────────────────────────────────────────────────
function ScanStatusBadge({ status }: { status: string }) {
  const cfg: Record<string, { label: string; cls: string }> = {
    success:       { label: 'OK',         cls: 'bg-emerald-50 border-emerald-200 text-emerald-700' },
    duplicate:     { label: 'Trùng',      cls: 'bg-amber-50 border-amber-200 text-amber-700' },
    expired_qr:    { label: 'Hết hạn QR', cls: 'bg-red-50 border-red-200 text-red-700' },
    not_registered: { label: 'Chưa ĐK',  cls: 'bg-red-50 border-red-200 text-red-700' },
    inactive:      { label: 'Locked',     cls: 'bg-slate-50 border-slate-200 text-slate-600' },
  };
  const c = cfg[status] ?? { label: status, cls: 'bg-slate-50 border-slate-200 text-slate-500' };
  return (
    <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-bold ${c.cls}`}>
      {c.label}
    </span>
  );
}

// ─── Device card ──────────────────────────────────────────────────────────────
function DeviceCard({ dev }: { dev: PosDevice }) {
  const successRate = dev.total_scans > 0 ? Math.round((dev.success_scans / dev.total_scans) * 100) : 0;
  const isOnline = dev.last_scan_time
    ? (Date.now() - new Date(dev.last_scan_time).getTime()) < 2 * 60 * 60 * 1000
    : false;

  return (
    <div className="rounded-2xl border border-slate-200 bg-white shadow-sm p-5 hover:shadow-md transition-shadow">
      {/* Header */}
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className={`flex h-11 w-11 items-center justify-center rounded-2xl ${
            isOnline ? 'bg-primary/10 text-primary' : 'bg-slate-100 text-slate-400'
          }`}>
            <Monitor size={20} />
          </div>
          <div>
            <p className="font-black text-slate-800 text-sm">{dev.pos_device_id}</p>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className={`flex h-2 w-2 rounded-full ${isOnline ? 'bg-emerald-500' : 'bg-slate-300'}`} />
              <span className="text-[10px] font-semibold text-slate-400">
                {isOnline ? 'Hoạt động gần đây' : 'Không hoạt động'}
              </span>
            </div>
          </div>
        </div>
        <div className={`flex items-center gap-1 rounded-xl px-2.5 py-1 text-[11px] font-bold ${
          successRate >= 90 ? 'bg-emerald-50 text-emerald-700' :
          successRate >= 70 ? 'bg-amber-50 text-amber-700' :
          'bg-red-50 text-red-700'
        }`}>
          {successRate}% OK
        </div>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-3 gap-2 mb-4">
        <div className="text-center rounded-xl bg-slate-50 p-2.5">
          <p className="text-xl font-black text-slate-800">{dev.total_scans}</p>
          <p className="text-[10px] text-slate-400 font-medium">Tổng</p>
        </div>
        <div className="text-center rounded-xl bg-emerald-50 p-2.5">
          <p className="text-xl font-black text-emerald-700">{dev.success_scans}</p>
          <p className="text-[10px] text-emerald-600 font-medium">Thành công</p>
        </div>
        <div className="text-center rounded-xl bg-red-50 p-2.5">
          <p className="text-xl font-black text-red-700">{dev.error_scans}</p>
          <p className="text-[10px] text-red-500 font-medium">Lỗi</p>
        </div>
      </div>

      {/* Progress bar */}
      <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden mb-3">
        <div
          className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-500"
          style={{ width: `${successRate}%` }}
        />
      </div>

      {/* Last scan */}
      {dev.last_scan_time && (
        <div className="flex items-center gap-2 text-[11px] text-slate-400">
          <Clock size={11} />
          <span>Lần cuối: <strong className="text-slate-600">{format(new Date(dev.last_scan_time), 'HH:mm dd/MM')}</strong></span>
          {dev.last_user && <span>· {dev.last_user}</span>}
        </div>
      )}
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export function AdminPosDevicesPage() {
  const [days, setDays] = useState(7);
  const { data: devices, isLoading, refetch, isRefetching } = usePosDevices(days);
  const { data: hourly } = useTodayHourlyScans();
  const { data: recentLogs } = useTodayScansByDevice();
  const [search, setSearch] = useState('');

  const today = format(new Date(), 'EEEE, dd/MM/yyyy', { locale: vi });

  const filtered = useMemo(() => {
    if (!devices) return [];
    if (!search) return devices;
    const q = search.toLowerCase();
    return devices.filter(d => d.pos_device_id.toLowerCase().includes(q));
  }, [devices, search]);

  const totalToday = (hourly || []).reduce((a, h) => a + h.success + h.error, 0);
  const successToday = (hourly || []).reduce((a, h) => a + h.success, 0);

  return (
    <div className="space-y-5 max-w-[1400px] mx-auto pb-8">
      {/* ── Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-4">
        <div className="flex items-start gap-4 flex-1">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-500 to-blue-600 text-white shadow-lg shadow-cyan-200">
            <Monitor size={22} />
          </div>
          <div>
            <h1 className="text-2xl font-black text-slate-800">Thiết bị POS</h1>
            <p className="text-sm text-slate-500 mt-0.5 capitalize">{today}</p>
          </div>
        </div>
        <div className="flex items-center gap-2 self-start sm:self-auto flex-wrap">
          {[1, 7, 30].map(d => (
            <button
              key={d}
              onClick={() => setDays(d)}
              className={`rounded-xl px-3 py-2 text-xs font-bold transition-all ${
                days === d ? 'bg-primary text-white shadow-sm' : 'bg-white border border-slate-200 text-slate-600 hover:border-primary/40'
              }`}
            >
              {d === 1 ? 'Hôm nay' : `${d} ngày`}
            </button>
          ))}
          <button
            onClick={() => refetch()}
            disabled={isRefetching}
            className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-600 hover:border-primary/40 hover:text-primary shadow-sm transition-all disabled:opacity-60"
          >
            <RefreshCw size={14} className={isRefetching ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {/* ── Summary + Hourly chart ── */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-4">
        {/* Hourly bar chart */}
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="font-bold text-slate-800 text-sm">Lượt quét theo giờ — Hôm nay</p>
              <p className="text-xs text-slate-400 mt-0.5">
                Tổng <span className="font-bold text-slate-600">{totalToday}</span> lượt ·{' '}
                <span className="text-emerald-600 font-bold">{successToday}</span> thành công
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="flex h-2 w-2 relative">
                <span className="animate-ping absolute h-full w-full rounded-full bg-primary opacity-60" />
                <span className="relative rounded-full h-2 w-2 bg-primary" />
              </span>
              <span className="text-[10px] text-slate-400 font-semibold">Live</span>
            </div>
          </div>
          <div className="flex items-end gap-1">
            {(hourly || Array.from({ length: 9 }, (_, i) => ({ hour: i + 6, success: 0, error: 0 }))).map(h => (
              <HourlyBar key={h.hour} {...h} />
            ))}
          </div>
          <div className="flex items-center gap-4 mt-3 text-[10px] text-slate-400">
            <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-primary inline-block" />Giờ hiện tại</span>
            <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-amber-400 inline-block" />Có lỗi</span>
            <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-slate-300 inline-block" />Bình thường</span>
          </div>
        </div>

        {/* Recent logs */}
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 bg-slate-50">
            <div className="flex items-center gap-2">
              <Zap size={14} className="text-amber-500" />
              <span className="text-xs font-bold text-slate-700">Lịch sử gần đây</span>
            </div>
          </div>
          <div className="divide-y divide-slate-50 max-h-[200px] overflow-y-auto">
            {!recentLogs || recentLogs.length === 0 ? (
              <div className="flex items-center justify-center py-10 text-xs text-slate-400">Chưa có lượt quét</div>
            ) : (
              recentLogs.slice(0, 15).map((log: any) => (
                <div key={log.scan_id ?? Math.random()} className="flex items-center gap-3 px-4 py-2">
                  <div className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg ${log.status === 'success' ? 'bg-emerald-100' : 'bg-red-100'}`}>
                    {log.status === 'success'
                      ? <CheckCircle2 size={12} className="text-emerald-600" />
                      : <XCircle size={12} className="text-red-500" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-slate-700 truncate">{log.users?.full_name ?? log.user_id}</p>
                    <p className="text-[10px] text-slate-400">{log.pos_device_id} · {format(new Date(log.scan_time), 'HH:mm:ss')}</p>
                  </div>
                  <ScanStatusBadge status={log.status} />
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* ── Device cards ── */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <p className="font-bold text-slate-700 text-sm">
            {filtered.length} thiết bị · {days === 1 ? 'hôm nay' : `${days} ngày qua`}
          </p>
          <div className="relative">
            <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Tìm thiết bị..."
              className="rounded-xl border border-slate-200 bg-white pl-7 pr-7 py-2 text-xs text-slate-700 focus:border-primary/50 focus:outline-none transition-colors w-44"
            />
            {search && (
              <button onClick={() => setSearch('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400">
                <X size={12} />
              </button>
            )}
          </div>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="rounded-2xl border border-slate-100 bg-white p-5 animate-pulse space-y-3">
                <div className="flex gap-3">
                  <div className="h-11 w-11 rounded-2xl bg-slate-100" />
                  <div className="flex-1 space-y-2 pt-1">
                    <div className="h-3.5 bg-slate-100 rounded-full w-24" />
                    <div className="h-2.5 bg-slate-100 rounded-full w-16" />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {[1,2,3].map(j => <div key={j} className="h-14 bg-slate-100 rounded-xl" />)}
                </div>
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3 rounded-2xl border-2 border-dashed border-slate-200">
            <Monitor size={32} className="text-slate-300" />
            <p className="text-sm font-semibold text-slate-400">Chưa có dữ liệu thiết bị</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {filtered.map(dev => <DeviceCard key={dev.pos_device_id} dev={dev} />)}
          </div>
        )}
      </div>

      {/* ── Info box ── */}
      <div className="rounded-2xl border border-cyan-200 bg-cyan-50 p-4 flex items-start gap-3">
        <Wifi size={16} className="text-cyan-600 shrink-0 mt-0.5" />
        <div className="text-[11px] text-cyan-700 space-y-1 leading-relaxed">
          <p className="font-bold">Máy POS Datalogic QuickScan QW2500</p>
          <p>Chế độ: <strong>USB Keyboard (HID)</strong> · Cắm USB vào PC/POS, nhận diện như bàn phím, không cần driver.</p>
          <p>Bật <strong>Motionix Presentation Mode</strong> để tự quét khi user đưa điện thoại vào, không cần bấm cò.</p>
        </div>
      </div>
    </div>
  );
}
