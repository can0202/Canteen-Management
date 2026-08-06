import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { format, subDays, startOfMonth, endOfMonth, eachDayOfInterval } from 'date-fns';
import { vi } from 'date-fns/locale';
import {
  BarChart2, Download, RefreshCw, Calendar,
  Users, CheckCircle2, TrendingUp, UtensilsCrossed
} from 'lucide-react';
import * as XLSX from 'xlsx';

// ─── Hook: báo cáo theo ngày trong khoảng ────────────────────────────────────
function useReportData(from: string, to: string) {
  return useQuery({
    queryKey: ['report', from, to],
    queryFn: async () => {
      const [regsRes, scansRes] = await Promise.all([
        supabase
          .from('registrations')
          .select('date, menu_id, user_id, menu_plans(menu_type, menu_name)')
          .gte('date', from)
          .lte('date', to),
        supabase
          .from('scan_logs')
          .select('date, status, user_id, pos_device_id')
          .gte('date', from)
          .lte('date', to)
          .eq('status', 'success'),
      ]);
      if (regsRes.error) throw new Error(regsRes.error.message);
      if (scansRes.error) throw new Error(scansRes.error.message);

      // Tổng hợp theo ngày
      const dayMap = new Map<string, {
        date: string; total_reg: number; total_scan: number;
        man: number; chay: number; douong: number;
      }>();

      (regsRes.data || []).forEach((r: any) => {
        const d = r.date;
        if (!dayMap.has(d)) dayMap.set(d, { date: d, total_reg: 0, total_scan: 0, man: 0, chay: 0, douong: 0 });
        const row = dayMap.get(d)!;
        row.total_reg++;
        const t = Array.isArray(r.menu_plans) ? r.menu_plans[0]?.menu_type : r.menu_plans?.menu_type;
        if (t === 'man') row.man++;
        else if (t === 'chay') row.chay++;
        else if (t === 'douong') row.douong++;
      });

      (scansRes.data || []).forEach((s: any) => {
        const d = s.date;
        if (!dayMap.has(d)) dayMap.set(d, { date: d, total_reg: 0, total_scan: 0, man: 0, chay: 0, douong: 0 });
        dayMap.get(d)!.total_scan++;
      });

      return Array.from(dayMap.values()).sort((a, b) => a.date.localeCompare(b.date));
    },
    staleTime: 60 * 1000,
  });
}

// ─── Mini calendar heatmap ────────────────────────────────────────────────────
function DayHeatCell({ date, value, max }: { date: Date; value: number; max: number }) {
  const pct = max > 0 ? value / max : 0;
  const bg = pct === 0 ? 'bg-slate-100'
    : pct < 0.25 ? 'bg-emerald-100'
    : pct < 0.5  ? 'bg-emerald-200'
    : pct < 0.75 ? 'bg-emerald-400'
    : 'bg-emerald-600';
  const isToday = format(date, 'yyyy-MM-dd') === format(new Date(), 'yyyy-MM-dd');
  return (
    <div
      title={`${format(date, 'dd/MM/yyyy', { locale: vi })}: ${value} suất`}
      className={`aspect-square rounded-sm ${bg} ${isToday ? 'ring-2 ring-primary ring-offset-1' : ''} cursor-default`}
    />
  );
}

