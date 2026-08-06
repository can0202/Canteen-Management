import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import type { Registration } from '@/types';

export function useRegistrations(userId: string | undefined, startDate: string, endDate: string) {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ['registrations', userId, startDate, endDate],
    queryFn: async () => {
      if (!userId) return [];
      const { data, error } = await supabase
        .from('registrations')
        .select('*')
        .eq('user_id', userId)
        .gte('date', startDate)
        .lte('date', endDate);

      if (error) throw new Error(error.message);
      return data as Registration[];
    },
    enabled: !!userId,
  });

  const upsertMutation = useMutation({
    mutationFn: async (registrations: Partial<Registration>[]) => {
      const { data, error } = await supabase
        .from('registrations')
        .upsert(registrations, { onConflict: 'user_id,date' })
        .select();

      if (error) throw new Error(error.message);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['registrations'] });
      queryClient.invalidateQueries({ queryKey: ['todayRegistration'] });
    }
  });

  return { query, upsertMutation };
}
