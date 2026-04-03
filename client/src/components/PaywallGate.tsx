import { Link, useNavigate } from 'react-router-dom';
import { Lock, ArrowLeft, Crown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useSubscription, type PlanTier } from '@/hooks/useSubscription';

interface PaywallGateProps {
  required: PlanTier;
  children: React.ReactNode;
  feature?: string;
}

export function PaywallGate({ required, children, feature }: PaywallGateProps) {
  const { hasAccess, loading } = useSubscription();
  const navigate = useNavigate();

  if (loading) return null;
  if (hasAccess(required)) return <>{children}</>;

  const planLabel = required === 'premium' ? 'Premium' : 'Pro';

  return (
    <div className="flex flex-col items-center justify-center min-h-[70vh] px-4">
      <div className="w-full max-w-sm text-center space-y-5">
        <div className="w-16 h-16 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center mx-auto">
          <Lock className="h-7 w-7 text-primary" />
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-center gap-1.5 mb-2">
            <Crown className="h-4 w-4 text-yellow-500" />
            <span className="text-xs font-semibold text-yellow-500 uppercase tracking-wider">{planLabel} Feature</span>
          </div>
          <h2 className="text-xl font-bold text-foreground">{feature || 'This feature'}</h2>
          <p className="text-sm text-muted-foreground">
            Upgrade to {planLabel} or higher to unlock this and all other premium features.
          </p>
        </div>

        <div className="flex flex-col gap-2">
          <Button asChild className="w-full">
            <Link to="/subscription">
              <Crown className="h-4 w-4 mr-2" />
              Upgrade to {planLabel}
            </Link>
          </Button>
          <Button variant="ghost" size="sm" onClick={() => navigate(-1)} className="text-muted-foreground">
            <ArrowLeft className="h-4 w-4 mr-1.5" />
            Go back
          </Button>
        </div>
      </div>
    </div>
  );
}
