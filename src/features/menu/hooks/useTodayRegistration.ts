import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/features/auth/AuthContext';

export function useTodayRegistration() {
  const { user } = useAuth();
  
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');
  const todayStr = `${year}-${month}-${day}`;

  return useQuery({
    queryKey: ['todayRegistration', user?.user_id, todayStr],
    queryFn: async () => {
      if (!user) return null;
      
      const { data, error } = await supabase
        .from('registrations')
        .select(`
          *,
          menu_plans (*)
        `)
        .eq('user_id', user.user_id)
        .eq('date', todayStr)
        .maybeSingle();

      if (error) throw new Error(error.message);
      return data;
    },
    enabled: !!user,
  });
}
