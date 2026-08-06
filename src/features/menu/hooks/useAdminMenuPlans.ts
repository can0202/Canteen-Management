import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import type { MenuPlan } from '@/types';
import { addDays, format } from 'date-fns';

export function useAdminMenuPlans(startDate: string, endDate: string) {
  const queryClient = useQueryClient();

  // Query plans
  const query = useQuery({
    queryKey: ['adminMenuPlans', startDate, endDate],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('menu_plans')
        .select('*')
        .gte('date', startDate)
        .lte('date', endDate)
        .order('date', { ascending: true });

      if (error) throw new Error(error.message);
      
      const grouped = (data as MenuPlan[]).reduce((acc, curr) => {
        if (!acc[curr.date]) acc[curr.date] = [];
        acc[curr.date].push(curr);
        return acc;
      }, {} as Record<string, MenuPlan[]>);

      return grouped;
    }
  });

  // Mutation to upsert
  const upsertMutation = useMutation({
    mutationFn: async (menuPlan: Partial<MenuPlan> & { imageFile?: File }) => {
      let imageUrl = menuPlan.image_url;

      // Upload image if provided
      if (menuPlan.imageFile) {
        const fileExt = menuPlan.imageFile.name.split('.').pop();
        const fileName = `${Date.now()}_${Math.random().toString(36).substring(7)}.${fileExt}`;
        
        const { error: uploadError } = await supabase.storage
          .from('menu-images')
          .upload(fileName, menuPlan.imageFile, {
            cacheControl: '3600',
            upsert: false
          });
          
        if (uploadError) throw new Error(`Lỗi upload ảnh: ${uploadError.message}`);
        
        const { data: { publicUrl } } = supabase.storage
          .from('menu-images')
          .getPublicUrl(fileName);
          
        imageUrl = publicUrl;
      }

      const payload = {
        ...menuPlan,
        image_url: imageUrl,
      };
      delete (payload as any).imageFile; // remove before db call

      if (payload.menu_id) {
         const { data, error } = await supabase
          .from('menu_plans')
          .update(payload)
          .eq('menu_id', payload.menu_id)
          .select();
         if (error) throw new Error(error.message);
         return data;
      } else {
         const { data, error } = await supabase
          .from('menu_plans')
          .insert([payload])
          .select();
         if (error) throw new Error(error.message);
         return data;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['adminMenuPlans'] });
      queryClient.invalidateQueries({ queryKey: ['menuPlans'] });
    }
  });

  // Mutation to delete
  const deleteMutation = useMutation({
    mutationFn: async (menuId: number) => {
      const { error } = await supabase
        .from('menu_plans')
        .delete()
        .eq('menu_id', menuId);
        
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['adminMenuPlans'] });
      queryClient.invalidateQueries({ queryKey: ['menuPlans'] });
    }
  });

  // Mutation to copy week
  const copyWeekMutation = useMutation({
    mutationFn: async ({ fromStart, toStart }: { fromStart: string, toStart: string }) => {
      const fromEndDate = format(addDays(new Date(fromStart), 6), 'yyyy-MM-dd');
      
      const { data: sourceMenus, error: fetchErr } = await supabase
        .from('menu_plans')
        .select('*')
        .gte('date', fromStart)
        .lte('date', fromEndDate);
        
      if (fetchErr) throw new Error(fetchErr.message);
      if (!sourceMenus || sourceMenus.length === 0) return [];

      const diffTime = Math.abs(new Date(toStart).getTime() - new Date(fromStart).getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      const direction = new Date(toStart) > new Date(fromStart) ? 1 : -1;

      const payload = sourceMenus.map(m => {
        const newDate = addDays(new Date(m.date), diffDays * direction);
        return {
          date: format(newDate, 'yyyy-MM-dd'),
          menu_type: m.menu_type,
          menu_name: m.menu_name,
          image_url: m.image_url,
          max_quantity: m.max_quantity,
          is_active: m.is_active
        };
      });

      // Insert all
      const { data, error: insertErr } = await supabase
        .from('menu_plans')
        .insert(payload)
        .select();
        
      if (insertErr) throw new Error(insertErr.message);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['adminMenuPlans'] });
      queryClient.invalidateQueries({ queryKey: ['menuPlans'] });
    }
  });

  return { 
    query, 
    upsertMutation, 
    deleteMutation,
    copyWeekMutation
  };
}
