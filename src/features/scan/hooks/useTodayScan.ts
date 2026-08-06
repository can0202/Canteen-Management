import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/features/auth/AuthContext';
import { format } from 'date-fns';

export function useTodayScan() {
  const { user } = useAuth();
  
  return useQuery({
    queryKey: ['today-scan', user?.user_id],
    queryFn: async () => {
      if (!user) return null;
      
      const today = format(new Date(), 'yyyy-MM-dd');
      
      const { data, error } = await supabase
        .from('scan_logs')
        .select('*')
        .eq('user_id', user.user_id)
        .eq('date', today)
        .eq('status', 'success')
        .maybeSingle(); // 1 ngày mỗi người chỉ quét thành công 1 lần (đã có unique index)

      if (error) throw error;
      return data;
    },
    enabled: !!user,
    // Realtime refetch khi user đứng xem màn hình
    refetchInterval: 3000, 
  });
}
