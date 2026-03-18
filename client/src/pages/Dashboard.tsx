import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { transactionApi, portfolioApi, accountApi } from '@/api';
import DashboardFactory from '@/components/dashboards/DashboardFactory';
import { Loader2 } from 'lucide-react';

// Seeds all data for a new user on first login, then renders the dashboard
const Dashboard = () => {
  const { user } = useAuth();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!user) return;
    const seed = async () => {
      // allSettled so a "already seeded" 200 or any error doesn't block the dashboard
      await Promise.allSettled([
        transactionApi.seed(),
        portfolioApi.seed(user.role),
        accountApi.seedConsents(),
      ]);
      setReady(true);
    };
    seed();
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
