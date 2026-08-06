import React, { useState } from 'react';
import { useAdminMenuPlans } from '../hooks/useAdminMenuPlans';
import { Button } from '@/components/ui/button';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
  DialogFooter, DialogDescription
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { format, startOfWeek, endOfWeek, addDays, subWeeks, addWeeks } from 'date-fns';
import { vi } from 'date-fns/locale';
import type { MenuPlan } from '@/types';
import { toast } from 'sonner';
import {
  ChevronLeft, ChevronRight, Copy, Plus, Trash2,
  Edit, CalendarDays, Eye, EyeOff, Hash, ImageIcon, X
} from 'lucide-react';

// ── Loại món ────────────────────────────────────────────────────────────────
const MENU_TYPES = [
  {
    id: 'man',
    label: 'Món Mặn',
    short: 'Mặn',
    gradient: 'from-orange-500 to-red-500',
    bg: 'bg-orange-50',
    border: 'border-orange-200',
    text: 'text-orange-700',
    dot: 'bg-orange-400',
    iconBg: 'bg-orange-100',
  },
  {
    id: 'chay',
    label: 'Món Chay',
    short: 'Chay',
    gradient: 'from-emerald-500 to-teal-500',
    bg: 'bg-emerald-50',
    border: 'border-emerald-200',
    text: 'text-emerald-700',
    dot: 'bg-emerald-400',
    iconBg: 'bg-emerald-100',
  },
  {
    id: 'douong',
    label: 'Đồ Uống',
    short: 'Uống',
    gradient: 'from-blue-500 to-indigo-500',
    bg: 'bg-blue-50',
    border: 'border-blue-200',
    text: 'text-blue-700',
    dot: 'bg-blue-400',
    iconBg: 'bg-blue-100',
  },
];

// ── Skeleton cell ─────────────────────────────────────────────────────────────
function SkeletonCell() {
  return (
    <div className="rounded-xl border border-slate-100 bg-white p-3 min-h-[130px] animate-pulse">
      <div className="h-3 bg-slate-100 rounded-full w-1/2 mb-3" />
      <div className="h-16 bg-slate-100 rounded-lg mb-3" />
      <div className="h-3 bg-slate-100 rounded-full w-3/4" />
    </div>
  );
}

// ── Chip loại món ─────────────────────────────────────────────────────────────
function TypeChip({ type }: { type: typeof MENU_TYPES[0] }) {
  return (
    <span className={`inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-full ${type.bg} ${type.text} border ${type.border}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${type.dot} shrink-0`} />
      {type.short}
    </span>
  );
}

// ── Card món ăn ───────────────────────────────────────────────────────────────
interface MenuCardProps {
  menu: MenuPlan;
  type: typeof MENU_TYPES[0];
  onEdit: () => void;
  onDelete: () => void;
}
function MenuCard({ menu, type, onEdit, onDelete }: MenuCardProps) {
  return (
    <div className="group relative rounded-xl bg-white border border-slate-200 overflow-hidden shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all duration-200">
      {/* Color accent bar */}
      <div className={`h-1 w-full bg-gradient-to-r ${type.gradient}`} />

      <div className="p-3">
        {/* Badges */}
        <div className="flex items-center gap-1.5 mb-2 flex-wrap">
          <TypeChip type={type} />
          {menu.is_active ? (
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
              <Eye size={9} /> Hiển thị
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-500 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded-full">
              <EyeOff size={9} /> Ẩn
            </span>
          )}
          {menu.max_quantity && (
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-primary bg-primary/10 border border-primary/20 px-2 py-0.5 rounded-full">
              <Hash size={9} />{menu.max_quantity}
            </span>
          )}
        </div>

        {/* Ảnh */}
        {menu.image_url && (
          <div className="mb-2 rounded-lg overflow-hidden border border-slate-100">
            <img
              src={menu.image_url}
              alt={menu.menu_name}
              className="w-full h-20 object-cover"
            />
          </div>
        )}

        {/* Tên món */}
        <p className="text-sm font-bold text-slate-800 leading-snug line-clamp-2" title={menu.menu_name}>
          {menu.menu_name}
        </p>
      </div>

      {/* Action buttons - hover reveal */}
      <div className="absolute bottom-0 inset-x-0 flex items-center justify-end gap-1 px-2 pb-2 opacity-0 group-hover:opacity-100 transition-opacity">
        <button
          onClick={onEdit}
          className="flex items-center justify-center h-7 w-7 rounded-lg bg-primary/10 text-primary hover:bg-primary hover:text-white transition-all duration-150"
          title="Sửa món"
        >
          <Edit size={13} />
        </button>
        <button
          onClick={onDelete}
          className="flex items-center justify-center h-7 w-7 rounded-lg bg-red-50 text-red-500 hover:bg-red-500 hover:text-white transition-all duration-150"
          title="Xóa món"
        >
          <Trash2 size={13} />
        </button>
      </div>
    </div>
  );
}

