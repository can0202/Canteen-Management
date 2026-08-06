import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import type { MenuPlan } from '@/types';

export function useMenuPlans(startDate: string, endDate: string) {
  return useQuery({
    queryKey: ['menuPlans', startDate, endDate],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('menu_plans')
        .select('*')
        .gte('date', startDate)
        .lte('date', endDate)
        .eq('is_active', true)
        .order('date', { ascending: true });

      if (error) throw new Error(error.message);

      const grouped = (data as MenuPlan[]).reduce((acc, curr) => {
        if (!acc[curr.date]) acc[curr.date] = [];
        acc[curr.date].push(curr);
        return acc;
      }, {} as Record<string, MenuPlan[]>);

      return grouped;
    },
    staleTime: 5 * 60 * 1000,
  });
}
