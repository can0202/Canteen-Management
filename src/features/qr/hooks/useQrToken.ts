import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';

export function useQrToken() {
  return useQuery({
    queryKey: ['qrToken'],
    queryFn: async () => {
      const { data, error } = await supabase.functions.invoke('generate-qr', {
        method: 'POST',
      });
      if (error) throw new Error(error.message);
      return data as { token: string; expiresAt: string };
    },
    refetchOnWindowFocus: false,
    staleTime: Infinity, // Rely on manual refetch logic in the UI countdown
  });
}
