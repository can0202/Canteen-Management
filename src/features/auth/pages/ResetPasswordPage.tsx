import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Utensils, ArrowRight, ShieldCheck, LockKeyhole } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { supabase } from '@/lib/supabase';

export function ResetPasswordPage() {
  const { user, changePassword } = useAuth();
  const navigate = useNavigate();

  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showOldPassword, setShowOldPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isFirstLogin = user?.is_first_login ?? false;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isFirstLogin && !oldPassword.trim()) {
      toast.error('Vui lòng nhập mật khẩu hiện tại');
      return;
    }
    if (newPassword.length < 6) {
      toast.error('Mật khẩu mới phải có ít nhất 6 ký tự');
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error('Mật khẩu xác nhận không khớp');
      return;
    }

    setIsSubmitting(true);

    if (!isFirstLogin && user) {
      const email = `${user.user_id}@hirdaramani.com`;
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password: oldPassword
      });
      if (signInError) {
        toast.error('Mật khẩu hiện tại không chính xác');
        setIsSubmitting(false);
        return;
      }
    }

    const { error } = await changePassword(newPassword);

    if (error) {
      toast.error('Có lỗi xảy ra: ' + error);
      setIsSubmitting(false);
      return;
    }

    if (user && isFirstLogin) {
      await supabase.from('users').update({ is_first_login: false }).eq('user_id', user.user_id);
    }

    toast.success('Đổi mật khẩu thành công');
    setIsSubmitting(false);

    if (user?.role === 'admin') navigate('/admin', { replace: true });
    else if (user?.role === 'scanner') navigate('/pos', { replace: true });
    else navigate('/', { replace: true });
  };

  return (
    <div className="flex min-h-screen bg-white">
      {/* Left section - Branding/Image (hidden on small screens) */}
      <div className="hidden lg:flex w-1/2 bg-gradient-to-br from-primary via-[#2D32C8] to-[#4046E0] p-12 text-white flex-col justify-between relative overflow-hidden">
        {/* Background decorations */}
        <div className="absolute top-[-10%] right-[-10%] w-[500px] h-[500px] rounded-full bg-white/5 blur-3xl pointer-events-none"></div>
        <div className="absolute bottom-[-10%] left-[-10%] w-[400px] h-[400px] rounded-full bg-white/10 blur-3xl pointer-events-none"></div>

        <div className="relative z-10">
          <div className="flex items-center gap-3 font-bold text-2xl tracking-tight">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/20 backdrop-blur-md shadow-lg border border-white/10">
              <Utensils size={24} className="text-white" />
            </div>
            FGL Canteen
          </div>
        </div>

        <div className="relative z-10 max-w-lg">
          <h1 className="text-4xl lg:text-5xl font-black mb-6 leading-tight">
            Bảo mật tài khoản<br />
            <span className="text-blue-200">an toàn & đáng tin cậy</span>
          </h1>
          <p className="text-lg text-white/80 font-medium leading-relaxed mb-8">
            Việc bảo mật tài khoản giúp bảo vệ thông tin và quyền lợi suất ăn của cá nhân bạn.
          </p>
          <div className="flex items-center gap-4 text-sm font-medium text-white/90 bg-white/10 w-fit px-5 py-3 rounded-2xl backdrop-blur-sm border border-white/10 shadow-lg">
            <ShieldCheck size={20} className="text-emerald-400" />
            Bảo vệ dữ liệu cá nhân
          </div>
        </div>

        <div className="relative z-10 text-sm font-medium text-white/50">
          &copy; {new Date().getFullYear()} FGL. All rights reserved.
        </div>
      </div>

      {/* Right section - Reset Password Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 sm:p-12 relative bg-slate-50 lg:bg-white">
        {/* Mobile background decoration */}
        <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-blue-500/5 lg:hidden pointer-events-none"></div>

        <div className="w-full max-w-[400px] relative z-10">
          {/* Mobile Logo */}
          <div className="lg:hidden flex justify-center mb-8">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-[#2D32C8] text-white shadow-xl shadow-primary/25 border border-primary/20">
              <LockKeyhole size={32} />
            </div>
          </div>

          <div className="text-center lg:text-left mb-10">
            <h2 className="text-3xl font-black text-slate-800 tracking-tight">Đặt lại mật khẩu</h2>
            <p className="text-slate-500 mt-2 font-medium">
              {isFirstLogin
                ? 'Bạn cần đổi mật khẩu trong lần đăng nhập đầu tiên'
                : 'Thay đổi mật khẩu cá nhân của bạn'}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {!isFirstLogin && (
              <div className="space-y-2">
                <div className="flex items-center justify-between ml-1">
                  <Label htmlFor="oldPassword" className="text-slate-700 font-bold text-sm">Mật khẩu hiện tại</Label>
                </div>
                <div className="relative">
                  <Input
                    id="oldPassword"
                    type={showOldPassword ? 'text' : 'password'}
                    value={oldPassword}
                    onChange={(e) => setOldPassword(e.target.value)}
                    disabled={isSubmitting}
                    placeholder="Nhập mật khẩu hiện tại"
                    className="h-12 px-4 bg-slate-50/50 lg:bg-white border-slate-200 focus:bg-white transition-colors rounded-xl font-medium pr-12 text-base shadow-sm"
                  />
                  <button
                    type="button"
                    className="absolute right-1 top-1 h-10 w-10 flex items-center justify-center text-slate-400 hover:text-primary hover:bg-primary/5 transition-colors rounded-lg"
                    onClick={() => setShowOldPassword(!showOldPassword)}
                  >
                    {showOldPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>
            )}

            <div className="space-y-2">
              <div className="flex items-center justify-between ml-1">
                <Label htmlFor="newPassword" className="text-slate-700 font-bold text-sm">Mật khẩu mới</Label>
              </div>
              <div className="relative">
                <Input
                  id="newPassword"
                  type={showNewPassword ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  disabled={isSubmitting}
                  placeholder="Nhập mật khẩu mới"
                  className="h-12 px-4 bg-slate-50/50 lg:bg-white border-slate-200 focus:bg-white transition-colors rounded-xl font-medium pr-12 text-base shadow-sm"
                />
                <button
                  type="button"
                  className="absolute right-1 top-1 h-10 w-10 flex items-center justify-center text-slate-400 hover:text-primary hover:bg-primary/5 transition-colors rounded-lg"
                  onClick={() => setShowNewPassword(!showNewPassword)}
                >
                  {showNewPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between ml-1">
                <Label htmlFor="confirmPassword" className="text-slate-700 font-bold text-sm">Xác nhận mật khẩu mới</Label>
              </div>
              <div className="relative">
                <Input
                  id="confirmPassword"
                  type={showConfirmPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  disabled={isSubmitting}
                  placeholder="Nhập lại mật khẩu mới"
                  className="h-12 px-4 bg-slate-50/50 lg:bg-white border-slate-200 focus:bg-white transition-colors rounded-xl font-medium pr-12 text-base shadow-sm"
                />
                <button
                  type="button"
                  className="absolute right-1 top-1 h-10 w-10 flex items-center justify-center text-slate-400 hover:text-primary hover:bg-primary/5 transition-colors rounded-lg"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                >
                  {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <Button
              type="submit"
              className="w-full h-12 text-base font-bold rounded-xl mt-8 shadow-lg shadow-primary/25 hover:shadow-primary/40 transition-all hover:-translate-y-0.5 group bg-gradient-to-r from-primary to-[#2D32C8]"
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <span className="flex items-center gap-2">
                  <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                  Đang xử lý...
                </span>
              ) : (
                <span className="flex items-center gap-2 justify-center w-full">
                  Đổi mật khẩu
                  <ArrowRight size={18} className="opacity-70 group-hover:opacity-100 group-hover:translate-x-1 transition-all" />
                </span>
              )}
            </Button>
          </form>
          <div className="mt-8 text-center">
            <button onClick={() => navigate('/login')} className="text-sm text-slate-500 font-medium">
              <span className="text-primary hover:underline cursor-pointer font-semibold transition-colors">Quay lại trang đăng nhập</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
