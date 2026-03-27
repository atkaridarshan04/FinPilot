import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { DashboardLayout } from '@/components/DashboardLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Check, Crown, Loader2, Zap, AlertCircle, CheckCircle2 } from 'lucide-react';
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

const planRing: Record<string, string> = {
  Free: '',
  Pro: 'ring-2 ring-primary border-primary',
  Premium: 'ring-2 ring-yellow-500 border-yellow-500',
};

const Subscription = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [mySub, setMySub] = useState<{ plan_name: string; status: string; stripe_subscription_id?: string; current_period_end?: string } | null>(null);
  const planName = mySub?.plan_name ?? 'Free';
  const status = mySub?.status ?? 'free';
  const stripeSubscriptionId = mySub?.stripe_subscription_id;
  const currentPeriodEnd = mySub?.current_period_end;
  const refresh = () => subscriptionApi.getMySubscription().then(setMySub).catch(() => {});
  const [plans, setPlans] = useState<Plan[]>([]);
  const [billing, setBilling] = useState<'monthly' | 'yearly'>('monthly');
  const [plansLoading, setPlansLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  // Handle Stripe redirect back
  useEffect(() => {
    if (searchParams.get('success') === 'true') {
      toast.success('Subscription activated! Welcome to your new plan.');
      refresh();
      setSearchParams({});
    } else if (searchParams.get('cancelled') === 'true') {
      toast.info('Checkout cancelled.');
      setSearchParams({});
    }
  }, []);

  useEffect(() => {
    Promise.all([
      subscriptionApi.getPlans().then(setPlans).catch(() => {}),
      subscriptionApi.getMySubscription().then(setMySub).catch(() => {}),
    ]).finally(() => setPlansLoading(false));
  }, []);

  const handleSelect = async (plan: Plan) => {
    if (plan.name === planName) return;
    setActionLoading(plan.id);
    try {
      const res = await subscriptionApi.createCheckout({ plan_id: plan.id, billing_cycle: billing });
      if (res.url) {
        window.location.href = res.url;
      } else {
        toast.success(res.message || 'Plan updated');
        refresh();
      }
    } catch (err: any) {
      toast.error(err.message || 'Checkout failed');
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

  const getPrice = (plan: Plan) => billing === 'yearly' ? plan.price_yearly : plan.price_monthly;
  const getSavings = (plan: Plan) => Math.round(100 - (plan.price_yearly / (plan.price_monthly * 12)) * 100);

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
        <Card className="border-primary/30 bg-primary/5">
          <CardContent className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pt-6">
            <div>
              <p className="text-sm text-muted-foreground">Current plan</p>
              <p className="text-xl font-bold text-foreground">{planName}</p>
              <div className="flex items-center gap-2 mt-1">
                <Badge variant={status === 'active' ? 'default' : 'secondary'}>{status}</Badge>
                {currentPeriodEnd && (
                  <span className="text-xs text-muted-foreground">
                    Renews {new Date(currentPeriodEnd).toLocaleDateString()}
                  </span>
                )}
              </div>
            </div>
            {stripeSubscriptionId && (
              <Button variant="outline" onClick={handleManageBilling} disabled={actionLoading === 'portal'}>
                {actionLoading === 'portal' && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
                Manage Billing
              </Button>
            )}
          </CardContent>
        </Card>

        {/* Billing toggle */}
        <div className="flex items-center justify-center gap-3">
          <span className={cn('text-sm', billing === 'monthly' ? 'font-medium text-foreground' : 'text-muted-foreground')}>
            Monthly
          </span>
          <button
            onClick={() => setBilling(b => b === 'monthly' ? 'yearly' : 'monthly')}
            className={cn('relative w-12 h-6 rounded-full transition-colors', billing === 'yearly' ? 'bg-primary' : 'bg-muted')}
          >
            <span className={cn(
              'absolute top-1 w-4 h-4 rounded-full bg-white transition-transform shadow',
              billing === 'yearly' ? 'translate-x-7' : 'translate-x-1'
            )} />
          </button>
          <span className={cn('text-sm flex items-center gap-1', billing === 'yearly' ? 'font-medium text-foreground' : 'text-muted-foreground')}>
            Yearly
            <Badge variant="secondary" className="text-xs">Save up to 17%</Badge>
          </span>
        </div>

        {/* Plans grid */}
        {plansLoading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {plans.map((plan) => {
              const isCurrent = plan.name === planName;
              const price = getPrice(plan);
              const savings = getSavings(plan);

              return (
                <Card key={plan.id} className={cn('relative transition-shadow hover:shadow-elevated', planRing[plan.name])}>
                  {plan.name === 'Pro' && (
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2 z-10">
                      <Badge className="bg-primary text-primary-foreground px-3 shadow">
                        <Zap className="h-3 w-3 mr-1" /> Most Popular
                      </Badge>
                    </div>
                  )}
                  {isCurrent && (
                    <div className="absolute top-3 right-3">
                      <CheckCircle2 className="h-5 w-5 text-primary" />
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
                        <p className="text-xs text-green-600 dark:text-green-400 mt-1">Save {savings}% vs monthly</p>
                      )}
                    </CardDescription>
                  </CardHeader>

                  <CardContent className="space-y-4">
                    <ul className="space-y-2">
                      {plan.features.map((f) => (
                        <li key={f} className="flex items-start gap-2 text-sm">
                          <Check className="h-4 w-4 text-green-500 shrink-0 mt-0.5" />
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>

                    <Button
                      className="w-full"
                      variant={isCurrent ? 'outline' : plan.name === 'Pro' ? 'default' : 'outline'}
                      disabled={isCurrent || !!actionLoading}
                      onClick={() => handleSelect(plan)}
                    >
                      {actionLoading === plan.id && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
                      {isCurrent ? 'Current Plan' : price === 0 ? 'Switch to Free' : `Upgrade to ${plan.name}`}
                    </Button>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}

        <p className="text-center text-xs text-muted-foreground flex items-center justify-center gap-1">
          <AlertCircle className="h-3 w-3" />
          Payments processed securely by Stripe. Cancel anytime from the billing portal.
        </p>
      </div>
    </DashboardLayout>
  );
};

export default Subscription;
