import { useState } from 'react';
import { useUsers } from '../hooks/useUsers';
import { useMenuPlans } from '@/features/menu/hooks/useMenuPlans';
import { useRegistrations } from '@/features/menu/hooks/useRegistrations';
import { useAuth } from '@/features/auth/AuthContext';
import { Button } from '@/components/ui/button';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import {
  Popover, PopoverContent, PopoverTrigger
} from '@/components/ui/popover';
import {
  Command, CommandEmpty, CommandGroup,
  CommandInput, CommandItem, CommandList
} from '@/components/ui/command';
import {
  format, startOfWeek, endOfWeek, addDays,
  isAfter, setHours, setMinutes, setSeconds, subDays
} from 'date-fns';
import { vi } from 'date-fns/locale';
import { Check, ChevronsUpDown, X, UserPlus, CalendarCheck, Lock, Users, ChevronRight, Utensils } from 'lucide-react';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

// ── Kiểm tra đã qua deadline đăng ký chưa (trước 20:00 ngày hôm trước) ──────
function isDeadlinePassed(dateStr: string) {
  const targetDate = new Date(dateStr);
  const deadlineDate = subDays(targetDate, 1);
  const deadline = setSeconds(setMinutes(setHours(deadlineDate, 20), 0), 0);
  return isAfter(new Date(), deadline);
}

// ── Màu theo loại món ────────────────────────────────────────────────────────
function getTypeStyle(type: string) {
  if (type === 'man') return { label: 'Mặn', bg: 'bg-orange-50', text: 'text-orange-600', border: 'border-orange-200', dot: 'bg-orange-400' };
  if (type === 'chay') return { label: 'Chay', bg: 'bg-emerald-50', text: 'text-emerald-600', border: 'border-emerald-200', dot: 'bg-emerald-400' };
  return { label: 'Uống', bg: 'bg-blue-50', text: 'text-blue-600', border: 'border-blue-200', dot: 'bg-blue-400' };
}

// ── Avatar chữ cái ─────────────────────────────────────────────────────────
function UserAvatar({ name, size = 'md' }: { name: string; size?: 'sm' | 'md' }) {
  const initials = name.split(' ').slice(-2).map(w => w[0]?.toUpperCase() ?? '').join('');
  const sizeClass = size === 'sm' ? 'h-7 w-7 text-[11px]' : 'h-9 w-9 text-sm';
  return (
    <div className={`flex shrink-0 items-center justify-center rounded-xl bg-primary/10 font-bold text-primary ${sizeClass}`}>
      {initials || '?'}
    </div>
  );
}

