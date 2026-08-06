import { useState } from 'react';
import { NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, Users, CalendarClock, QrCode,
  MenuSquare, UserPlus, MonitorSmartphone, FileBarChart,
  Settings, LogOut, Menu, Utensils, RefreshCw, ChevronRight, X
} from 'lucide-react';
import { useAuth } from '@/features/auth/AuthContext';
import { cn } from '@/lib/utils';

const adminNavItems = [
  { name: 'Dashboard', path: '/admin', icon: LayoutDashboard, end: true },
  { name: 'Thực đơn tuần', path: '/admin/menu-plans', icon: MenuSquare },
  { name: 'Đăng ký hộ', path: '/admin/register-for-user', icon: UserPlus },
  { name: 'Đồng bộ nhân sự', path: '/admin/sync', icon: RefreshCw },
  { name: 'User có mặt', path: '/admin/users-present', icon: Users },
  { name: 'Đăng ký hôm nay', path: '/admin/today-registrations', icon: CalendarClock },
  { name: 'Quản lý QR', path: '/admin/qr-management', icon: QrCode },
  { name: 'Quản lý POS', path: '/admin/pos-devices', icon: MonitorSmartphone },
  { name: 'Báo cáo', path: '/admin/reports', icon: FileBarChart },
  { name: 'Cài đặt', path: '/admin/settings', icon: Settings },
];

const groupedNav = [
  {
    label: 'Tổng quan',
    items: adminNavItems.slice(0, 1),
  },
  {
    label: 'Vận hành',
    items: adminNavItems.slice(1, 4),
  },
  {
    label: 'Quản lý',
    items: adminNavItems.slice(4, 8),
  },
  {
    label: 'Hệ thống',
    items: adminNavItems.slice(8),
  },
];

function NavItems({ onClickItem }: { onClickItem?: () => void }) {
  return (
    <div className="flex flex-col gap-1 py-2">
      {groupedNav.map((group) => (
        <div key={group.label} className="mb-2">
          <p className="px-3 mb-1 text-[10px] font-semibold tracking-widest uppercase text-white/30">
            {group.label}
          </p>
          {group.items.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.end}
              onClick={onClickItem}
              className={({ isActive }) =>
                cn(
                  'group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200 mx-1',
                  isActive
                    ? 'bg-white/15 text-white shadow-sm backdrop-blur-sm'
                    : 'text-white/60 hover:bg-white/10 hover:text-white'
                )
              }
            >
              {({ isActive }) => (
                <>
                  <span className={cn(
                    'flex h-8 w-8 items-center justify-center rounded-lg transition-colors shrink-0',
                    isActive ? 'bg-white/20' : 'bg-white/5 group-hover:bg-white/10'
                  )}>
                    <item.icon size={16} />
                  </span>
                  <span className="flex-1 truncate">{item.name}</span>
                  {isActive && <ChevronRight size={14} className="text-white/50" />}
                </>
              )}
            </NavLink>
          ))}
        </div>
      ))}
    </div>
  );
}

