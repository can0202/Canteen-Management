import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/features/auth/AuthContext';
import { toast } from 'sonner';
import {
  Settings, User, Lock, Shield, Bell, RefreshCw,
  Save, Eye, EyeOff, CheckCircle2, ChevronRight,
  Building2, Key, Info
} from 'lucide-react';

// ─── Section card ─────────────────────────────────────────────────────────────
function SectionCard({ title, icon: Icon, iconColor, children }: {
  title: string; icon: any; iconColor: string; children: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
      <div className="flex items-center gap-3 px-5 py-4 border-b border-slate-100 bg-slate-50">
        <div className={`flex h-8 w-8 items-center justify-center rounded-xl ${iconColor}`}>
          <Icon size={16} />
        </div>
        <p className="font-bold text-slate-800 text-sm">{title}</p>
      </div>
      <div className="p-5">{children}</div>
    </div>
  );
}

// ─── Form row ─────────────────────────────────────────────────────────────────
function FormRow({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-start gap-3 py-3 border-b border-slate-100 last:border-0">
      <div className="sm:w-44 shrink-0">
        <p className="text-sm font-semibold text-slate-700">{label}</p>
        {hint && <p className="text-[11px] text-slate-400 mt-0.5">{hint}</p>}
      </div>
      <div className="flex-1">{children}</div>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export function AdminSettingsPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  // Đổi mật khẩu
  const [pwForm, setPwForm] = useState({ current: '', newPw: '', confirm: '' });
  const [showPw, setShowPw] = useState({ current: false, newPw: false, confirm: false });
  const [pwLoading, setPwLoading] = useState(false);

  // Thông tin cá nhân admin
  const [profileForm, setProfileForm] = useState({ full_name: user?.full_name ?? '', department: user?.department ?? '' });
  const [profileLoading, setProfileLoading] = useState(false);

  // Cấu hình hệ thống
  const [sysConfig, setSysConfig] = useState({
    deadline_hour: '20',
    qr_ttl_minutes: '5',
    pos_reset_seconds: '2',
  });

  const handleChangePassword = async () => {
    if (!pwForm.current || !pwForm.newPw || !pwForm.confirm) {
      toast.error('Vui lòng điền đầy đủ thông tin');
      return;
    }
    if (pwForm.newPw !== pwForm.confirm) {
      toast.error('Mật khẩu mới không khớp');
      return;
    }
    if (pwForm.newPw.length < 6) {
      toast.error('Mật khẩu mới phải có ít nhất 6 ký tự');
      return;
    }
    setPwLoading(true);
    try {
      const { error } = await supabase.auth.updateUser({ password: pwForm.newPw });
      if (error) throw error;
      toast.success('Đổi mật khẩu thành công!');
      setPwForm({ current: '', newPw: '', confirm: '' });
    } catch (err: any) {
      toast.error('Lỗi: ' + err.message);
    } finally {
      setPwLoading(false);
    }
  };

  const handleSaveProfile = async () => {
    if (!user) return;
    setProfileLoading(true);
    try {
      const { error } = await supabase
        .from('users')
        .update({ full_name: profileForm.full_name, department: profileForm.department })
        .eq('user_id', user.user_id);
      if (error) throw error;
      toast.success('Cập nhật thông tin thành công!');
    } catch (err: any) {
      toast.error('Lỗi: ' + err.message);
    } finally {
      setProfileLoading(false);
    }
  };

  const inputCls = 'w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-700 focus:border-primary/50 focus:bg-white focus:outline-none transition-colors';

  const initials = (user?.full_name ?? 'A').split(' ').slice(-2).map(w => w[0]?.toUpperCase() ?? '').join('');

  return (
    <div className="space-y-5 max-w-[1400px] mx-auto pb-8">
      {/* ── Header ── */}
      <div className="flex items-start gap-4">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-slate-600 to-slate-800 text-white shadow-lg shadow-slate-300">
          <Settings size={22} />
        </div>
        <div>
          <h1 className="text-2xl font-black text-slate-800">Cài đặt</h1>
          <p className="text-sm text-slate-500 mt-0.5">Quản lý tài khoản và cấu hình hệ thống</p>
        </div>
      </div>

      {/* ── Admin profile card ── */}
      <div className="rounded-2xl bg-gradient-to-br from-[#1E22AA] to-[#2D32C8] p-5 text-white shadow-lg shadow-primary/20">
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white/20 text-2xl font-black">
            {initials}
          </div>
          <div className="flex-1">
            <p className="font-black text-xl">{user?.full_name ?? '—'}</p>
            <p className="text-blue-200 text-sm">{user?.user_id}</p>
            <div className="flex items-center gap-2 mt-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-white/15 border border-white/25 px-2.5 py-0.5 text-xs font-bold">
                <Shield size={10} /> Admin
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-400/20 border border-emerald-300/30 px-2.5 py-0.5 text-xs font-bold text-emerald-200">
                <CheckCircle2 size={10} /> Đang hoạt động
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className='grid grid-cols-1 xl:grid-cols-2 gap-5'>
        {/* ── Thông tin cá nhân ── */}
        <SectionCard title="Thông tin cá nhân" icon={User} iconColor="bg-blue-100 text-blue-600">
          <FormRow label="Họ và tên">
            <input
              value={profileForm.full_name}
              onChange={e => setProfileForm(f => ({ ...f, full_name: e.target.value }))}
              className={inputCls}
              placeholder="Nhập họ và tên..."
            />
          </FormRow>
          <FormRow label="Phòng ban">
            <div className="relative">
              <Building2 size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={profileForm.department}
                onChange={e => setProfileForm(f => ({ ...f, department: e.target.value }))}
                className={inputCls + ' pl-9'}
                placeholder="Phòng ban..."
              />
            </div>
          </FormRow>
          <FormRow label="Mã nhân viên" hint="Không thể thay đổi">
            <input value={user?.user_id ?? ''} disabled className={inputCls + ' opacity-50 cursor-not-allowed font-mono'} />
          </FormRow>
          <div className="pt-3">
            <button
              onClick={handleSaveProfile}
              disabled={profileLoading}
              className="flex items-center gap-2 rounded-xl bg-primary text-white px-5 py-2.5 text-sm font-bold hover:bg-primary/90 shadow-sm shadow-primary/30 transition-all disabled:opacity-60"
            >
              {profileLoading ? <RefreshCw size={14} className="animate-spin" /> : <Save size={14} />}
              Lưu thông tin
            </button>
          </div>
        </SectionCard>

        {/* ── Đổi mật khẩu ── */}
        <SectionCard title="Bảo mật & Mật khẩu" icon={Lock} iconColor="bg-amber-100 text-amber-600">
          {(['current', 'newPw', 'confirm'] as const).map(key => {
            const labels = { current: 'Mật khẩu hiện tại', newPw: 'Mật khẩu mới', confirm: 'Xác nhận mật khẩu mới' };
            const hints = { current: undefined, newPw: 'Tối thiểu 6 ký tự', confirm: undefined };
            return (
              <FormRow key={key} label={labels[key]} hint={hints[key]}>
                <div className="relative">
                  <Key size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type={showPw[key] ? 'text' : 'password'}
                    value={pwForm[key]}
                    onChange={e => setPwForm(f => ({ ...f, [key]: e.target.value }))}
                    className={inputCls + ' pl-9 pr-10'}
                    placeholder="••••••••"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw(s => ({ ...s, [key]: !s[key] }))}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {showPw[key] ? <EyeOff size={14} /> : <Eye size={14} />}
                  </button>
                </div>
              </FormRow>
            );
          })}
          <div className="pt-3">
            <button
              onClick={handleChangePassword}
              disabled={pwLoading}
              className="flex items-center gap-2 rounded-xl bg-amber-500 text-white px-5 py-2.5 text-sm font-bold hover:bg-amber-600 shadow-sm transition-all disabled:opacity-60"
            >
              {pwLoading ? <RefreshCw size={14} className="animate-spin" /> : <Lock size={14} />}
              Đổi mật khẩu
            </button>
          </div>
        </SectionCard>

        {/* ── Cấu hình hệ thống ── */}
        <SectionCard title="Cấu hình nghiệp vụ" icon={Settings} iconColor="bg-slate-100 text-slate-600">
          <FormRow label="Deadline đăng ký" hint="Giờ chốt đăng ký ăn ngày hôm sau">
            <div className="flex items-center gap-3">
              <input
                type="number"
                min={0} max={23}
                value={sysConfig.deadline_hour}
                onChange={e => setSysConfig(s => ({ ...s, deadline_hour: e.target.value }))}
                className={inputCls + ' w-24 text-center font-mono text-lg'}
              />
              <span className="text-sm text-slate-500 font-semibold">:00 hàng ngày</span>
            </div>
          </FormRow>
          <FormRow label="Thời hạn QR Token" hint="Số phút QR code còn hiệu lực">
            <div className="flex items-center gap-3">
              <input
                type="number"
                min={1} max={30}
                value={sysConfig.qr_ttl_minutes}
                onChange={e => setSysConfig(s => ({ ...s, qr_ttl_minutes: e.target.value }))}
                className={inputCls + ' w-24 text-center font-mono text-lg'}
              />
              <span className="text-sm text-slate-500 font-semibold">phút / lần</span>
            </div>
          </FormRow>
          <FormRow label="Reset màn hình POS" hint="Sau bao nhiêu giây reset về idle">
            <div className="flex items-center gap-3">
              <input
                type="number"
                min={1} max={10}
                value={sysConfig.pos_reset_seconds}
                onChange={e => setSysConfig(s => ({ ...s, pos_reset_seconds: e.target.value }))}
                className={inputCls + ' w-24 text-center font-mono text-lg'}
              />
              <span className="text-sm text-slate-500 font-semibold">giây</span>
            </div>
          </FormRow>
          <div className="flex items-start gap-2.5 mt-4 p-3 rounded-xl bg-blue-50 border border-blue-200">
            <Info size={14} className="text-blue-500 shrink-0 mt-0.5" />
            <p className="text-xs text-blue-600 leading-relaxed">
              Cấu hình này hiển thị tham khảo. Để áp dụng vào production, cần cập nhật biến môi trường trong Supabase Edge Functions.
            </p>
          </div>
        </SectionCard>

        {/* ── Thông tin ứng dụng ── */}
        <SectionCard title="Thông tin hệ thống" icon={Info} iconColor="bg-green-100 text-green-600">
          <div className="space-y-2.5">
            {[
              { label: 'Ứng dụng', value: 'Canteen Management System' },
              { label: 'Phiên bản', value: 'v1.0.0' },
              { label: 'Backend', value: 'Supabase (PostgreSQL + Auth + Realtime)' },
              { label: 'Frontend', value: 'React 18 + Vite + TypeScript + TailwindCSS' },
            ].map(item => (
              <div key={item.label} className="flex items-center justify-between py-2 border-b border-slate-100 last:border-0">
                <span className="text-sm text-slate-500">{item.label}</span>
                <span className="text-sm font-semibold text-slate-700">{item.value}</span>
              </div>
            ))}
          </div>
        </SectionCard>
      </div>
    </div>
  );
}
