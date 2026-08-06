import React, { useState, useEffect, useRef } from 'react';
import * as XLSX from 'xlsx';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import {
  UploadCloud, FileSpreadsheet, CheckCircle2, AlertCircle,
  RefreshCw, AlertTriangle, Clock, Users, UserPlus,
  Edit3, X, ChevronRight, Database, Info
} from 'lucide-react';
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import { format } from 'date-fns';
import { vi } from 'date-fns/locale';

interface SyncLog {
  sync_id: number;
  started_at: string;
  source: string;
  status: string;
  new_users_count: number;
  updated_users_count: number;
  error_count: number;
  users?: { full_name: string };
}

// ── Stat chip nhỏ ────────────────────────────────────────────────────────────
function StatChip({ label, value, color }: { label: string; value: number; color: 'green' | 'blue' | 'red' }) {
  const styles = {
    green: 'bg-emerald-50 border-emerald-200 text-emerald-700',
    blue: 'bg-blue-50 border-blue-200 text-blue-700',
    red: 'bg-red-50 border-red-200 text-red-700',
  };
  return (
    <div className={`flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${styles[color]}`}>
      {label}: <span className="font-black">{value}</span>
    </div>
  );
}

export function AdminSyncPage() {
  const [file, setFile] = useState<File | null>(null);
  const [previewData, setPreviewData] = useState<any[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [lastLog, setLastLog] = useState<SyncLog | null>(null);
  const [resultDialog, setResultDialog] = useState<{ open: boolean; data: any }>({ open: false, data: null });
  const inputRef = useRef<HTMLInputElement>(null);

  const fetchLastLog = async () => {
    const { data } = await supabase
      .from('sync_logs')
      .select('*, users(full_name)')
      .order('started_at', { ascending: false })
      .limit(1)
      .single();
    if (data) setLastLog(data);
  };

  useEffect(() => { fetchLastLog(); }, []);

  // ── Parse Excel ─────────────────────────────────────────────────────────────
  const parseFile = (selected: File) => {
    if (selected.size > 5 * 1024 * 1024) {
      toast.error('File quá lớn, vui lòng chọn file dưới 5MB');
      return;
    }
    setFile(selected);

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const bstr = evt.target?.result;
        const wb = XLSX.read(bstr, { type: 'binary' });
        const ws = wb.Sheets[wb.SheetNames[0]];
        const rawRows = XLSX.utils.sheet_to_json(ws, { header: 1 }) as any[][];

        let headerRowIdx = -1, codeIdx = -1, nameIdx = -1, deptIdx = -1, inIdx = -1;
        for (let i = 0; i < Math.min(20, rawRows.length); i++) {
          const row = rawRows[i];
          if (!row) continue;
          const codeI = row.findIndex((c: any) => typeof c === 'string' && c.trim().toLowerCase() === 'code');
          const nameI = row.findIndex((c: any) => typeof c === 'string' && c.trim().toLowerCase() === 'name');
          if (codeI !== -1 && nameI !== -1) {
            headerRowIdx = i;
            codeIdx = codeI;
            nameIdx = nameI;
            deptIdx = row.findIndex((c: any) => typeof c === 'string' && c.toLowerCase().includes('departm'));
            const workI = row.findIndex((c: any) => typeof c === 'string' && c.trim().toLowerCase() === 'work');
            if (workI !== -1) {
              inIdx = workI;
            } else if (i + 1 < rawRows.length) {
              inIdx = rawRows[i + 1].findIndex((c: any) => typeof c === 'string' && c.trim().toLowerCase() === 'in');
            }
            break;
          }
        }

        if (headerRowIdx === -1) { toast.error('Không tìm thấy cột Code và Name trong file.'); return; }

        const activeUsers = [];
        for (let i = headerRowIdx + 1; i < rawRows.length; i++) {
          if (i === headerRowIdx + 1 && !rawRows[i][codeIdx]) continue;
          const row = rawRows[i];
          if (!row || !row[codeIdx]) continue;
          const inValue = inIdx !== -1 ? row[inIdx] : null;
          if (inValue && inValue.toString().trim() !== '') {
            activeUsers.push({
              Code: row[codeIdx],
              Name: row[nameIdx],
              Department: deptIdx !== -1 ? row[deptIdx] : '',
              InTime: inValue,
            });
          }
        }
        setPreviewData(activeUsers.slice(0, 5));
      } catch (err) {
        toast.error('Không thể đọc file. Vui lòng kiểm tra định dạng Excel/CSV');
      }
    };
    reader.readAsBinaryString(selected);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (selected) parseFile(selected);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const dropped = e.dataTransfer.files?.[0];
    if (dropped) parseFile(dropped);
  };

  const handleClearFile = () => {
    setFile(null);
    setPreviewData([]);
    if (inputRef.current) inputRef.current.value = '';
  };

  const handleUpload = async () => {
    if (!file) return;
    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const { data: result, error } = await supabase.functions.invoke('sync-users-from-excel', { body: formData });
      if (error) {
        let detailedError = error.message;
        if (error.context && typeof error.context.json === 'function') {
          try { const errBody = await error.context.json(); detailedError = errBody.error || detailedError; } catch { }
        }
        throw new Error(`Đồng bộ thất bại: ${detailedError}`);
      }
      if (result?.error) throw new Error(result.error);
      setResultDialog({ open: true, data: result });
      fetchLastLog();
      handleClearFile();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setIsUploading(false);
    }
  };

  const lastLogStatusStyle = lastLog
    ? lastLog.status === 'success'
      ? { badge: 'bg-emerald-50 text-emerald-700 border-emerald-200', icon: <CheckCircle2 size={14} /> }
      : lastLog.status === 'partial_error'
        ? { badge: 'bg-amber-50 text-amber-700 border-amber-200', icon: <AlertTriangle size={14} /> }
        : { badge: 'bg-red-50 text-red-700 border-red-200', icon: <AlertCircle size={14} /> }
    : null;

  const lastLogStatusText = lastLog?.status === 'success' ? 'Thành công'
    : lastLog?.status === 'partial_error' ? 'Có lỗi một phần' : 'Thất bại';

  return (
    <div className="space-y-5 max-w-[1400px] mx-auto pb-8">
      {/* ── Page header ── */}
      <div className="flex items-start gap-4">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primary text-white shadow-lg shadow-primary/30">
          <Database size={22} />
        </div>
        <div>
          <h1 className="text-2xl font-black text-slate-800">Đồng bộ nhân sự</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Tải file Excel/CSV xuất từ SharePoint để cập nhật danh sách nhân viên
          </p>
        </div>
      </div>

      {/* ── Lần đồng bộ gần nhất ── */}
      {lastLog && (
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
          <div className="flex items-center gap-2 px-5 py-3 bg-slate-50 border-b border-slate-100">
            <Clock size={14} className="text-slate-400" />
            <span className="text-xs font-bold uppercase tracking-wide text-slate-500">Lần đồng bộ gần nhất</span>
          </div>
          <div className="px-5 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="space-y-2">
              <div className="flex items-center gap-2 flex-wrap">
                <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-bold ${lastLogStatusStyle?.badge}`}>
                  {lastLogStatusStyle?.icon}
                  {lastLogStatusText}
                </span>
                <span className="text-sm text-slate-500">
                  {format(new Date(lastLog.started_at), 'EEEE, dd/MM/yyyy · HH:mm', { locale: vi })}
                </span>
                <span className="text-sm text-slate-400">· bởi <strong className="text-slate-700">{lastLog.users?.full_name || 'Admin'}</strong></span>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <StatChip label="Mới" value={lastLog.new_users_count} color="green" />
                <StatChip label="Cập nhật" value={lastLog.updated_users_count} color="blue" />
                {lastLog.error_count > 0 && <StatChip label="Lỗi" value={lastLog.error_count} color="red" />}
              </div>
            </div>
            <button
              onClick={fetchLastLog}
              className="flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-primary transition-colors self-start sm:self-auto"
            >
              <RefreshCw size={12} /> Làm mới
            </button>
          </div>
        </div>
      )}

      {/* ── Upload card ── */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 bg-slate-50">
          <p className="font-bold text-slate-800">Tải lên File SharePoint</p>
          <p className="text-xs text-slate-500 mt-0.5">
            Chấp nhận file <strong>.xlsx</strong> hoặc <strong>.csv</strong> · Tối đa 5 MB
          </p>
        </div>

        <div className="p-6 space-y-5">
          {/* Hướng dẫn */}
          <div className="flex items-start gap-3 rounded-xl bg-primary/5 border border-primary/15 p-4">
            <Info size={15} className="text-primary shrink-0 mt-0.5" />
            <p className="text-sm text-slate-600 leading-relaxed">
              Xuất file Excel từ SharePoint List → bỏ qua các dòng không có giờ vào{' '}
              <strong className="text-slate-800">(cột "In")</strong> → hệ thống tự động thêm mới hoặc cập nhật thông tin nhân viên.
            </p>
          </div>

          {/* Drop zone */}
          {!file ? (
            <div
              onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              onClick={() => inputRef.current?.click()}
              className={`relative flex flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed cursor-pointer transition-all duration-200 py-14 ${isDragging
                  ? 'border-primary bg-primary/5 scale-[1.01]'
                  : 'border-slate-200 hover:border-primary/50 hover:bg-primary/5'
                }`}
            >
              <div className={`flex h-16 w-16 items-center justify-center rounded-2xl transition-colors ${isDragging ? 'bg-primary text-white' : 'bg-slate-100 text-slate-400'}`}>
                <UploadCloud size={28} />
              </div>
              <div className="text-center">
                <p className="text-sm font-bold text-slate-700">Kéo thả file vào đây</p>
                <p className="text-xs text-slate-400 mt-1">hoặc nhấp để chọn file từ máy tính</p>
              </div>
              <span className="text-[11px] text-slate-400 bg-slate-100 px-3 py-1 rounded-full font-medium">
                .xlsx · .csv · max 5 MB
              </span>
              <input
                ref={inputRef}
                id="file-upload"
                type="file"
                accept=".csv, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet, application/vnd.ms-excel"
                onChange={handleFileChange}
                disabled={isUploading}
                className="sr-only"
              />
            </div>
          ) : (
            /* File đã chọn */
            <div className="space-y-5">
              {/* File info bar */}
              <div className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-100">
                  <FileSpreadsheet size={18} className="text-emerald-600" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-slate-800 truncate">{file.name}</p>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {(file.size / 1024).toFixed(1)} KB · {previewData.length > 0 ? `${previewData.length} dòng hợp lệ preview` : 'Đang phân tích...'}
                  </p>
                </div>
                <button
                  onClick={handleClearFile}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-200 hover:text-slate-700 transition-colors"
                >
                  <X size={15} />
                </button>
              </div>

              {/* Preview table */}
              {previewData.length > 0 ? (
                <div className="space-y-2">
                  <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
                    Xem trước · 5 dòng hợp lệ đầu tiên
                  </p>
                  <div className="rounded-xl border border-slate-200 overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="bg-slate-50 border-b border-slate-200">
                            <th className="px-4 py-2.5 text-left text-xs font-bold uppercase tracking-wide text-slate-500">Mã NV</th>
                            <th className="px-4 py-2.5 text-left text-xs font-bold uppercase tracking-wide text-slate-500">Họ tên</th>
                            <th className="px-4 py-2.5 text-left text-xs font-bold uppercase tracking-wide text-slate-500">Phòng ban</th>
                            <th className="px-4 py-2.5 text-left text-xs font-bold uppercase tracking-wide text-slate-500">Giờ vào</th>
                          </tr>
                        </thead>
                        <tbody>
                          {previewData.map((row, idx) => (
                            <tr key={idx} className="border-b border-slate-100 last:border-0 hover:bg-slate-50 transition-colors">
                              <td className="px-4 py-2.5 font-mono text-xs font-bold text-primary">{row['Code'] || '—'}</td>
                              <td className="px-4 py-2.5 font-semibold text-slate-800">{row['Name'] || '—'}</td>
                              <td className="px-4 py-2.5 text-slate-500 text-xs">{row['Department'] || '—'}</td>
                              <td className="px-4 py-2.5">
                                <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                                  <CheckCircle2 size={10} /> {row['InTime'] || '—'}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex items-start gap-3 rounded-xl bg-amber-50 border border-amber-200 p-4">
                  <AlertTriangle size={16} className="text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-bold text-amber-800">Không tìm thấy dữ liệu hợp lệ</p>
                    <p className="text-xs text-amber-700 mt-0.5">
                      Yêu cầu nhân sự phải có giờ vào ở cột <strong>In</strong>. Bạn vẫn có thể thử đồng bộ nếu tin rằng file đúng.
                    </p>
                  </div>
                </div>
              )}

              {/* Upload button */}
              <Button
                onClick={handleUpload}
                disabled={isUploading}
                size="lg"
                className="w-full gap-2.5 rounded-xl font-bold shadow-lg shadow-primary/25"
              >
                {isUploading ? (
                  <>
                    <RefreshCw size={18} className="animate-spin" />
                    Đang đồng bộ...
                  </>
                ) : (
                  <>
                    <UploadCloud size={18} />
                    Bắt đầu đồng bộ
                  </>
                )}
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* ── Result Dialog ── */}
      <Dialog open={resultDialog.open} onOpenChange={(open) => !open && setResultDialog({ open: false, data: null })}>
        <DialogContent className="max-w-lg rounded-2xl border-slate-200 shadow-2xl p-0 overflow-hidden">
          {/* Dialog header */}
          <div className={`p-6 ${resultDialog.data?.errors?.length === 0 ? 'bg-gradient-to-br from-emerald-500 to-teal-600' : 'bg-gradient-to-br from-amber-400 to-orange-500'}`}>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2.5 text-white text-xl font-black">
                {resultDialog.data?.errors?.length === 0 ? (
                  <><CheckCircle2 size={22} /> Đồng bộ thành công!</>
                ) : (
                  <><AlertTriangle size={22} /> Hoàn tất — Có lỗi</>
                )}
              </DialogTitle>
              <DialogDescription className="text-white/80 mt-1">
                Thời gian xử lý: <strong className="text-white">{resultDialog.data?.durationMs}ms</strong>
              </DialogDescription>
            </DialogHeader>
          </div>

          <div className="p-6 space-y-5">
            {/* Stats */}
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 text-center">
                <div className="flex items-center justify-center gap-1.5 mb-1">
                  <UserPlus size={14} className="text-emerald-600" />
                  <span className="text-xs font-bold text-emerald-700 uppercase tracking-wide">Thêm mới</span>
                </div>
                <p className="text-4xl font-black text-emerald-600">{resultDialog.data?.newUsers || 0}</p>
                <p className="text-xs text-emerald-600 mt-0.5">nhân viên</p>
              </div>
              <div className="rounded-xl bg-blue-50 border border-blue-200 p-4 text-center">
                <div className="flex items-center justify-center gap-1.5 mb-1">
                  <Edit3 size={14} className="text-blue-600" />
                  <span className="text-xs font-bold text-blue-700 uppercase tracking-wide">Cập nhật</span>
                </div>
                <p className="text-4xl font-black text-blue-600">{resultDialog.data?.updatedUsers || 0}</p>
                <p className="text-xs text-blue-600 mt-0.5">nhân viên</p>
              </div>
            </div>

            {/* Error list */}
            {resultDialog.data?.errors?.length > 0 && (
              <div className="space-y-2">
                <p className="flex items-center gap-1.5 text-sm font-bold text-red-700">
                  <AlertCircle size={14} />
                  Chi tiết lỗi ({resultDialog.data.errors.length} dòng)
                </p>
                <div className="rounded-xl border border-red-200 bg-red-50 max-h-44 overflow-y-auto divide-y divide-red-100">
                  {resultDialog.data.errors.map((err: any, i: number) => (
                    <div key={i} className="flex items-start gap-2 px-3 py-2.5 text-xs">
                      <span className="font-bold text-red-700 shrink-0">Dòng {err.row}:</span>
                      <span className="text-red-600">{err.reason}</span>
                    </div>
                  ))}
                </div>
                <p className="text-xs text-slate-400 italic">
                  * Vui lòng kiểm tra file gốc tại các dòng trên và upload lại nếu cần.
                </p>
              </div>
            )}

            <Button
              className="w-full rounded-xl font-bold gap-2"
              onClick={() => setResultDialog({ open: false, data: null })}
            >
              <CheckCircle2 size={16} /> Đóng
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
