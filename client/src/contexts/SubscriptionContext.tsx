import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { subscriptionApi } from '@/api';
import { useAuth } from './AuthContext';

interface SubState {
  planName: string;
  status: string;
  stripeSubscriptionId?: string;
  currentPeriodEnd?: string;
  loading: boolean;
  refresh: () => void;
}

const SubscriptionContext = createContext<SubState>({
  planName: 'Free', status: 'free', loading: true, refresh: () => {},
});

export const SubscriptionProvider = ({ children }: { children: ReactNode }) => {
  const { isAuthenticated } = useAuth();
  const [state, setState] = useState<Omit<SubState, 'refresh'>>({
    planName: 'Free', status: 'free', loading: true,
  });

  const load = () => {
    if (!isAuthenticated) return setState(s => ({ ...s, loading: false }));
    subscriptionApi.getMySubscription()
      .then((s: any) => setState({
        planName: s.plan_name,
        status: s.status,
        stripeSubscriptionId: s.stripe_subscription_id,
        currentPeriodEnd: s.current_period_end,
        loading: false,
      }))
      .catch(() => setState(s => ({ ...s, loading: false })));
  };

  useEffect(() => { load(); }, [isAuthenticated]);

  return (
    <SubscriptionContext.Provider value={{ ...state, refresh: load }}>
      {children}
    </SubscriptionContext.Provider>
  );
};

export const useSubscription = () => useContext(SubscriptionContext);
