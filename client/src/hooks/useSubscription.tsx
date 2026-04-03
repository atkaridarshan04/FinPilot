import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { subscriptionApi } from '@/api';

export type PlanTier = 'free' | 'pro' | 'premium';
const tierRank: Record<string, number> = { free: 0, pro: 1, premium: 2 };

interface SubState {
  tier: PlanTier;
  status: string;
  planId: string;
  loading: boolean;
  refetch: () => void;
}

const SubscriptionContext = createContext<SubState>({
  tier: 'free', status: 'free', planId: 'plan_free', loading: true, refetch: () => {},
});

export function SubscriptionProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<Omit<SubState, 'refetch'>>({
    tier: 'free', status: 'free', planId: 'plan_free', loading: true,
  });

  const fetch = () => {
    subscriptionApi.getMySubscription()
      .then((sub: any) => {
        const name: string = (sub.plan_name || 'Free').toLowerCase();
        const tier = (['pro', 'premium'].includes(name) ? name : 'free') as PlanTier;
        const status = sub.status || 'free';
        setState({
          tier: status === 'active' ? tier : 'free',
          status,
          planId: sub.plan_id || 'plan_free',
          loading: false,
        });
      })
      .catch(() => setState({ tier: 'free', status: 'free', planId: 'plan_free', loading: false }));
  };

  useEffect(() => { fetch(); }, []);

  return (
    <SubscriptionContext.Provider value={{ ...state, refetch: fetch }}>
      {children}
    </SubscriptionContext.Provider>
  );
}

export function useSubscription() {
  const ctx = useContext(SubscriptionContext);
  return {
    ...ctx,
    hasAccess: (required: PlanTier) => tierRank[ctx.tier] >= tierRank[required],
  };
}
