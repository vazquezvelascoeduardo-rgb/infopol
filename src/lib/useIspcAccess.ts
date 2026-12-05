import { useEffect, useState } from 'react';
import { useAuth } from './auth';
import { supabase } from './supabase';

/** Visibilitat del menú; les dades continuen protegides per les polítiques del servidor. */
export function useIspcAccess() {
  const { user } = useAuth();
  const userId = user?.id;
  const [owner, setOwner] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    let request = 0;
    const check = async () => {
      const current = ++request;
      if (!userId || !supabase) { setOwner(null); return; }
      try {
        const result = await supabase.from('ispc_access').select('active').eq('user_id', userId).maybeSingle();
        if (live && current === request) setOwner(!result.error && result.data?.active ? userId : null);
      } catch { if (live && current === request) setOwner(null); }
    };
    void check();
    const focus = () => { void check(); };
    window.addEventListener('focus', focus);
    const timer = window.setInterval(focus, 30000);
    return () => { live = false; window.removeEventListener('focus', focus); window.clearInterval(timer); };
  }, [userId]);
  return !!userId && owner === userId;
}
