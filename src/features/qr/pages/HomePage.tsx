import { useState, useEffect } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/features/auth/AuthContext';
import { useQrToken } from '../hooks/useQrToken';
import { useTodayRegistration } from '@/features/menu/hooks/useTodayRegistration';
import { useTodayScan } from '@/features/scan/hooks/useTodayScan';
import { Button } from '@/components/ui/button';
import { AlertTriangle, Clock, RefreshCw, CheckCircle2, CalendarClock, Utensils } from 'lucide-react';

export function HomePage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { data: qrData, refetch, isFetching, error: qrError } = useQrToken();
  const { data: registration, isLoading: isLoadingReg } = useTodayRegistration();
  const { data: todayScan } = useTodayScan();

  const [timeLeft, setTimeLeft] = useState(300);
  const [progress, setProgress] = useState(100);

  useEffect(() => {
    if (!qrData?.expiresAt) return;
    const interval = setInterval(() => {
      const expiresAt = new Date(qrData.expiresAt).getTime();
      const now = Date.now();
      const remainingSeconds = Math.max(0, Math.floor((expiresAt - now) / 1000));
      setTimeLeft(remainingSeconds);
      setProgress((remainingSeconds / 300) * 100);
      if (remainingSeconds === 0 && !isFetching) refetch();
    }, 1000);
    return () => clearInterval(interval);
  }, [qrData?.expiresAt, refetch, isFetching]);

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  // Màu tiến trình theo thời gian còn lại
  const progressColor = timeLeft < 60 ? '#ef4444' : timeLeft < 120 ? '#f59e0b' : '#1E22AA';

  return (
    <div className="min-h-full bg-slate-50">
      {/* Hero section với gradient */}
      <div className="relative bg-gradient-to-br from-primary via-blue-700 to-blue-800 px-5 pt-6 pb-6 overflow-hidden">
        {/* Decorative circles */}
        <div className="absolute -top-10 -right-10 w-40 h-40 bg-white/10 rounded-full" />
        <div className="absolute top-10 -right-5 w-24 h-24 bg-white/5 rounded-full" />

        <div className="relative flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center text-white font-black text-2xl shadow-lg border border-white/30">
            {user?.full_name?.charAt(0) || user?.user_id?.charAt(0)}
          </div>
          <div>
            <p className="text-blue-200 text-sm font-medium">Nhân viên</p>
            <h2 className="text-white font-bold text-xl leading-tight">{user?.full_name || 'Người dùng'}</h2>
            <p className="text-blue-200 text-xs mt-0.5">
              Mã: {user?.user_id}
              {user?.department && ` • ${user.department}`}
            </p>
          </div>
        </div>
      </div>

      <div className="px-4 pt-4 space-y-4 pb-6">
        {/* Thông báo chưa đăng ký */}
        {!isLoadingReg && !registration && (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-start gap-3 shadow-sm">
            <div className="p-2 bg-amber-100 rounded-xl mt-0.5">
              <AlertTriangle size={18} className="text-amber-600" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-amber-900 text-sm">Chưa đăng ký bữa ăn hôm nay</p>
              <p className="text-amber-700 text-xs mt-0.5">Đăng ký ngay để không bỏ lỡ suất ăn.</p>
            </div>
            <Button
              size="sm"
              onClick={() => navigate('/register-menu')}
              className="bg-amber-500 hover:bg-amber-600 text-white text-xs px-3 h-8 shrink-0 rounded-xl"
            >
              Đăng ký
            </Button>
          </div>
        )}

        {/* Món ăn hôm nay */}
        {registration?.menu_plans && (
          <div className="bg-green-50 border border-green-200 rounded-2xl p-4 flex items-center gap-3 shadow-sm">
            <div className="w-12 h-12 rounded-xl bg-green-100 flex items-center justify-center overflow-hidden shrink-0">
              {registration.menu_plans.image_url ? (
                <img src={registration.menu_plans.image_url} alt="Menu" className="w-full h-full object-cover" />
              ) : (
                <Utensils size={20} className="text-green-600" />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1.5">
                <CheckCircle2 size={14} className="text-green-600 shrink-0" />
                <p className="text-green-700 text-xs font-medium">Đã đăng ký</p>
              </div>
              <p className="font-bold text-green-900 text-sm truncate mt-0.5">{registration.menu_plans.menu_name}</p>
              <p className="text-green-600 text-xs capitalize">
                {registration.menu_plans.menu_type === 'man' ? 'Món mặn' : registration.menu_plans.menu_type === 'chay' ? 'Món chay' : 'Đồ uống'}
              </p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate('/register-menu')}
              className="text-green-700 text-xs h-8 px-2 hover:bg-green-100 shrink-0"
            >
              <CalendarClock size={14} />
            </Button>
          </div>
        )}

        {/* Nếu đã ăn thành công thì hiện Card trạng thái thay vì QR */}
        {todayScan ? (
          <div className="bg-emerald-50 rounded-3xl shadow-md border border-emerald-100 overflow-hidden text-center p-6 mt-4">
            <div className="mx-auto w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center mb-4">
              <CheckCircle2 size={40} className="text-emerald-500" />
            </div>
            <h3 className="text-xl font-black text-emerald-900">Chúc bạn ngon miệng!</h3>
            <p className="text-emerald-700 text-sm mt-2">
              Bạn đã nhận suất ăn thành công lúc <br />
              <strong className="font-mono text-emerald-900 bg-emerald-100/50 px-2 py-1 rounded-md mt-1 inline-block">
                {new Date(todayScan.scan_time).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
              </strong>
            </p>
          </div>
        ) : (
          <div className="bg-white rounded-3xl shadow-md border border-slate-100 overflow-hidden">
            <div className="px-5 pt-5 pb-4 text-center border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-800">Mã nhận suất ăn</h3>
              <p className="text-xs text-slate-400 mt-0.5">Đưa mã này vào máy quét tại quầy</p>
            </div>

            <div className="flex flex-col items-center py-6 px-5 gap-5">
              {/* QR Code */}
              <div className="relative">
                {/* Viền neon nhẹ */}
                <div className="absolute -inset-3 rounded-2xl bg-gradient-to-br from-primary/20 via-blue-400/10 to-transparent blur-sm" />
                <div className="relative p-4 bg-white rounded-2xl shadow-sm border border-slate-100">
                  {qrError ? (
                    <div className="w-[200px] h-[200px] flex flex-col items-center justify-center text-destructive text-center gap-2">
                      <AlertTriangle size={36} />
                      <span className="text-xs">Không thể tạo mã QR. Kiểm tra kết nối.</span>
                    </div>
                  ) : qrData?.token ? (
                    <>
                      <QRCodeSVG value={qrData.token} size={200} level="M" includeMargin={false} />
                      {isFetching && (
                        <div className="absolute inset-0 bg-white/80 flex items-center justify-center rounded-2xl backdrop-blur-[2px]">
                          <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="w-[200px] h-[200px] flex items-center justify-center">
                      <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
                    </div>
                  )}
                </div>
              </div>

              {/* Đồng hồ đếm ngược */}
              <div className="w-full space-y-2">
                <div className="flex items-center justify-between px-1">
                  <span className="flex items-center gap-1.5 text-xs text-slate-400 font-medium">
                    <Clock size={12} />
                    Tự động làm mới sau
                  </span>
                  <span
                    className="text-sm font-black tabular-nums"
                    style={{ color: progressColor }}
                  >
                    {formatTime(timeLeft)}
                  </span>
                </div>

                {/* Custom progress bar */}
                <div className="relative h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="absolute left-0 top-0 h-full rounded-full transition-all duration-1000 ease-linear"
                    style={{
                      width: `${progress}%`,
                      background: `linear-gradient(to right, ${progressColor}, ${progressColor}cc)`,
                    }}
                  />
                </div>
              </div>

              {/* Nút làm mới */}
              <Button
                variant="outline"
                size="sm"
                onClick={() => refetch()}
                disabled={isFetching}
                className="w-full text-xs border-slate-200 text-slate-500 hover:bg-primary hover:text-white hover:border-primary transition-all rounded-xl h-9"
              >
                <RefreshCw size={12} className={isFetching ? 'animate-spin mr-1.5' : 'mr-1.5'} />
                Làm mới mã QR
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
