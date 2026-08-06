import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Utensils, ArrowRight, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export function LoginPage() {
  const [userId, setUserId] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { login, user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (user) {
      if (user.is_first_login) {
        navigate('/reset-password', { replace: true });
      } else {
        if (user.role === 'admin') navigate('/admin', { replace: true });
        else if (user.role === 'scanner') navigate('/scanner', { replace: true });
        else navigate('/', { replace: true });
      }
    }
  }, [user, navigate]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId.trim() || !password.trim()) {
      toast.error('Vui lòng nhập đầy đủ thông tin');
      return;
    }

    setIsSubmitting(true);
    const { error } = await login(userId, password);
    setIsSubmitting(false);

    if (error) {
      toast.error('Tài khoản hoặc mật khẩu không chính xác');
    }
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
            Quản lý suất ăn<br />
            <span className="text-blue-200">thông minh & nhanh chóng</span>
          </h1>
          <p className="text-lg text-white/80 font-medium leading-relaxed mb-8">
            Hệ thống đăng ký và xác nhận suất ăn nội bộ. Đăng ký trước để đảm bảo suất ăn của bạn.
          </p>
          <div className="flex items-center gap-4 text-sm font-medium text-white/90 bg-white/10 w-fit px-5 py-3 rounded-2xl backdrop-blur-sm border border-white/10 shadow-lg">
            <ShieldCheck size={20} className="text-emerald-400" />
            Bảo mật với tài khoản nội bộ
          </div>
        </div>

        <div className="relative z-10 text-sm font-medium text-white/50">
          &copy; {new Date().getFullYear()} FGL. All rights reserved.
        </div>
      </div>

      {/* Right section - Login Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 sm:p-12 relative bg-slate-50 lg:bg-white">
        {/* Mobile background decoration */}
        <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-blue-500/5 lg:hidden pointer-events-none"></div>

        <div className="w-full max-w-[400px] relative z-10">
          {/* Mobile Logo */}
          <div className="lg:hidden flex justify-center mb-8">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-[#2D32C8] text-white shadow-xl shadow-primary/25 border border-primary/20">
              <Utensils size={32} />
            </div>
          </div>

          <div className="text-center lg:text-left mb-10">
            <h2 className="text-3xl font-black text-slate-800 tracking-tight">Chào mừng trở lại</h2>
            <p className="text-slate-500 mt-2 font-medium">Đăng nhập để quản lý suất ăn của bạn</p>
          </div>

          <form onSubmit={handleLogin} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="userId" className="text-slate-700 font-bold text-sm ml-1">Mã nhân viên</Label>
              <div className="relative">
                <Input
                  id="userId"
                  placeholder="VD: NV001"
                  value={userId}
                  onChange={(e) => setUserId(e.target.value)}
                  disabled={isSubmitting}
                  className="h-12 px-4 bg-slate-50/50 lg:bg-white border-slate-200 focus:bg-white transition-colors rounded-xl font-medium text-base shadow-sm"
                />
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between ml-1">
                <Label htmlFor="password" className="text-slate-700 font-bold text-sm">Mật khẩu</Label>
              </div>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={isSubmitting}
                  placeholder="Nhập mật khẩu"
                  className="h-12 px-4 bg-slate-50/50 lg:bg-white border-slate-200 focus:bg-white transition-colors rounded-xl font-medium pr-12 text-base shadow-sm"
                />
                <button
                  type="button"
                  className="absolute right-1 top-1 h-10 w-10 flex items-center justify-center text-slate-400 hover:text-primary hover:bg-primary/5 transition-colors rounded-lg"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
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
                  Đăng nhập
                  <ArrowRight size={18} className="opacity-70 group-hover:opacity-100 group-hover:translate-x-1 transition-all" />
                </span>
              )}
            </Button>
          </form>

          <div className="mt-8 text-center">
            <button onClick={() => navigate('/reset-password')} className="text-sm text-slate-500 font-medium">
              <span className="text-primary hover:underline cursor-pointer font-semibold transition-colors">Quên mật khẩu?</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