// ── Empty cell ────────────────────────────────────────────────────────────────
function EmptyCell({ type, onClick }: { type: typeof MENU_TYPES[0]; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={`group w-full rounded-xl border-2 border-dashed ${type.border} min-h-[130px] flex flex-col items-center justify-center gap-1.5 hover:${type.bg} transition-all duration-200 opacity-60 hover:opacity-100`}
    >
      <div className={`flex h-8 w-8 items-center justify-center rounded-xl ${type.iconBg} ${type.text} group-hover:scale-110 transition-transform`}>
        <Plus size={16} />
      </div>
      <span className={`text-[11px] font-semibold ${type.text}`}>Thêm {type.short}</span>
    </button>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export function AdminMenuPlanPage() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedCell, setSelectedCell] = useState<{ date: string; type: string } | null>(null);

  // Form state
  const [editingMenuId, setEditingMenuId] = useState<number | undefined>(undefined);
  const [menuName, setMenuName] = useState('');
  const [maxQuantity, setMaxQuantity] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [imageFile, setImageFile] = useState<File | undefined>(undefined);
  const [previewUrl, setPreviewUrl] = useState('');

  const startWeek = startOfWeek(currentDate, { weekStartsOn: 1 });
  const endWeek = endOfWeek(currentDate, { weekStartsOn: 1 });
  const startWeekStr = format(startWeek, 'yyyy-MM-dd');
  const endWeekStr = format(endWeek, 'yyyy-MM-dd');

  const {
    query: { data: menuPlans, isLoading },
    upsertMutation,
    deleteMutation,
    copyWeekMutation,
  } = useAdminMenuPlans(startWeekStr, endWeekStr);

  const handlePrevWeek = () => setCurrentDate(prev => subWeeks(prev, 1));
  const handleNextWeek = () => setCurrentDate(prev => addWeeks(prev, 1));

  // Kiểm tra có phải tuần hiện tại không
  const isCurrentWeek =
    startWeekStr === format(startOfWeek(new Date(), { weekStartsOn: 1 }), 'yyyy-MM-dd');

  const handleCopyNextWeek = () => {
    const toStart = format(addWeeks(startWeek, 1), 'yyyy-MM-dd');
    if (confirm(`Copy thực đơn tuần ${startWeekStr} sang tuần ${toStart}?`)) {
      copyWeekMutation.mutate(
        { fromStart: startWeekStr, toStart },
        {
          onSuccess: () => toast.success('Đã copy thực đơn sang tuần tới!'),
          onError: (err) => toast.error('Lỗi khi copy: ' + err.message),
        }
      );
    }
  };

  const openAddDialog = (dateStr: string, typeStr: string) => {
    setSelectedCell({ date: dateStr, type: typeStr });
    setEditingMenuId(undefined);
    setMenuName('');
    setMaxQuantity('');
    setIsActive(true);
    setImageFile(undefined);
    setPreviewUrl('');
    setIsDialogOpen(true);
  };

  const openEditDialog = (menu: MenuPlan, dateStr: string, typeStr: string) => {
    setSelectedCell({ date: dateStr, type: typeStr });
    setEditingMenuId(menu.menu_id);
    setMenuName(menu.menu_name);
    setMaxQuantity(menu.max_quantity?.toString() || '');
    setIsActive(menu.is_active);
    setImageFile(undefined);
    setPreviewUrl(menu.image_url || '');
    setIsDialogOpen(true);
  };

  const handleDelete = (menuId: number) => {
    if (confirm('Bạn có chắc muốn xóa món này?')) {
      deleteMutation.mutate(menuId, {
        onSuccess: () => toast.success('Đã xóa món ăn'),
        onError: (err) => toast.error('Lỗi khi xóa: ' + err.message),
      });
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.[0]) {
      const file = e.target.files[0];
      setImageFile(file);
      setPreviewUrl(URL.createObjectURL(file));
    }
  };

  const handleSaveMenu = () => {
    if (!selectedCell || !menuName.trim()) {
      toast.error('Vui lòng nhập tên món');
      return;
    }
    const payload: any = {
      date: selectedCell.date,
      menu_type: selectedCell.type,
      menu_name: menuName.trim(),
      max_quantity: maxQuantity ? parseInt(maxQuantity) : null,
      is_active: isActive,
    };
    if (editingMenuId) payload.menu_id = editingMenuId;
    if (imageFile) payload.imageFile = imageFile;
    if (!imageFile && previewUrl) payload.image_url = previewUrl;

    upsertMutation.mutate(payload, {
      onSuccess: () => {
        toast.success('Đã lưu món ăn thành công');
        setIsDialogOpen(false);
      },
      onError: (err) => toast.error('Lỗi lưu món: ' + err.message),
    });
  };

  // Tính tổng số món trong tuần
  const totalMenuCount = menuPlans
    ? Object.values(menuPlans).reduce((sum, day) => sum + day.length, 0)
    : 0;

  const selectedType = MENU_TYPES.find(t => t.id === selectedCell?.type);

  return (
    <div className="space-y-5 max-w-[1400px] mx-auto pb-8">
      {/* ── Page header ── */}
      <div className="flex flex-col lg:flex-row lg:items-center gap-4">
        {/* Title */}
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-primary text-white shadow-lg shadow-primary/30">
              <CalendarDays size={20} />
            </div>
            <div>
              <h1 className="text-2xl font-black text-slate-800">Thực đơn tuần</h1>
              <p className="text-sm text-slate-500">
                {isCurrentWeek ? 'Tuần hiện tại · ' : ''}
                {totalMenuCount} món đã lên kế hoạch
              </p>
            </div>
          </div>
        </div>

        {/* Week navigator */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1 bg-white border border-slate-200 rounded-2xl p-1 shadow-sm">
            <button
              onClick={handlePrevWeek}
              disabled={isLoading}
              className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-800 disabled:opacity-40 transition-colors"
            >
              <ChevronLeft size={18} />
            </button>
            <div className="px-3 min-w-[168px] text-center">
              {isCurrentWeek && (
                <p className="text-[10px] font-semibold text-primary">Tuần này</p>
              )}
              <p className="text-sm font-bold text-slate-800">
                {format(startWeek, 'dd/MM')} – {format(endWeek, 'dd/MM/yyyy')}
              </p>

            </div>
            <button
              onClick={handleNextWeek}
              disabled={isLoading}
              className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-800 disabled:opacity-40 transition-colors"
            >
              <ChevronRight size={18} />
            </button>
          </div>

          {/* Copy button */}
          <Button
            variant="outline"
            onClick={handleCopyNextWeek}
            disabled={copyWeekMutation.isPending || isLoading}
            className="gap-2 border-slate-200 text-slate-600 hover:text-primary hover:border-primary/30 hover:bg-primary/5 rounded-xl shadow-sm"
          >
            {copyWeekMutation.isPending ? (
              <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
            ) : (
              <Copy size={15} />
            )}
            Copy tuần tới
          </Button>
        </div>
      </div>

      {/* ── Table grid ── */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <div className="min-w-[900px]">
            {/* Header - 7 ngày */}
            <div className="grid grid-cols-[100px_repeat(7,1fr)] border-b border-slate-200 bg-slate-50">
              <div className="p-4 flex items-center justify-center border-r border-slate-200">
                <span className="text-xs font-bold uppercase tracking-widest text-slate-400">Loại</span>
              </div>
              {Array.from({ length: 7 }).map((_, i) => {
                const d = addDays(startWeek, i);
                const dateStr = format(d, 'yyyy-MM-dd');
                const isToday = dateStr === format(new Date(), 'yyyy-MM-dd');
                const isWeekend = i >= 5;
                return (
                  <div
                    key={i}
                    className={`p-4 text-center border-r border-slate-200 last:border-0 ${isToday
                      ? 'bg-primary/5'
                      : isWeekend
                        ? 'bg-slate-100/70'
                        : ''
                      }`}
                  >
                    <p className={`text-xs font-bold uppercase tracking-wide capitalize ${isToday ? 'text-primary' : isWeekend ? 'text-slate-400' : 'text-slate-600'
                      }`}>
                      {format(d, 'EEE', { locale: vi })}
                    </p>
                    <p className={`text-lg font-black mt-0.5 ${isToday ? 'text-primary' : 'text-slate-800'
                      }`}>
                      {format(d, 'dd')}
                    </p>
                    <p className="text-[10px] text-slate-400 mt-0.5">{format(d, 'MM/yyyy')}</p>
                    {isToday && (
                      <div className="mt-1.5 mx-auto h-1.5 w-1.5 rounded-full bg-primary" />
                    )}
                  </div>
                );
              })}
            </div>

            {/* Rows - mỗi loại món */}
            {MENU_TYPES.map((type, rowIdx) => (
              <div
                key={type.id}
                className={`grid grid-cols-[100px_repeat(7,1fr)] ${rowIdx < MENU_TYPES.length - 1 ? 'border-b border-slate-200' : ''}`}
              >
                {/* Row header */}
                <div className="p-3 border-r border-slate-200 flex items-center justify-center bg-slate-50">
                  <div className="flex flex-col items-center gap-1.5">
                    <div className={`h-7 w-7 rounded-xl bg-gradient-to-br ${type.gradient} flex items-center justify-center shadow-sm`}>
                      <span className="text-white text-[10px] font-black">{type.short[0]}</span>
                    </div>
                    <span className={`text-[10px] font-bold uppercase tracking-wide ${type.text}`}>
                      {type.short}
                    </span>
                  </div>
                </div>

                {/* Cells */}
                {Array.from({ length: 7 }).map((_, i) => {
                  const d = addDays(startWeek, i);
                  const dateStr = format(d, 'yyyy-MM-dd');
                  const isToday = dateStr === format(new Date(), 'yyyy-MM-dd');
                  const isWeekend = i >= 5;
                  const dayMenus = menuPlans?.[dateStr] || [];
                  const existingMenu = dayMenus.find(m => m.menu_type === type.id);

                  return (
                    <div
                      key={dateStr}
                      className={`p-2 border-r border-slate-200 last:border-0 ${isToday ? 'bg-primary/5' : isWeekend ? 'bg-slate-50/80' : 'bg-white'
                        }`}
                    >
                      {isLoading ? (
                        <SkeletonCell />
                      ) : existingMenu ? (
                        <MenuCard
                          menu={existingMenu}
                          type={type}
                          onEdit={() => openEditDialog(existingMenu, dateStr, type.id)}
                          onDelete={() => handleDelete(existingMenu.menu_id)}
                        />
                      ) : (
                        <EmptyCell
                          type={type}
                          onClick={() => openAddDialog(dateStr, type.id)}
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Legend */}
      <div className="flex items-center gap-4 flex-wrap">
        {MENU_TYPES.map(type => (
          <div key={type.id} className="flex items-center gap-1.5">
            <div className={`h-3 w-3 rounded-full bg-gradient-to-br ${type.gradient}`} />
            <span className="text-xs text-slate-500 font-medium">{type.label}</span>
          </div>
        ))}
        <div className="flex items-center gap-1.5">
          <div className="h-3 w-3 rounded-full bg-primary" />
          <span className="text-xs text-slate-500 font-medium">Hôm nay</span>
        </div>
      </div>

      {/* ── Dialog thêm / sửa ── */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-md rounded-2xl border-slate-200 shadow-2xl p-0 overflow-hidden">
          {/* Dialog header gradient */}
          <div className={`bg-gradient-to-r ${selectedType?.gradient ?? 'from-primary to-blue-600'} p-6`}>
            <DialogHeader>
              <DialogTitle className="text-white text-xl font-black">
                {editingMenuId ? 'Cập nhật món ăn' : 'Thêm món ăn mới'}
              </DialogTitle>
              <DialogDescription className="text-white/80 text-sm mt-1">
                {selectedCell && (
                  <span className="capitalize">
                    {format(new Date(selectedCell.date), 'EEEE, dd/MM/yyyy', { locale: vi })}
                    {' · '}
                    {selectedType?.label}
                  </span>
                )}
              </DialogDescription>
            </DialogHeader>
          </div>

          {/* Form */}
          <div className="p-6 space-y-5">
            {/* Tên món */}
            <div className="space-y-2">
              <Label className="text-sm font-bold text-slate-700">
                Tên món <span className="text-red-500">*</span>
              </Label>
              <Input
                value={menuName}
                onChange={e => setMenuName(e.target.value)}
                placeholder="Ví dụ: Cơm sườn bì chả"
                autoFocus
                className="rounded-xl border-slate-200 focus-visible:ring-primary/30 focus-visible:border-primary/50"
              />
            </div>

            {/* Giới hạn suất */}
            <div className="space-y-2">
              <Label className="text-sm font-bold text-slate-700">
                Giới hạn số suất
                <span className="ml-1.5 text-xs font-normal text-slate-400">(Không bắt buộc)</span>
              </Label>
              <div className="relative">
                <Hash size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <Input
                  type="number"
                  value={maxQuantity}
                  onChange={e => setMaxQuantity(e.target.value)}
                  placeholder="Để trống nếu không giới hạn"
                  min="1"
                  className="pl-9 rounded-xl border-slate-200 focus-visible:ring-primary/30 focus-visible:border-primary/50"
                />
              </div>
            </div>

            {/* Ảnh minh họa */}
            <div className="space-y-2">
              <Label className="text-sm font-bold text-slate-700">Hình ảnh minh họa</Label>
              {previewUrl ? (
                <div className="relative rounded-xl overflow-hidden border-2 border-dashed border-slate-200 group">
                  <img src={previewUrl} alt="Preview" className="w-full h-36 object-cover" />
                  <button
                    onClick={() => { setPreviewUrl(''); setImageFile(undefined); }}
                    className="absolute top-2 right-2 flex h-7 w-7 items-center justify-center rounded-lg bg-black/60 text-white hover:bg-black/80 transition-colors"
                  >
                    <X size={14} />
                  </button>
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors" />
                </div>
              ) : (
                <label className="flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-200 p-6 cursor-pointer hover:border-primary/40 hover:bg-primary/5 transition-all duration-200 group">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 group-hover:bg-primary/10 transition-colors">
                    <ImageIcon size={18} className="text-slate-400 group-hover:text-primary" />
                  </div>
                  <span className="text-sm text-slate-500 group-hover:text-primary font-medium">Nhấp để chọn ảnh</span>
                  <span className="text-xs text-slate-400">PNG, JPG, WEBP</span>
                  <input type="file" accept="image/*" onChange={handleFileChange} className="sr-only" />
                </label>
              )}
            </div>

            {/* Toggle hiển thị */}
            <label className="flex items-center gap-3 cursor-pointer rounded-xl border border-slate-200 p-4 hover:bg-slate-50 transition-colors group">
              <div className={`relative flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${isActive ? 'bg-primary' : 'bg-slate-300'}`}
                onClick={() => setIsActive(!isActive)}>
                <span className={`absolute h-5 w-5 rounded-full bg-white shadow-sm transition-transform duration-200 ${isActive ? 'translate-x-5' : 'translate-x-0.5'}`} />
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-700">Cho phép hiển thị & đăng ký</p>
                <p className="text-xs text-slate-400 mt-0.5">
                  {isActive ? 'Nhân viên có thể đăng ký món này' : 'Món bị ẩn, không thể đăng ký'}
                </p>
              </div>
            </label>
          </div>

          {/* Footer */}
          <DialogFooter className="px-6 pb-6 pt-0 gap-2">
            <Button
              variant="outline"
              onClick={() => setIsDialogOpen(false)}
              disabled={upsertMutation.isPending}
              className="rounded-xl border-slate-200 flex-1"
            >
              Hủy bỏ
            </Button>
            <Button
              onClick={handleSaveMenu}
              disabled={upsertMutation.isPending || !menuName.trim()}
              className="rounded-xl shadow-lg shadow-primary/20 flex-1"
            >
              {upsertMutation.isPending ? (
                <span className="flex items-center gap-2">
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Đang lưu...
                </span>
              ) : (
                'Lưu món ăn'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