function UserAvatar({ name }: { name: string }) {
  const initials = name
    .split(' ')
    .slice(-2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('');
  return (
    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/20 text-sm font-bold text-white shrink-0">
      {initials || 'A'}
    </div>
  );
}

export function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  // Lấy tên trang hiện tại
  const currentPage = adminNavItems.find((item) =>
    item.end ? location.pathname === item.path : location.pathname.startsWith(item.path)
  );

  const Sidebar = ({ mobile = false }: { mobile?: boolean }) => (
    <div className={cn(
      'flex h-full flex-col bg-gradient-to-b from-[#1E22AA] to-[#141780]',
      mobile ? 'w-72' : 'w-64'
    )}>
      {/* Logo */}
      <div className="flex items-center gap-3 px-5 py-5 border-b border-white/10">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/20 text-white shrink-0">
          <Utensils size={20} />
        </div>
        <div>
          <p className="font-black text-white text-sm leading-tight">Canteen Admin</p>
          <p className="text-white/50 text-[11px]">Quản trị hệ thống</p>
        </div>
        {mobile && (
          <button
            onClick={() => setIsMobileOpen(false)}
            className="ml-auto text-white/50 hover:text-white transition-colors"
          >
            <X size={20} />
          </button>
        )}
      </div>

      {/* Nav */}
      <div className="flex-1 overflow-y-auto px-1 scrollbar-thin scrollbar-thumb-white/20 scrollbar-track-transparent">
        <NavItems onClickItem={mobile ? () => setIsMobileOpen(false) : undefined} />
      </div>

      {/* User footer */}
      <div className="border-t border-white/10 p-4">
        <div className="flex items-center gap-3 rounded-xl bg-white/10 px-3 py-2.5 mb-3">
          <UserAvatar name={user?.full_name || user?.user_id || 'Admin'} />
          <div className="flex-1 min-w-0">
            <p className="text-white text-xs font-semibold truncate">
              {user?.full_name || user?.user_id}
            </p>
            <p className="text-white/40 text-[10px]">Administrator</p>
          </div>
          {/* Live dot */}
          <span className="flex h-2 w-2 shrink-0">
            <span className="animate-ping absolute inline-flex h-2 w-2 rounded-full bg-green-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-green-400"></span>
          </span>
        </div>
        <button
          onClick={handleLogout}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-white/60 hover:bg-white/10 hover:text-white transition-all duration-200"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/5">
            <LogOut size={14} />
          </span>
          Đăng xuất
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex flex-col shadow-xl fixed inset-y-0 left-0 z-20 w-64">
        <Sidebar />
      </aside>

      {/* Mobile Overlay */}
      {isMobileOpen && (
        <div className="fixed inset-0 z-40 md:hidden">
          <div
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
            onClick={() => setIsMobileOpen(false)}
          />
          <div className="absolute inset-y-0 left-0 flex flex-col shadow-2xl animate-in slide-in-from-left duration-300">
            <Sidebar mobile />
          </div>
        </div>
      )}

      {/* Main content */}
      <div className="flex flex-1 flex-col md:ml-64">
        {/* Topbar */}
        <header className="sticky top-0 z-10 flex h-16 items-center gap-4 border-b border-slate-200/80 bg-white/80 backdrop-blur-md px-4 lg:px-6 shadow-sm">
          {/* Mobile menu button */}
          <button
            className="md:hidden flex items-center justify-center h-9 w-9 rounded-xl text-slate-500 hover:bg-slate-100 transition-colors"
            onClick={() => setIsMobileOpen(true)}
          >
            <Menu size={20} />
          </button>

          {/* Breadcrumb */}
          <div className="flex items-center gap-2 text-sm">
            <span className="hidden sm:block text-slate-400 font-medium">Admin</span>
            {currentPage && (
              <>
                <ChevronRight size={14} className="hidden sm:block text-slate-300" />
                <span className="font-semibold text-slate-700">{currentPage.name}</span>
              </>
            )}
          </div>

          <div className="ml-auto flex items-center gap-3">
            {/* Realtime badge */}
            <div className="hidden sm:flex items-center gap-1.5 rounded-full bg-green-50 border border-green-200 px-3 py-1">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
              </span>
              <span className="text-[11px] font-semibold text-green-700">Realtime</span>
            </div>

            {/* Avatar */}
            <div className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary text-white text-xs font-bold shrink-0">
                {(user?.full_name || user?.user_id || 'A')
                  .split(' ')
                  .slice(-1)[0]?.[0]
                  ?.toUpperCase() || 'A'}
              </div>
              <span className="hidden sm:block text-sm font-medium text-slate-700 max-w-[120px] truncate">
                {user?.full_name || user?.user_id}
              </span>
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 p-4 lg:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