// ─── Download Excel ───────────────────────────────────────────────────────────
function downloadExcel(data: any[], filename: string) {
  const ws = XLSX.utils.json_to_sheet(data.map(r => ({
    'Ngày': format(new Date(r.date), 'dd/MM/yyyy'),
    'Tổng đăng ký': r.total_reg,
    'Đã ăn (quét QR)': r.total_scan,
    'Tỉ lệ (%)': r.total_reg > 0 ? Math.round((r.total_scan / r.total_reg) * 100) : 0,
    'Mặn': r.man,
    'Chay': r.chay,
    'Uống': r.douong,
  })));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Báo cáo');
  XLSX.writeFile(wb, filename);
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export function AdminReportsPage() {
  const [rangeMode, setRangeMode] = useState<'week' | 'month' | 'custom'>('month');
  const today = new Date();

  const { from, to } = useMemo(() => {
    if (rangeMode === 'week') return { from: format(subDays(today, 6), 'yyyy-MM-dd'), to: format(today, 'yyyy-MM-dd') };
    if (rangeMode === 'month') return { from: format(startOfMonth(today), 'yyyy-MM-dd'), to: format(endOfMonth(today), 'yyyy-MM-dd') };
    return { from: format(subDays(today, 29), 'yyyy-MM-dd'), to: format(today, 'yyyy-MM-dd') };
  }, [rangeMode]);

  const { data: rows, isLoading, refetch, isRefetching } = useReportData(from, to);

  // Tổng kết kỳ
  const summary = useMemo(() => {
    if (!rows || rows.length === 0) return { totalReg: 0, totalScan: 0, man: 0, chay: 0, douong: 0, days: 0 };
    return rows.reduce((acc, r) => ({
      totalReg: acc.totalReg + r.total_reg,
      totalScan: acc.totalScan + r.total_scan,
      man: acc.man + r.man,
      chay: acc.chay + r.chay,
      douong: acc.douong + r.douong,
      days: acc.days + (r.total_reg > 0 ? 1 : 0),
    }), { totalReg: 0, totalScan: 0, man: 0, chay: 0, douong: 0, days: 0 });
  }, [rows]);

  const eatRate = summary.totalReg > 0 ? Math.round((summary.totalScan / summary.totalReg) * 100) : 0;
  const maxVal = rows ? Math.max(...rows.map(r => r.total_reg), 1) : 1;

  // Lịch tháng cho heatmap
  const calDays = useMemo(() => {
    const s = startOfMonth(today);
    const e = endOfMonth(today);
    return eachDayOfInterval({ start: s, end: e });
  }, []);

  const dateMap = useMemo(() => {
    const m = new Map<string, number>();
    rows?.forEach(r => m.set(r.date, r.total_scan));
    return m;
  }, [rows]);

  const todayStr = format(today, 'MMMM yyyy', { locale: vi });

  return (
    <div className="space-y-5 max-w-[1400px] mx-auto pb-8">
      {/* ── Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-4">
        <div className="flex items-start gap-4 flex-1">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 text-white shadow-lg shadow-indigo-200">
            <BarChart2 size={22} />
          </div>
          <div>
            <h1 className="text-2xl font-black text-slate-800">Báo cáo & Thống kê</h1>
            <p className="text-sm text-slate-500 mt-0.5 capitalize">{todayStr}</p>
          </div>
        </div>
        <div className="flex items-center gap-2 self-start sm:self-auto flex-wrap">
          {(['week', 'month', 'custom'] as const).map(m => (
            <button key={m} onClick={() => setRangeMode(m)}
              className={`rounded-xl px-3 py-2 text-xs font-bold transition-all ${
                rangeMode === m ? 'bg-indigo-600 text-white shadow-sm' : 'bg-white border border-slate-200 text-slate-600 hover:border-indigo-300'
              }`}>
              {m === 'week' ? '7 ngày' : m === 'month' ? 'Tháng này' : '30 ngày'}
            </button>
          ))}
          <button
            onClick={() => rows && downloadExcel(rows, `bao-cao-${from}-${to}.xlsx`)}
            disabled={!rows || rows.length === 0}
            className="flex items-center gap-2 rounded-xl bg-emerald-600 text-white px-4 py-2 text-xs font-bold hover:bg-emerald-700 shadow-sm transition-all disabled:opacity-40"
          >
            <Download size={14} /> Excel
          </button>
          <button onClick={() => refetch()} disabled={isRefetching}
            className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-600 hover:border-indigo-300 shadow-sm transition-all disabled:opacity-60">
            <RefreshCw size={14} className={isRefetching ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {/* ── Summary stat row ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Tổng đăng ký', value: summary.totalReg, icon: Users, color: 'from-[#1E22AA] to-[#2D32C8]' },
          { label: 'Đã ăn (QR)', value: summary.totalScan, icon: CheckCircle2, color: 'from-emerald-500 to-teal-600' },
          { label: `Tỉ lệ ăn`, value: `${eatRate}%`, icon: TrendingUp, color: 'from-violet-500 to-purple-600' },
          { label: 'Ngày có đăng ký', value: summary.days, icon: Calendar, color: 'from-amber-400 to-orange-500' },
        ].map(card => (
          <div key={card.label} className={`relative overflow-hidden rounded-2xl p-5 shadow-lg text-white bg-gradient-to-br ${card.color}`}>
            <div className="absolute -right-4 -top-4 h-20 w-20 rounded-full bg-white/10" />
            <div className="relative">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/20 mb-3">
                <card.icon size={18} />
              </div>
              <p className="text-3xl font-black">{card.value}</p>
              <p className="text-xs mt-1 opacity-80 font-medium">{card.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* ── Main grid ── */}
      <div className="grid grid-cols-1 xl:grid-cols-[1fr_260px] gap-5">
        {/* Left: chart + table */}
        <div className="space-y-4">
          {/* Bar chart theo ngày */}
          <div className="rounded-2xl border border-slate-200 bg-white shadow-sm p-5">
            <p className="font-bold text-slate-800 text-sm mb-4">
              Suất ăn theo ngày · {format(new Date(from), 'dd/MM')} – {format(new Date(to), 'dd/MM/yyyy')}
            </p>
            {isLoading ? (
              <div className="h-32 flex items-center justify-center">
                <RefreshCw size={20} className="animate-spin text-slate-300" />
              </div>
            ) : (
              <div className="flex items-end gap-1 overflow-x-auto pb-2">
                {(rows || []).map(r => {
                  const regH = Math.round((r.total_reg / maxVal) * 80);
                  const scanH = Math.round((r.total_scan / maxVal) * 80);
                  return (
                    <div key={r.date} className="flex flex-col items-center gap-1 min-w-[28px] group">
                      {/* Tooltip */}
                      <div className="opacity-0 group-hover:opacity-100 absolute bg-slate-800 text-white text-[10px] px-2 py-1 rounded-lg z-10 pointer-events-none whitespace-nowrap -translate-y-full -translate-x-1/2 left-1/2 top-0 transition-opacity">
                        {format(new Date(r.date), 'dd/MM')}: {r.total_scan}/{r.total_reg}
                      </div>
                      <div className="relative flex gap-0.5 items-end" style={{ height: 80 }}>
                        <div className="w-2.5 rounded-t-sm bg-slate-200 transition-all duration-500" style={{ height: regH }} />
                        <div className="w-2.5 rounded-t-sm bg-emerald-500 transition-all duration-500" style={{ height: scanH }} />
                      </div>
                      <span className="text-[8px] text-slate-400 font-mono">
                        {format(new Date(r.date), 'dd')}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
            <div className="flex gap-4 mt-3 text-[10px] text-slate-400">
              <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-slate-200 inline-block" />Đăng ký</span>
              <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-emerald-500 inline-block" />Đã ăn</span>
            </div>
          </div>

          {/* Data table */}
          <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
            <div className="grid grid-cols-[120px_1fr_1fr_1fr_1fr_1fr_1fr] px-4 py-3 bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wide text-slate-400">
              <div>Ngày</div>
              <div className="text-right">Đăng ký</div>
              <div className="text-right">Đã ăn</div>
              <div className="text-right">Tỉ lệ</div>
              <div className="text-right">Mặn</div>
              <div className="text-right">Chay</div>
              <div className="text-right">Uống</div>
            </div>
            <div className="divide-y divide-slate-50 max-h-72 overflow-y-auto">
              {isLoading ? (
                Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="flex gap-4 px-4 py-3 animate-pulse">
                    {[1,2,3,4,5,6,7].map(j => <div key={j} className="flex-1 h-3 bg-slate-100 rounded-full" />)}
                  </div>
                ))
              ) : (rows || []).length === 0 ? (
                <div className="flex items-center justify-center py-12 text-sm text-slate-400">Không có dữ liệu</div>
              ) : (
                [...(rows || [])].reverse().map(r => {
                  const rate = r.total_reg > 0 ? Math.round((r.total_scan / r.total_reg) * 100) : 0;
                  return (
                    <div key={r.date} className="grid grid-cols-[120px_1fr_1fr_1fr_1fr_1fr_1fr] px-4 py-2.5 hover:bg-slate-50 transition-colors text-sm">
                      <div className="font-medium text-slate-700 text-xs">{format(new Date(r.date), 'EEE, dd/MM', { locale: vi })}</div>
                      <div className="text-right text-xs text-slate-600">{r.total_reg}</div>
                      <div className="text-right text-xs font-bold text-emerald-700">{r.total_scan}</div>
                      <div className={`text-right text-xs font-bold ${rate >= 90 ? 'text-emerald-600' : rate >= 70 ? 'text-amber-600' : 'text-red-500'}`}>
                        {rate}%
                      </div>
                      <div className="text-right text-xs text-orange-600">{r.man}</div>
                      <div className="text-right text-xs text-emerald-600">{r.chay}</div>
                      <div className="text-right text-xs text-blue-600">{r.douong}</div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Right: heatmap + donut */}
        <div className="space-y-4">
          {/* Heatmap tháng */}
          <div className="rounded-2xl border border-slate-200 bg-white shadow-sm p-5">
            <p className="font-bold text-slate-800 text-sm mb-3 capitalize">{format(today, 'MMMM yyyy', { locale: vi })}</p>
            <div className="grid grid-cols-7 gap-1 mb-1">
              {['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'].map(d => (
                <div key={d} className="text-center text-[9px] text-slate-400 font-bold">{d}</div>
              ))}
            </div>
            {/* Offset ngày đầu tuần */}
            <div className="grid grid-cols-7 gap-1">
              {Array.from({ length: calDays[0].getDay() }).map((_, i) => <div key={`e${i}`} />)}
              {calDays.map(d => {
                const key = format(d, 'yyyy-MM-dd');
                const val = dateMap.get(key) ?? 0;
                const maxH = Math.max(...Array.from(dateMap.values()), 1);
                return <DayHeatCell key={key} date={d} value={val} max={maxH} />;
              })}
            </div>
            <div className="flex items-center gap-2 mt-3 text-[9px] text-slate-400">
              <span>Ít</span>
              {['bg-slate-100','bg-emerald-100','bg-emerald-200','bg-emerald-400','bg-emerald-600'].map((c,i) => (
                <span key={i} className={`h-3 w-3 rounded-sm ${c}`} />
              ))}
              <span>Nhiều</span>
            </div>
          </div>

          {/* Phân loại món */}
          <div className="rounded-2xl border border-slate-200 bg-white shadow-sm p-5">
            <p className="font-bold text-slate-800 text-sm mb-4 flex items-center gap-2">
              <UtensilsCrossed size={14} className="text-slate-400" />
              Phân loại món
            </p>
            <div className="space-y-3">
              {[
                { label: 'Mặn', value: summary.man, color: 'bg-orange-400', text: 'text-orange-700' },
                { label: 'Chay', value: summary.chay, color: 'bg-emerald-500', text: 'text-emerald-700' },
                { label: 'Uống', value: summary.douong, color: 'bg-blue-500', text: 'text-blue-700' },
              ].map(item => {
                const pct = summary.totalReg > 0 ? Math.round((item.value / summary.totalReg) * 100) : 0;
                return (
                  <div key={item.label}>
                    <div className="flex justify-between text-xs mb-1">
                      <span className={`font-bold ${item.text}`}>{item.label}</span>
                      <span className="text-slate-500">{item.value} ({pct}%)</span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                      <div className={`h-full rounded-full ${item.color} transition-all duration-700`} style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
