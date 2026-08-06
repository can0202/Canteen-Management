import React, { useState, useEffect, useRef } from 'react';
import { supabase } from '@/lib/supabase';
import { format } from 'date-fns';
import { vi } from 'date-fns/locale';
import {
  ScanLine, CheckCircle2, XCircle, AlertCircle,
  Loader2, Wifi, WifiOff,
  LogOut, Monitor,
  ArrowLeft
} from 'lucide-react';
import { useAuth } from '@/features/auth/AuthContext';
import { useNavigate } from 'react-router-dom';

type ScanStatus =
  | 'idle'
  | 'loading'
  | 'success'
  | 'duplicate'
  | 'expired_qr'
  | 'not_registered'
  | 'inactive'
  | 'invalid_qr'
  | 'error';

interface ScanResult {
  status: ScanStatus;
  userName?: string;
  menuName?: string;
  menuType?: string;
  scannedAt?: string;
  message?: string;
}

// ── Đồng hồ hiện tại ─────────────────────────────────────────────────────────
function LiveClock() {
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const iv = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(iv);
  }, []);
  return (
    <div className="text-right">
      <p className="text-3xl font-black tabular-nums text-white/90 tracking-tight leading-none">
        {format(now, 'HH:mm:ss')}
      </p>
      <p className="text-sm text-white/50 mt-0.5 capitalize">
        {format(now, 'EEEE, dd/MM/yyyy', { locale: vi })}
      </p>
    </div>
  );
}

// ── Config mỗi trạng thái ─────────────────────────────────────────────────────
const STATUS_CONFIG: Record<ScanStatus, {
  bg: string; accent: string; iconBg: string; icon: React.ElementType;
  spin?: boolean; title: string; subtitle: string;
}> = {
  idle: {
    bg: 'bg-[#0d1117]',
    accent: 'text-white/20',
    iconBg: 'bg-white/5 border border-white/10',
    icon: ScanLine,
    title: 'ĐƯA MÃ QR VÀO ĐẦU ĐỌC',
    subtitle: 'Hệ thống sẵn sàng nhận mã...',
  },
  loading: {
    bg: 'bg-[#0d1117]',
    accent: 'text-blue-400',
    iconBg: 'bg-blue-500/10 border border-blue-500/30',
    icon: Loader2,
    spin: true,
    title: 'ĐANG XỬ LÝ...',
    subtitle: 'Vui lòng chờ trong giây lát',
  },
  success: {
    bg: 'bg-gradient-to-br from-emerald-950 via-emerald-900 to-teal-950',
    accent: 'text-emerald-300',
    iconBg: 'bg-emerald-500/20 border border-emerald-400/40',
    icon: CheckCircle2,
    title: 'THÀNH CÔNG',
    subtitle: 'Chúc bạn ngon miệng! 🍽️',
  },
  duplicate: {
    bg: 'bg-gradient-to-br from-red-950 via-red-900 to-rose-950',
    accent: 'text-red-300',
    iconBg: 'bg-red-500/20 border border-red-400/40',
    icon: AlertCircle,
    title: 'ĐÃ QUÉT RỒI',
    subtitle: 'Mã này đã được sử dụng hôm nay',
  },
  expired_qr: {
    bg: 'bg-gradient-to-br from-red-950 via-red-900 to-rose-950',
    accent: 'text-red-300',
    iconBg: 'bg-red-500/20 border border-red-400/40',
    icon: XCircle,
    title: 'MÃ QR HẾT HẠN',
    subtitle: 'Vui lòng mở app để lấy mã mới',
  },
  not_registered: {
    bg: 'bg-gradient-to-br from-red-950 via-red-900 to-rose-950',
    accent: 'text-red-300',
    iconBg: 'bg-red-500/20 border border-red-400/40',
    icon: XCircle,
    title: 'CHƯA ĐĂNG KÝ',
    subtitle: 'Bạn chưa đăng ký ăn hôm nay',
  },
  inactive: {
    bg: 'bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900',
    accent: 'text-slate-400',
    iconBg: 'bg-slate-500/20 border border-slate-400/30',
    icon: XCircle,
    title: 'TÀI KHOẢN BỊ KHÓA',
    subtitle: 'Liên hệ nhân sự để biết thêm',
  },
  invalid_qr: {
    bg: 'bg-gradient-to-br from-red-950 via-red-900 to-rose-950',
    accent: 'text-red-300',
    iconBg: 'bg-red-500/20 border border-red-400/40',
    icon: XCircle,
    title: 'MÃ KHÔNG HỢP LỆ',
    subtitle: 'Mã QR không thuộc hệ thống nhà ăn',
  },
  error: {
    bg: 'bg-gradient-to-br from-red-950 via-red-900 to-rose-950',
    accent: 'text-red-300',
    iconBg: 'bg-red-500/20 border border-red-400/40',
    icon: XCircle,
    title: 'LỖI HỆ THỐNG',
    subtitle: 'Không thể kết nối đến máy chủ',
  },
};

