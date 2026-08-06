import { useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

export function useRealtimeScanLogs() {
  const queryClient = useQueryClient();

  useEffect(() => {
    const channel = supabase
      .channel('scan_logs_changes')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'scan_logs',
        },
        async (payload) => {
          const { user_id, status } = payload.new;
          
          if (status === 'success') {
            queryClient.invalidateQueries({ queryKey: ['dashboardStats'] });
            queryClient.invalidateQueries({ queryKey: ['recentScans'] });
            queryClient.invalidateQueries({ queryKey: ['hourlyStats'] });

            const { data } = await supabase.from('users').select('full_name').eq('user_id', user_id).single();
            const userName = data?.full_name || user_id;
            
            toast.success(`${userName} vừa quét thành công lúc ${new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}`, {
              duration: 4000,
            });
          } else if (status === 'duplicate') {
             const { data } = await supabase.from('users').select('full_name').eq('user_id', user_id).single();
             toast.warning(`${data?.full_name || user_id} vừa quét trùng lặp`, {
              duration: 4000,
            });
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [queryClient]);
}
