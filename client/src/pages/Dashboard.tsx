import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { transactionApi, portfolioApi, accountApi } from '@/api';
import DashboardFactory from '@/components/dashboards/DashboardFactory';
import { Loader2 } from 'lucide-react';

const Dashboard = () => {
  const { user } = useAuth();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!user) return;

    const seedKey = `finpilot_seeded_${user.id}`;
    if (localStorage.getItem(seedKey)) {
      setReady(true);
      return;
    }

    Promise.allSettled([
      transactionApi.seed(),
      portfolioApi.seed(user.role),
      accountApi.seedConsents(),
    ]).then(() => {
      localStorage.setItem(seedKey, 'true');
      setReady(true);
    });
  }, [user?.id]);

  if (!ready) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4">
        <Loader2 className="h-10 w-10 animate-spin text-primary" />
        <p className="text-muted-foreground">Setting up your financial dashboard...</p>
      </div>
    );
  }

  return <DashboardFactory />;
};

export default Dashboard;
