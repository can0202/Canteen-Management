import { useState, useEffect } from 'react';
import { useAuth } from '@/features/auth/AuthContext';
import { useMenuPlans } from '../hooks/useMenuPlans';
import { useRegistrations } from '../hooks/useRegistrations';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { toast } from 'sonner';
import { format, startOfWeek, endOfWeek, addDays, isAfter, setHours, setMinutes, setSeconds, subDays } from 'date-fns';
import { vi } from 'date-fns/locale';

function isDeadlinePassed(dateStr: string) {
  const targetDate = new Date(dateStr);
  const deadlineDate = subDays(targetDate, 1);
  const deadline = setSeconds(setMinutes(setHours(deadlineDate, 20), 0), 0);
  return isAfter(new Date(), deadline);
}

export function RegisterMenuPage() {
  const { user } = useAuth();

  const todayDate = new Date();
  const todayStr = format(todayDate, 'yyyy-MM-dd');

  const startWeek = startOfWeek(todayDate, { weekStartsOn: 1 });
  const endWeek = endOfWeek(todayDate, { weekStartsOn: 1 });
  const startWeekStr = format(startWeek, 'yyyy-MM-dd');
  const endWeekStr = format(endWeek, 'yyyy-MM-dd');

  const { data: menuPlans, isLoading: isLoadingMenu } = useMenuPlans(startWeekStr, endWeekStr);
  const { query: { data: registrations, isLoading: isLoadingReg }, upsertMutation } = useRegistrations(user?.user_id, startWeekStr, endWeekStr);

  const [selections, setSelections] = useState<Record<string, { food?: number }>>({});

  useEffect(() => {
    if (registrations && menuPlans) {
      const newSelections: Record<string, { food?: number }> = {};

      registrations.forEach(reg => {
        const date = reg.date;
        const menuId = reg.menu_id;

        const dayMenus = menuPlans[date] || [];
        const menu = dayMenus.find(m => m.menu_id === menuId);

        if (menu) {
          if (!newSelections[date]) newSelections[date] = {};
          newSelections[date].food = menuId;
        }
      });
      setSelections(newSelections);
    }
  }, [registrations, menuPlans]);

  const handleSelect = (date: string, menuId: number) => {
    setSelections(prev => ({
      ...prev,
      [date]: { food: menuId }
    }));
  };

  const handleSaveSingle = (date: string) => {
    if (!user) return;
    const menuId = selections[date]?.food;
    if (!menuId) {
      toast.error('Vui lòng chọn 1 món ăn');
      return;
    }

    upsertMutation.mutate([{
      user_id: user.user_id,
      date: date,
      menu_id: menuId,
      reg_type: 'single',
      registered_by: user.user_id
    }], {
      onSuccess: () => toast.success('Đăng ký thành công cho ngày ' + date),
      onError: (err) => toast.error('Lỗi đăng ký: ' + err.message)
    });
  };

  const handleSaveWeekly = () => {
    if (!user) return;

    const payload: any[] = [];
    for (let i = 0; i < 7; i++) {
      const d = format(addDays(startWeek, i), 'yyyy-MM-dd');
      const menuId = selections[d]?.food;
      if (menuId && !isDeadlinePassed(d)) {
        payload.push({
          user_id: user.user_id,
          date: d,
          menu_id: menuId,
          reg_type: 'weekly',
          registered_by: user.user_id
        });
      }
    }

    if (payload.length === 0) {
      toast.error('Không có món nào mới hoặc món hợp lệ để cập nhật (do quá hạn)');
      return;
    }

    upsertMutation.mutate(payload, {
      onSuccess: () => toast.success('Cập nhật đăng ký thành công cho cả tuần'),
      onError: (err) => toast.error('Lỗi đăng ký: ' + err.message)
    });
  };

  const renderDayCard = (dateStr: string) => {
    const dayMenus = menuPlans?.[dateStr] || [];
    const locked = isDeadlinePassed(dateStr);
    const registered = registrations?.find(r => r.date === dateStr);
    const isToday = dateStr === todayStr;

    return (
      <div key={dateStr} className={`min-w-[300px] max-w-sm flex-shrink-0 flex flex-col rounded-3xl overflow-hidden shadow-sm border transition-all ${isToday ? 'border-primary/40 ring-1 ring-primary/20 bg-white' : locked ? 'border-slate-200 bg-slate-100/60' : 'border-slate-200 bg-white'}`}>
        {/* Card header */}
        <div className={`px-4 py-3 flex justify-between items-center border-b ${isToday ? 'bg-primary text-white' : locked ? 'bg-slate-200/50 text-slate-500' : 'bg-slate-50 text-slate-700'}`}>
          <div>
            <p className={`text-xs font-medium capitalize ${isToday ? 'text-blue-100' : locked ? 'text-slate-400' : 'text-slate-400'}`}>
              {isToday ? '🍽 Hôm nay' : format(new Date(dateStr), 'EEEE', { locale: vi })}
            </p>
            <p className={`text-sm font-bold ${isToday ? 'text-white' : locked ? 'text-slate-500' : 'text-slate-800'}`}>
              {format(new Date(dateStr), 'dd/MM/yyyy')}
            </p>
          </div>
          {locked ? (
            <span className="text-xs font-semibold px-2.5 py-1 bg-slate-200 text-slate-600 rounded-full">Khóa ĐK</span>
          ) : registered ? (
            <span className="text-xs font-semibold px-2.5 py-1 bg-emerald-100 text-emerald-700 rounded-full">✓ Đã ĐK</span>
          ) : (
            <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${isToday ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-500'}`}>Chưa ĐK</span>
          )}
        </div>

        <div className="flex-1 p-3 space-y-2">
          {dayMenus.length === 0 ? (
            <div className="text-sm text-slate-400 py-8 text-center border border-dashed border-slate-200 rounded-2xl">
              Chưa có thực đơn
            </div>
          ) : (
            <div className="space-y-2">
              {dayMenus.map(menu => {
                const isSelected = selections[dateStr]?.food === menu.menu_id;
                const typeLabel = menu.menu_type === 'man' ? 'Mặn' : menu.menu_type === 'chay' ? 'Chay' : 'Uống';
                const typeColor = menu.menu_type === 'man' ? 'bg-orange-100 text-orange-700' : menu.menu_type === 'chay' ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-700';

                return (
                  <button
                    key={menu.menu_id}
                    type="button"
                    disabled={locked || upsertMutation.isPending}
                    onClick={() => !locked && handleSelect(dateStr, menu.menu_id)}
                    className={`w-full flex items-center gap-3 p-3 rounded-2xl border-2 text-left transition-all duration-300 active:scale-95 ${
                      isSelected
                        ? 'border-primary bg-blue-50/80 shadow-md shadow-primary/10 ring-2 ring-primary/20'
                        : locked
                        ? 'border-slate-200 bg-slate-100/80 grayscale-[0.3]'
                        : 'border-slate-100 hover:border-primary/40 hover:bg-slate-50'
                    } ${locked ? 'cursor-not-allowed opacity-80' : 'cursor-pointer'}`}
                  >
                    <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center overflow-hidden shrink-0">
                      {menu.image_url ? (
                        <img src={menu.image_url} alt={menu.menu_name} className="w-full h-full object-cover" />
                      ) : (
                        <span className={`text-xs font-bold px-1 py-0.5 rounded-lg ${typeColor}`}>{typeLabel}</span>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className={`font-semibold text-sm truncate ${isSelected ? 'text-primary' : 'text-slate-800'}`}>{menu.menu_name}</p>
                      <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${typeColor}`}>{typeLabel}</span>
                    </div>
                    {/* Checkbox tùy chỉnh */}
                    <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-all ${
                      isSelected ? 'bg-primary border-primary ring-2 ring-primary/20' : 'border-slate-300'
                    }`}>
                      {isSelected && <div className="w-2 h-2 bg-white rounded-full shadow-sm" />}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-3 pb-3">
          <button
            disabled={locked || dayMenus.length === 0 || !selections[dateStr]?.food || upsertMutation.isPending}
            onClick={() => handleSaveSingle(dateStr)}
            className={`w-full py-3 rounded-2xl text-sm font-bold transition-all duration-200 active:scale-98 ${
              locked || !selections[dateStr]?.food || dayMenus.length === 0
                ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                : 'bg-primary text-white shadow-md shadow-primary/25 hover:bg-primary/90'
            }`}
          >
            {locked ? 'Đã hết hạn' : registered ? 'Cập nhật đăng ký' : 'Xác nhận đăng ký'}
          </button>
        </div>
      </div>
    );
  };

  if (isLoadingMenu || isLoadingReg) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
        <p className="text-sm text-slate-400">Đang tải thực đơn...</p>
      </div>
    );
  }

  return (
    <div className="min-h-full bg-slate-50">
      {/* Hero */}
      <div className="bg-gradient-to-r from-primary to-blue-700 px-5 pt-6 pb-5">
        <h1 className="text-white font-black text-xl">Đăng ký thực đơn</h1>
        <p className="text-blue-200 text-xs mt-1">
          Tuần {format(startWeek, 'dd/MM')} – {format(endWeek, 'dd/MM/yyyy')}
        </p>
      </div>

      <div className="px-4 pt-4 pb-6">
        <Tabs defaultValue="today" className="w-full">
          <TabsList className="w-full grid grid-cols-2 h-14 bg-slate-200/50 shadow-inner rounded-2xl mb-5 p-1.5 border border-slate-100">
            <TabsTrigger 
              value="today" 
              className="text-sm font-bold rounded-xl transition-all data-[state=active]:bg-gradient-to-r data-[state=active]:from-primary data-[state=active]:to-blue-700 data-[state=active]:text-white data-[state=active]:shadow-md data-[state=active]:shadow-primary/25"
            >
              Hôm nay
            </TabsTrigger>
            <TabsTrigger 
              value="week" 
              className="text-sm font-bold rounded-xl transition-all data-[state=active]:bg-gradient-to-r data-[state=active]:from-primary data-[state=active]:to-blue-700 data-[state=active]:text-white data-[state=active]:shadow-md data-[state=active]:shadow-primary/25"
            >
              Cả tuần
            </TabsTrigger>
          </TabsList>

          <TabsContent value="today" className="animate-in fade-in-50 mt-0">
            <div className="flex justify-center w-full">
              <div className="w-full max-w-sm">
                {renderDayCard(todayStr)}
              </div>
            </div>
          </TabsContent>

          <TabsContent value="week" className="animate-in fade-in-50 mt-0">
            <div className="flex justify-between items-center mb-3 px-1">
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide">Lịch thực đơn trong tuần</p>
              <button
                onClick={handleSaveWeekly}
                disabled={upsertMutation.isPending}
                className="text-xs font-bold text-white bg-primary px-4 py-2 rounded-xl shadow-sm shadow-primary/25 disabled:opacity-60 transition-all active:scale-95"
              >
                {upsertMutation.isPending ? 'Đang lưu...' : 'Lưu cả tuần'}
              </button>
            </div>
            <ScrollArea className="w-full whitespace-nowrap rounded-2xl">
              <div className="flex w-max space-x-3 pb-4">
                {Array.from({ length: 7 }).map((_, i) => {
                  const d = format(addDays(startWeek, i), 'yyyy-MM-dd');
                  return renderDayCard(d);
                })}
              </div>
              <ScrollBar orientation="horizontal" className="h-1.5 mt-1" />
            </ScrollArea>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