// ── Chip loại món ─────────────────────────────────────────────────────────────
function MenuTypePill({ type }: { type: string }) {
  const map: Record<string, { label: string; cls: string }> = {
    man: { label: '🍖 MẶN', cls: 'bg-orange-500/20 border-orange-400/40 text-orange-200' },
    chay: { label: '🥦 CHAY', cls: 'bg-emerald-500/20 border-emerald-400/40 text-emerald-200' },
    douong: { label: '🧃 UỐNG', cls: 'bg-blue-500/20 border-blue-400/40 text-blue-200' },
  };
  const c = map[type] ?? { label: type.toUpperCase(), cls: 'bg-white/10 border-white/20 text-white/70' };
  return (
    <span className={`inline-flex items-center rounded-2xl border px-6 py-2 text-2xl font-black tracking-widest ${c.cls}`}>
      {c.label}
    </span>
  );
}

// ── Pulse ring (idle animation) ───────────────────────────────────────────────
function PulseRings() {
  return (
    <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
      {[1, 2, 3].map(i => (
        <div
          key={i}
          className="absolute rounded-full border border-white/5"
          style={{
            width: `${200 + i * 100}px`,
            height: `${200 + i * 100}px`,
            animation: `ping ${1.5 + i * 0.5}s cubic-bezier(0, 0, 0.2, 1) infinite`,
            animationDelay: `${i * 0.4}s`,
          }}
        />
      ))}
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export function PosKioskPage() {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [status, setStatus] = useState<ScanStatus>('idle');
  const [result, setResult] = useState<ScanResult | null>(null);
  const [online, setOnline] = useState(navigator.onLine);

  // Lưu cấu hình mã máy POS vào localStorage để phân biệt 3 máy
  const [posDeviceId, setPosDeviceId] = useState(() => {
    return localStorage.getItem('pos_device_id') || 'POS-01';
  });

  const inputRef = useRef<HTMLInputElement>(null);
  const successAudioRef = useRef<HTMLAudioElement>(null);
  const errorAudioRef = useRef<HTMLAudioElement>(null);

  // Biến toàn cục để tích lũy phím gõ từ máy quét
  const bufferRef = useRef('');
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Theo dõi kết nối mạng
  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off); };
  }, []);

  // Luôn giữ focus vào hidden input
  useEffect(() => {
    const focus = () => inputRef.current?.focus();
    focus();
    const iv = setInterval(focus, 800);
    return () => clearInterval(iv);
  }, [status]);

  // Auto-reset về idle sau 3s
  useEffect(() => {
    if (status !== 'idle' && status !== 'loading') {
      const t = setTimeout(() => {
        setStatus('idle');
        setResult(null);
      }, 3000);
      return () => clearTimeout(t);
    }
  }, [status]);

  const playBeep = (type: 'success' | 'error') => {
    try {
      const ref = type === 'success' ? successAudioRef : errorAudioRef;
      if (ref.current) { ref.current.currentTime = 0; ref.current.play().catch(() => { }); }
    } catch { }
  };

  // Global keydown listener cho máy quét mã vạch
  useEffect(() => {
    const handleGlobalKeyDown = async (e: KeyboardEvent) => {
      // Bỏ qua nếu đang xử lý
      if (status === 'loading') return;

      // Nếu là các phím chức năng thì bỏ qua, trừ Enter
      if (e.key !== 'Enter' && e.key.length > 1) return;

      if (e.key === 'Enter') {
        e.preventDefault();
        const token = bufferRef.current.trim();
        bufferRef.current = ''; // Xóa buffer

        if (!token) return;

        setStatus('loading');
        try {
          // 2. Gọi Edge Function để validate và ghi log
          const { data, error } = await supabase.functions.invoke('validate-scan', {
            body: { token, posDeviceId: posDeviceId },
          });
          if (error) throw error;
          const res = data as ScanResult;
          setStatus(res.status);
          setResult(res);
          playBeep(res.status === 'success' ? 'success' : 'error');
        } catch (err: any) {
          setStatus('error');
          setResult({ status: 'error', message: err.message });
          playBeep('error');
        }
      } else {
        // Tích lũy phím gõ vào buffer
        bufferRef.current += e.key;

        // Tăng timeout lên 500ms để hỗ trợ các máy quét truyền dữ liệu chậm
        // hoặc bị ảnh hưởng bởi bộ gõ hệ điều hành.
        if (timeoutRef.current) clearTimeout(timeoutRef.current);
        timeoutRef.current = setTimeout(() => {
          bufferRef.current = '';
        }, 500);
      }
    };

    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => {
      window.removeEventListener('keydown', handleGlobalKeyDown);
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, [status]); // cần dependency status để không quét chồng chéo khi đang loading

  // Logout
  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  // Đổi tên máy POS
  const handleChangeDeviceId = () => {
    const newId = window.prompt('Nhập mã/tên cho máy POS này (VD: POS-01, POS-CUA-1):', posDeviceId);
    if (newId && newId.trim() !== '') {
      const formatted = newId.trim().toUpperCase();
      localStorage.setItem('pos_device_id', formatted);
      setPosDeviceId(formatted);
    }
  };

  const cfg = STATUS_CONFIG[status];
  const Icon = cfg.icon;
  const isSuccess = status === 'success';
  const isError = !['idle', 'loading', 'success'].includes(status);

  return (
    <div
      className={`relative min-h-screen w-full flex flex-col items-center justify-center overflow-hidden transition-colors duration-500 ${cfg.bg}`}
      onClick={() => inputRef.current?.focus()}
    >
      <audio ref={successAudioRef} src="/success.mp3" preload="auto" />
      <audio ref={errorAudioRef} src="/error.mp3" preload="auto" />

      {/* ── Idle pulse rings ── */}
      {status === 'idle' && <PulseRings />}

      {/* ── Top bar ── */}
      <div className="absolute top-0 left-0 right-0 flex items-center justify-between px-8 py-5 z-10">
        {/* Logo / Brand */}
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 border border-white/15">
            <span className="text-lg font-black text-white/80">🍴</span>
          </div>
          <div>
            <p className="text-sm font-black text-white/80 leading-tight">NHÀ ĂN NỘI BỘ</p>
            <p className="text-[10px] text-white/40 uppercase tracking-widest">{posDeviceId || 'POS-01'}</p>
          </div>
        </div>

        {/* Clock + Network + Exit */}
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2">
            {online
              ? <Wifi size={14} className="text-emerald-400" />
              : <WifiOff size={14} className="text-red-400" />}
            <span className={`text-xs font-bold ${online ? 'text-emerald-400' : 'text-red-400'}`}>
              {online ? 'Online' : 'Offline'}
            </span>
          </div>
          <LiveClock />
        </div>
      </div>

      {/* ── Main Content ── */}
      <div className="relative z-10 flex flex-col items-center text-center gap-8 px-8 w-full max-w-4xl">

        {/* Status Icon */}
        <div className={`relative flex items-center justify-center rounded-3xl p-8 ${cfg.iconBg} transition-all duration-300`}
          style={{ boxShadow: isSuccess ? '0 0 80px rgba(52,211,153,0.25)' : isError ? '0 0 80px rgba(239,68,68,0.2)' : 'none' }}
        >
          <Icon
            size={96}
            className={`${cfg.accent} transition-colors duration-300 ${cfg.spin ? 'animate-spin' : ''}`}
            strokeWidth={1.5}
          />
        </div>

        {/* Status text */}
        <div className="space-y-3">
          <h1 className={`text-6xl md:text-8xl font-black tracking-tight leading-none transition-colors duration-300 ${isSuccess ? 'text-emerald-300'
            : isError ? 'text-red-300'
              : status === 'loading' ? 'text-blue-300'
                : 'text-white/30'
            }`}>
            {cfg.title}
          </h1>
          <p className={`text-2xl md:text-3xl font-medium transition-colors duration-300 ${isSuccess ? 'text-emerald-200/80'
            : isError ? 'text-red-200/70'
              : 'text-white/40'
            }`}>
            {status === 'duplicate' && result?.scannedAt
              ? `Đã quét lúc ${format(new Date(result.scannedAt), 'HH:mm')}`
              : status === 'error' && result?.message
                ? result.message
                : cfg.subtitle}
          </p>
        </div>

        {/* ── Result card (success / duplicate) ── */}
        {result?.userName && (
          <div
            className={`w-full max-w-2xl rounded-3xl border p-8 backdrop-blur-sm transition-all duration-300 ${isSuccess
              ? 'bg-emerald-500/10 border-emerald-400/30 shadow-2xl shadow-emerald-900/50'
              : 'bg-red-500/10 border-red-400/20'
              }`}
          >
            <p className={`text-5xl md:text-6xl font-black mb-5 leading-tight ${isSuccess ? 'text-white' : 'text-red-200'}`}>
              {result.userName}
            </p>
            {result.menuName && isSuccess && (
              <div className="space-y-3">
                <p className="text-2xl text-white/70 font-semibold">{result.menuName}</p>
                <MenuTypePill type={result.menuType ?? ''} />
              </div>
            )}
          </div>
        )}

        {/* ── Idle guide ── */}
        {status === 'idle' && (
          <div className="flex flex-col items-center gap-3 mt-4">
            <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-6 py-3">
              <ScanLine size={20} className="text-white/30" />
              <span className="text-lg text-white/30 font-medium">Đưa điện thoại vào đầu đọc QR</span>
            </div>
          </div>
        )}
      </div>

      {/* ── Bottom bar ── */}
      <div className="absolute bottom-0 left-0 right-0 flex items-center justify-between px-8 py-4 z-10">
        <div className="flex items-center gap-2 text-white/20 text-xs">
          <span className="font-mono">Canteen Management System | Thai Viet Can</span>
        </div>
        {status !== 'idle' && status !== 'loading' && (
          <div className="flex items-center gap-2">
            <div className="h-1.5 w-32 rounded-full bg-white/10 overflow-hidden">
              <div
                className={`h-full rounded-full ${isSuccess ? 'bg-emerald-500' : 'bg-red-500'}`}
                style={{
                  width: '100%',
                  animation: 'shrink 3s linear forwards',
                }}
              />
            </div>
            <span className="text-xs text-white/30 font-medium">Tự reset...</span>
          </div>
        )}
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate('/scanner')}
            className="flex bg-white/10 items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-white/60 hover:bg-white/20 hover:text-white transition-all"
            title="Quay lại Dashboard"
          >
            <ArrowLeft size={14} />
            Quay lại Dashboard
          </button>
          <button
            onClick={handleChangeDeviceId}
            className="flex bg-white/10 items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-white/60 hover:bg-white/20 hover:text-white transition-all"
            title="Đổi tên thiết bị POS"
          >
            <Monitor size={14} />
            {posDeviceId}
          </button>
          <button
            onClick={handleLogout}
            className="flex bg-white/10 items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-white/60 hover:bg-red-500/20 hover:text-red-400 transition-all"
          >
            <LogOut size={14} />
            Đăng Xuất
          </button>

        </div>
      </div>

      {/* ── CSS animations ── */}
      <style>{`
        @keyframes shrink {
          from { width: 100%; }
          to { width: 0%; }
        }
        @keyframes ping {
          0%   { transform: scale(1); opacity: 0.4; }
          75%, 100% { transform: scale(1.8); opacity: 0; }
        }
      `}</style>
    </div>
  );
}
