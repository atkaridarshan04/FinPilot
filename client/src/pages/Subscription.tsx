import { useEffect, useState } from 'react';
import { DashboardLayout } from '@/components/DashboardLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Check, Crown, Loader2, Zap } from 'lucide-react';
import { subscriptionApi } from '@/api';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

interface Plan {
  id: string;
  name: string;
  price_monthly: number;
  price_yearly: number;
  features: string[];
}

interface MySubscription {
  status: string;
  plan_name: string;
  billing_cycle?: string;
  current_period_end?: string;
  stripe_subscription_id?: string;
  features: string[];
}

const planColors: Record<string, string> = {
  Free: 'border-border',
  Pro: 'border-primary ring-2 ring-primary',
  Premium: 'border-yellow-500 ring-2 ring-yellow-500',
};

const Subscription = () => {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [mySub, setMySub] = useState<MySubscription | null>(null);
  const [billing, setBilling] = useState<'monthly' | 'yearly'>('monthly');
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([subscriptionApi.getPlans(), subscriptionApi.getMySubscription()])
      .then(([p, s]) => { setPlans(p); setMySub(s); })
      .catch(() => toast.error('Failed to load subscription data'))
      .finally(() => setLoading(false));
  }, []);

  const handleSelect = async (plan: Plan) => {
    if (plan.name === mySub?.plan_name) return;
    setActionLoading(plan.id);
    try {
      const res = await subscriptionApi.createCheckout({ plan_id: plan.id, billing_cycle: billing });
      if (res.url) {
        window.location.href = res.url;
      } else {
        toast.success(res.message || 'Plan updated');
        const updated = await subscriptionApi.getMySubscription();
        setMySub(updated);
      }
    } catch (err: any) {
      toast.error(err.message || 'Failed to start checkout');
    } finally {
      setActionLoading(null);
    }
  };

  const handleManageBilling = async () => {
    setActionLoading('portal');
    try {
      const res = await subscriptionApi.createPortalSession();
      window.location.href = res.url;
    } catch (err: any) {
      toast.error(err.message || 'Failed to open billing portal');
    } finally {
      setActionLoading(null);
    }
  };

  const getPrice = (plan: Plan) =>
    billing === 'yearly' ? plan.price_yearly : plan.price_monthly;

  const getSavings = (plan: Plan) =>
    Math.round(100 - (plan.price_yearly / (plan.price_monthly * 12)) * 100);

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-8 max-w-5xl mx-auto">
        <div>
          <h1 className="text-3xl font-bold text-foreground flex items-center gap-2">
            <Crown className="h-7 w-7 text-yellow-500" /> Subscription
          </h1>
          <p className="text-muted-foreground mt-1">Choose the plan that fits your financial journey</p>
        </div>

        {/* Current plan banner */}
        {mySub && (
          <Card className="border-primary/30 bg-primary/5">
            <CardContent className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pt-6">
              <div>
                <p className="text-sm text-muted-foreground">Current plan</p>
                <p className="text-xl font-bold text-foreground">{mySub.plan_name}</p>
                <div className="flex items-center gap-2 mt-1">
                  <Badge variant={mySub.status === 'active' ? 'default' : 'secondary'}>
                    {mySub.status}
                  </Badge>
                  {mySub.current_period_end && (
                    <span className="text-xs text-muted-foreground">
                      Renews {new Date(mySub.current_period_end).toLocaleDateString()}
                    </span>
                  )}
                </div>
              </div>
              {mySub.stripe_subscription_id && (
                <Button variant="outline" onClick={handleManageBilling} disabled={actionLoading === 'portal'}>
                  {actionLoading === 'portal' ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                  Manage Billing
                </Button>
              )}
            </CardContent>
          </Card>
        )}

        {/* Billing toggle */}
        <div className="flex items-center justify-center gap-3">
          <span className={cn('text-sm', billing === 'monthly' ? 'text-foreground font-medium' : 'text-muted-foreground')}>Monthly</span>
          <button
            onClick={() => setBilling(b => b === 'monthly' ? 'yearly' : 'monthly')}
            className={cn(
              'relative w-12 h-6 rounded-full transition-colors',
              billing === 'yearly' ? 'bg-primary' : 'bg-muted'
            )}
          >
            <span className={cn(
              'absolute top-1 w-4 h-4 rounded-full bg-white transition-transform',
              billing === 'yearly' ? 'translate-x-7' : 'translate-x-1'
            )} />
          </button>
          <span className={cn('text-sm', billing === 'yearly' ? 'text-foreground font-medium' : 'text-muted-foreground')}>
            Yearly <Badge variant="secondary" className="ml-1 text-xs">Save up to 17%</Badge>
          </span>
        </div>

        {/* Plans grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {plans.map((plan) => {
            const isCurrent = plan.name === mySub?.plan_name;
            const price = getPrice(plan);
            const savings = getSavings(plan);

            return (
              <Card
                key={plan.id}
                className={cn('relative transition-shadow hover:shadow-elevated', planColors[plan.name] || 'border-border')}
              >
                {plan.name === 'Pro' && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                    <Badge className="bg-primary text-primary-foreground px-3">
                      <Zap className="h-3 w-3 mr-1" /> Most Popular
                    </Badge>
                  </div>
                )}

                <CardHeader className="pb-4">
                  <CardTitle className="text-xl">{plan.name}</CardTitle>
                  <CardDescription>
                    <span className="text-3xl font-bold text-foreground">
                      {price === 0 ? 'Free' : `$${price}`}
                    </span>
                    {price > 0 && (
                      <span className="text-muted-foreground text-sm ml-1">
                        /{billing === 'yearly' ? 'yr' : 'mo'}
                      </span>
                    )}
                    {billing === 'yearly' && price > 0 && savings > 0 && (
                      <p className="text-xs text-success mt-1">Save {savings}% vs monthly</p>
                    )}
                  </CardDescription>
                </CardHeader>

                <CardContent className="space-y-4">
                  <ul className="space-y-2">
                    {plan.features.map((f) => (
                      <li key={f} className="flex items-start gap-2 text-sm">
                        <Check className="h-4 w-4 text-success shrink-0 mt-0.5" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>

                  <Button
                    className="w-full"
                    variant={isCurrent ? 'outline' : plan.name === 'Pro' ? 'default' : 'outline'}
                    disabled={isCurrent || actionLoading === plan.id}
                    onClick={() => handleSelect(plan)}
                  >
                    {actionLoading === plan.id ? (
                      <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    ) : null}
                    {isCurrent ? 'Current Plan' : price === 0 ? 'Downgrade to Free' : `Upgrade to ${plan.name}`}
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>

        <p className="text-center text-xs text-muted-foreground">
          Payments are securely processed by Stripe. Cancel anytime from the billing portal.
        </p>
      </div>
    </DashboardLayout>
  );
};

export default Subscription;
