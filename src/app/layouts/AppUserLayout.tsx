import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { LayoutGrid, ChefHat, ScrollText, CircleUser, Utensils } from 'lucide-react';
import { useAuth } from '@/features/auth/AuthContext';
import { cn } from '@/lib/utils';
import { useEffect, useState } from 'react';

export function AppUserLayout() {
  const { user } = useAuth();
  const location = useLocation();
  const [greeting, setGreeting] = useState('Xin chào');

  useEffect(() => {
    const hour = new Date().getHours();
    if (hour < 12) setGreeting('Chào buổi sáng');
    else if (hour < 18) setGreeting('Chào buổi chiều');
    else setGreeting('Chào buổi tối');
  }, []);

  const navItems = [
    { name: 'Trang chủ', path: '/', icon: LayoutGrid },
    { name: 'Đăng ký món', path: '/register-menu', icon: ChefHat },
    { name: 'Lịch sử', path: '/history', icon: ScrollText },
    { name: 'Cá nhân', path: '/profile', icon: CircleUser },
  ];

  return (
    <div className="flex flex-col min-h-screen bg-slate-50">

      {/* Header — white glassmorphism, chỉ thay gradient ở box logo */}
      <header className="sticky top-0 z-30 flex items-center justify-between bg-white/80 backdrop-blur-md px-4 py-3 shadow-sm border-b border-slate-200/60">
        {/* Logo với gradient background */}
        <div className="flex items-center gap-2 text-primary">
          <div
            className="p-1.5 rounded-lg flex items-center justify-center"
            style={{ background: 'linear-gradient(135deg, #1E22AA, #4b54e0)' }}
          >
            <Utensils size={18} className="text-white" />
          </div>
          <span className="font-bold text-lg tracking-tight">FGL Canteen</span>
        </div>

        {/* Greeting + Avatar */}
        <div className="flex items-center gap-3">
          <div className="flex flex-col items-end">
            <span className="text-xs text-muted-foreground">{greeting},</span>
            <span className="text-sm font-bold bg-clip-text text-transparent bg-gradient-to-r from-primary to-blue-600 truncate max-w-[120px]">
              {user?.full_name?.split(' ').pop() || user?.user_id}
            </span>
          </div>
          <NavLink to="/profile">
            {user?.avatar_url ? (
              <img src={user.avatar_url} alt="Avatar" className="h-9 w-9 rounded-full object-cover ring-2 ring-primary/20 ring-offset-2 transition-all active:scale-95" />
            ) : (
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-primary to-blue-500 text-white font-bold shadow-sm ring-2 ring-primary/20 ring-offset-2 transition-all active:scale-95">
                {user?.full_name?.charAt(0) || user?.user_id?.charAt(0)}
              </div>
            )}
          </NavLink>
        </div>
      </header>

      {/* Main Content — KHÔNG dùng overflow-hidden để tránh clip -mt trên các trang
          padding-bottom đủ để không bị nav che (nav cao 68px + safe area) */}
      <main className="flex-1 w-full max-w-md mx-auto pb-24">
        <Outlet />
      </main>

      {/* Bottom Navigation — pill active với gradient */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 bg-white/90 backdrop-blur-xl border-t border-slate-200/60 pb-[env(safe-area-inset-bottom)]"
        style={{ boxShadow: '0 -1px 0 rgba(0,0,0,0.06), 0 -8px 24px rgba(0,0,0,0.06)' }}
      >
        <div className="flex items-end justify-around h-[68px] max-w-md mx-auto px-3 pt-2 pb-2">
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === '/'}
              className="flex-1"
            >
              {({ isActive }) => (
                <div className="flex flex-col items-center justify-center gap-1 transition-all duration-200 ease-out active:scale-90">
                  {/* Pill với gradient khi active */}
                  <div
                    className={cn(
                      'flex items-center justify-center transition-all duration-250 ease-out',
                      isActive ? 'w-14 h-7 rounded-full shadow-lg' : 'w-8 h-7'
                    )}
                    style={isActive ? {
                      background: 'linear-gradient(135deg, #1E22AA 0%, #3b82f6 100%)',
                      boxShadow: '0 4px 12px rgba(30,34,170,0.35)',
                    } : undefined}
                  >
                    <item.icon
                      size={isActive ? 16 : 20}
                      strokeWidth={isActive ? 2.5 : 1.8}
                      className={isActive ? 'text-white' : 'text-slate-400'}
                    />
                  </div>
                  {/* Label */}
                  <span
                    className={cn(
                      'text-[10px] font-semibold transition-colors duration-200 leading-none',
                      isActive ? 'text-primary' : 'text-slate-400'
                    )}
                  >
                    {item.name}
                  </span>
                </div>
              )}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}
