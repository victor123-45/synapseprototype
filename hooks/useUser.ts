import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabaseClient';
import { User } from '../types';
import { Session } from '@supabase/supabase-js';

// Helper to map DB snake_case to frontend camelCase
const mapToUser = (profile: any, balance: any): User => {
  return {
    id: profile.id,
    name: profile.name,
    walletAddress: profile.wallet_address,
    zkSession: profile.zk_session,
    synBalance: balance.syn_balance,
    xp: balance.xp,
    level: balance.level,
    earnedToday: balance.earned_today,
  };
};

export function useUser() {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [session, setSession] = useState<Session | null>(null);

  useEffect(() => {
    const fetchAndSetUser = async (sessionUser: any) => {
      setIsLoading(true);
      
      const { data: profile } = await supabase.from('users').select('*').eq('id', sessionUser.id).single();
      const { data: balance } = await supabase.from('balances').select('*').eq('user_id', sessionUser.id).single();
      
      if (profile && balance) {
        setUser(mapToUser(profile, balance));
      }
      setIsLoading(false);
    };

    // Listen for auth events
    const { data: { subscription: authSubscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      if (session?.user) {
        fetchAndSetUser(session.user);
      } else {
        setUser(null);
        setIsLoading(false);
      }
    });
    
    // Check initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
        if (session) {
            setSession(session);
            if (session.user) {
                fetchAndSetUser(session.user);
            } else {
                setIsLoading(false);
            }
        } else {
            setIsLoading(false);
        }
    });

    return () => {
      authSubscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!session?.user) return;
    
    // Set up real-time subscription for balance changes for the logged-in user
    const balanceChannel = supabase
      .channel(`realtime:public:balances:user_id=eq.${session.user.id}`)
      .on<any>(
        'postgres_changes',
        { 
          event: 'UPDATE', 
          schema: 'public', 
          table: 'balances',
          filter: `user_id=eq.${session.user.id}` // Server-side filter
        },
        (payload) => {
          setUser(currentUser => currentUser ? { 
              ...currentUser, 
              synBalance: payload.new.syn_balance,
              xp: payload.new.xp,
              level: payload.new.level,
              earnedToday: payload.new.earned_today,
          } : null);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(balanceChannel);
    };
  }, [session?.user?.id]);

  return { user, isLoading };
}