// ── Step indicator ────────────────────────────────────────────────────────────
function StepBadge({ step, label, done }: { step: number; label: string; done?: boolean }) {
  return (
    <div className="flex items-center gap-2">
      <div className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-black ${done ? 'bg-emerald-500 text-white' : 'bg-primary text-white'}`}>
        {done ? <Check size={12} /> : step}
      </div>
      <span className="font-bold text-slate-700 text-sm">{label}</span>
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export function AdminRegisterOnBehalfPage() {
  const { user: adminUser } = useAuth();
  const { data: users, isLoading: isLoadingUsers } = useUsers();

  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);
  const [isUsersOpen, setIsUsersOpen] = useState(false);

  const todayDate = new Date();
  const startWeek = startOfWeek(todayDate, { weekStartsOn: 1 });
  const endWeek = endOfWeek(todayDate, { weekStartsOn: 1 });
  const startWeekStr = format(startWeek, 'yyyy-MM-dd');
  const endWeekStr = format(endWeek, 'yyyy-MM-dd');

  const { data: menuPlans, isLoading: isLoadingMenu } = useMenuPlans(startWeekStr, endWeekStr);
  const [selections, setSelections] = useState<Record<string, { food?: number }>>({});

  const { upsertMutation } = useRegistrations(undefined, startWeekStr, endWeekStr);

  const handleSelectMenu = (date: string, menuId: number) => {
    setSelections(prev => ({ ...prev, [date]: { food: menuId } }));
  };

  const handleClearDate = (date: string) => {
    setSelections(prev => {
      const next = { ...prev };
      delete next[date];
      return next;
    });
  };

  const handleToggleUser = (userId: string) => {
    setSelectedUserIds(prev =>
      prev.includes(userId) ? prev.filter(id => id !== userId) : [...prev, userId]
    );
  };

  const handleRemoveUser = (userId: string) => {
    setSelectedUserIds(prev => prev.filter(id => id !== userId));
  };

  // Đếm số ngày hợp lệ đã chọn món
  const validSelectionCount = Object.keys(selections).filter(date => {
    const menuId = selections[date]?.food;
    return menuId && !isDeadlinePassed(date);
  }).length;

  const totalSuats = selectedUserIds.length * validSelectionCount;

  const handleSaveBulk = () => {
    if (selectedUserIds.length === 0) {
      toast.error('Vui lòng chọn ít nhất 1 nhân viên');
      return;
    }
    const payload: any[] = [];
    selectedUserIds.forEach(userId => {
      Object.keys(selections).forEach(date => {
        const menuId = selections[date]?.food;
        if (menuId && !isDeadlinePassed(date)) {
          payload.push({
            user_id: userId,
            date,
            menu_id: menuId,
            reg_type: 'single',
            registered_by: adminUser?.user_id,
          });
        }
      });
    });
    if (payload.length === 0) {
      toast.error('Vui lòng chọn ít nhất 1 món ăn hợp lệ (chưa quá hạn)');
      return;
    }
    upsertMutation.mutate(payload, {
      onSuccess: () => {
        toast.success(`Đã đăng ký thành công cho ${selectedUserIds.length} nhân viên · ${payload.length} suất ăn`);
        setSelections({});
      },
      onError: (err) => toast.error('Lỗi khi lưu: ' + err.message),
    });
  };

  return (
    <div className="space-y-5 max-w-[1400px] mx-auto pb-8">
      {/* ── Page header ── */}
      <div className="flex items-start gap-4">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primary text-white shadow-lg shadow-primary/30">
          <UserPlus size={22} />
        </div>
        <div>
          <h1 className="text-2xl font-black text-slate-800">Đăng ký hộ nhân viên</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Chọn nhân viên & gán món ăn hàng loạt cho tuần{' '}
            <span className="font-semibold text-slate-700">
              {format(startWeek, 'dd/MM')} – {format(endWeek, 'dd/MM/yyyy')}
            </span>
          </p>
        </div>
      </div>

      {/* ── STEP 1: Chọn nhân viên ── */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        {/* Card header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50">
          <StepBadge step={1} label="Chọn nhân viên" done={selectedUserIds.length > 0} />
          {selectedUserIds.length > 0 && (
            <span className="text-xs font-semibold text-primary bg-primary/10 border border-primary/20 px-2.5 py-1 rounded-full">
              {selectedUserIds.length} đã chọn
            </span>
          )}
        </div>

        <div className="p-6 space-y-4">
          {/* Combobox tìm nhân viên */}
          <Popover open={isUsersOpen} onOpenChange={setIsUsersOpen}>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                role="combobox"
                aria-expanded={isUsersOpen}
                disabled={isLoadingUsers}
                className="w-full sm:w-80 justify-between border-slate-200 hover:border-primary/40 hover:bg-primary/5 rounded-xl h-11"
              >
                <div className="flex items-center gap-2">
                  <Users size={15} className="text-slate-400 shrink-0" />
                  <span className={selectedUserIds.length > 0 ? 'text-slate-700 font-medium' : 'text-slate-400'}>
                    {isLoadingUsers
                      ? 'Đang tải...'
                      : selectedUserIds.length > 0
                        ? `Đã chọn ${selectedUserIds.length} nhân viên`
                        : 'Tìm & chọn nhân viên...'}
                  </span>
                </div>
                <ChevronsUpDown size={14} className="text-slate-400" />
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-[380px] max-w-[92vw] p-0 rounded-xl shadow-xl border border-slate-200" align="start">
              <Command className="rounded-xl">
                <div className="border-b border-slate-100 px-3 py-2">
                  <CommandInput placeholder="Tìm theo tên, phòng ban..." className="border-0 h-9 p-0 focus-visible:ring-0 text-sm" />
                </div>
                <CommandList>
                  <CommandEmpty className="py-6 text-center text-sm text-slate-400">
                    Không tìm thấy nhân viên.
                  </CommandEmpty>
                  <CommandGroup className="max-h-[260px] overflow-y-auto p-1.5">
                    {users?.map((u: any) => {
                      const isSelected = selectedUserIds.includes(u.user_id);
                      return (
                        <CommandItem
                          key={u.user_id}
                          value={`${u.full_name} ${u.department} ${u.user_id}`}
                          onSelect={() => handleToggleUser(u.user_id)}
                          className={cn(
                            'flex items-center gap-3 rounded-xl px-3 py-2.5 cursor-pointer transition-colors',
                            isSelected ? 'bg-primary/8 text-primary' : 'hover:bg-slate-50'
                          )}
                        >
                          <UserAvatar name={u.full_name || u.user_id} size="sm" />
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-semibold text-slate-800 truncate">{u.full_name}</p>
                            <p className="text-xs text-slate-400 truncate">{u.department} · {u.user_id}</p>
                          </div>
                          <div className={cn(
                            'flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2 transition-colors',
                            isSelected ? 'border-primary bg-primary' : 'border-slate-200'
                          )}>
                            {isSelected && <Check size={11} className="text-white" strokeWidth={3} />}
                          </div>
                        </CommandItem>
                      );
                    })}
                  </CommandGroup>
                </CommandList>
              </Command>
            </PopoverContent>
          </Popover>

          {/* Tags nhân viên đã chọn */}
          {selectedUserIds.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
                  Nhân viên đã chọn
                </p>
                <button
                  onClick={() => setSelectedUserIds([])}
                  className="text-xs text-red-500 hover:text-red-700 font-medium transition-colors"
                >
                  Xóa tất cả
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {selectedUserIds.map(id => {
                  const u = users?.find((user: any) => user.user_id === id);
                  return (
                    <div
                      key={id}
                      className="flex items-center gap-2 rounded-xl border border-primary/20 bg-primary/8 px-2.5 py-1.5 transition-colors hover:bg-primary/15"
                    >
                      <UserAvatar name={u?.full_name || id} size="sm" />
                      <span className="text-sm font-semibold text-primary">{u?.full_name || id}</span>
                      <button
                        onClick={() => handleRemoveUser(id)}
                        className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-primary/50 hover:bg-primary/20 hover:text-primary transition-colors"
                      >
                        <X size={11} />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ── STEP 2: Chọn món ── */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        {/* Card header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50">
          <StepBadge step={2} label="Chọn món ăn trong tuần" done={validSelectionCount > 0} />
          {validSelectionCount > 0 && (
            <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-full">
              {validSelectionCount} ngày đã chọn
            </span>
          )}
        </div>

        <div className="p-6">
          {isLoadingMenu ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {Array.from({ length: 7 }).map((_, i) => (
                <div key={i} className="rounded-xl border border-slate-100 bg-slate-50 h-48 animate-pulse" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {Array.from({ length: 7 }).map((_, i) => {
                const d = addDays(startWeek, i);
                const dateStr = format(d, 'yyyy-MM-dd');
                const dayMenus = menuPlans?.[dateStr] || [];
                const locked = isDeadlinePassed(dateStr);
                const selectedMenuId = selections[dateStr]?.food;
                const isWeekend = i >= 5;

                return (
                  <div
                    key={dateStr}
                    className={cn(
                      'rounded-xl border overflow-hidden transition-all duration-200',
                      locked
                        ? 'border-slate-200 bg-slate-50 opacity-70'
                        : selectedMenuId
                          ? 'border-emerald-300 shadow-md shadow-emerald-100'
                          : 'border-slate-200 bg-white hover:border-primary/40 hover:shadow-sm'
                    )}
                  >
                    {/* Day header */}
                    <div className={cn(
                      'px-3 py-2.5 border-b flex items-center justify-between',
                      locked
                        ? 'bg-slate-100 border-slate-200'
                        : selectedMenuId
                          ? 'bg-emerald-50 border-emerald-200'
                          : isWeekend
                            ? 'bg-slate-50 border-slate-100'
                            : 'bg-primary/5 border-primary/10'
                    )}>
                      <div>
                        <p className={cn(
                          'text-xs font-bold uppercase tracking-wide capitalize',
                          locked ? 'text-slate-400' : selectedMenuId ? 'text-emerald-700' : 'text-primary'
                        )}>
                          {format(d, 'EEEE', { locale: vi })}
                        </p>
                        <p className="text-[10px] text-slate-400 mt-0.5">{format(d, 'dd/MM/yyyy')}</p>
                      </div>
                      {locked ? (
                        <div className="flex items-center gap-1 text-slate-400 bg-slate-200 rounded-lg px-2 py-0.5">
                          <Lock size={10} />
                          <span className="text-[10px] font-bold">Khóa</span>
                        </div>
                      ) : selectedMenuId ? (
                        <button
                          onClick={() => handleClearDate(dateStr)}
                          className="flex items-center gap-1 text-emerald-600 hover:text-red-500 transition-colors"
                          title="Bỏ chọn"
                        >
                          <X size={13} />
                        </button>
                      ) : null}
                    </div>

                    {/* Menu items */}
                    <div className="p-3">
                      {dayMenus.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-6 gap-1.5">
                          <Utensils size={18} className="text-slate-300" />
                          <p className="text-xs text-slate-400 text-center">Chưa có thực đơn</p>
                        </div>
                      ) : (
                        <RadioGroup
                          value={selectedMenuId?.toString() || ''}
                          onValueChange={val => handleSelectMenu(dateStr, parseInt(val))}
                          disabled={locked}
                          className="space-y-2"
                        >
                          {dayMenus.map((menu: any) => {
                            const typeStyle = getTypeStyle(menu.menu_type);
                            const isChecked = selectedMenuId === menu.menu_id;
                            return (
                              <label
                                key={menu.menu_id}
                                htmlFor={`menu-${dateStr}-${menu.menu_id}`}
                                className={cn(
                                  'flex items-start gap-2.5 rounded-xl border p-2.5 cursor-pointer transition-all duration-150',
                                  locked ? 'cursor-not-allowed opacity-60' : '',
                                  isChecked
                                    ? 'border-emerald-300 bg-emerald-50'
                                    : 'border-transparent hover:border-slate-200 hover:bg-slate-50'
                                )}
                              >
                                <RadioGroupItem
                                  value={menu.menu_id.toString()}
                                  id={`menu-${dateStr}-${menu.menu_id}`}
                                  className="mt-0.5 text-emerald-600 border-slate-300 shrink-0"
                                />
                                <div className="flex-1 min-w-0">
                                  <p className="text-sm font-semibold text-slate-800 leading-snug line-clamp-2">
                                    {menu.menu_name}
                                  </p>
                                  <span className={cn(
                                    'inline-flex items-center gap-1 mt-1 text-[10px] font-bold px-1.5 py-0.5 rounded-full border',
                                    typeStyle.bg, typeStyle.text, typeStyle.border
                                  )}>
                                    <span className={cn('h-1.5 w-1.5 rounded-full', typeStyle.dot)} />
                                    {typeStyle.label}
                                  </span>
                                </div>
                              </label>
                            );
                          })}
                        </RadioGroup>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* ── Summary + Submit ── */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm p-5">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          {/* Summary */}
          <div className="flex items-center gap-6">
            <div className="text-center">
              <p className="text-2xl font-black text-primary">{selectedUserIds.length}</p>
              <p className="text-xs text-slate-400 mt-0.5">nhân viên</p>
            </div>
            <ChevronRight size={16} className="text-slate-300 shrink-0" />
            <div className="text-center">
              <p className="text-2xl font-black text-emerald-600">{validSelectionCount}</p>
              <p className="text-xs text-slate-400 mt-0.5">ngày chọn món</p>
            </div>
            <ChevronRight size={16} className="text-slate-300 shrink-0" />
            <div className="text-center">
              <p className="text-2xl font-black text-slate-800">{totalSuats}</p>
              <p className="text-xs text-slate-400 mt-0.5">suất ăn tổng</p>
            </div>
          </div>

          {/* Button */}
          <Button
            size="lg"
            onClick={handleSaveBulk}
            disabled={upsertMutation.isPending || selectedUserIds.length === 0 || validSelectionCount === 0}
            className="w-full sm:w-auto gap-2.5 rounded-xl px-8 shadow-lg shadow-primary/25 font-bold text-base"
          >
            {upsertMutation.isPending ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Đang lưu...
              </>
            ) : (
              <>
                <CalendarCheck size={18} />
                Thực hiện đăng ký
              </>
            )}
          </Button>
        </div>

        {selectedUserIds.length > 0 && validSelectionCount > 0 && (
          <p className="mt-3 text-xs text-slate-400 border-t border-slate-100 pt-3">
            Sẽ tạo{' '}
            <span className="font-bold text-slate-600">{totalSuats} suất ăn</span>{' '}
            cho{' '}
            <span className="font-bold text-slate-600">{selectedUserIds.length} nhân viên</span>{' '}
            trên{' '}
            <span className="font-bold text-slate-600">{validSelectionCount} ngày</span>.
            Nhân viên đã đăng ký sẽ được cập nhật.
          </p>
        )}
      </div>
    </div>
  );
}
