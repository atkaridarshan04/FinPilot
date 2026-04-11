import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { DashboardLayout } from '@/components/DashboardLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from '@/components/ui/dialog';
import { Check, Crown, Loader2, Zap, AlertCircle, CheckCircle2, CreditCard } from 'lucide-react';
import { subscriptionApi } from '@/api';
import { useSubscription } from '@/hooks/useSubscription';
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
  const { refetch: refetchSub } = useSubscription();
  const [searchParams, setSearchParams] = useSearchParams();
  const [mySub, setMySub] = useState<{
    plan_id?: string; plan_name: string; status: string; razorpay_payment_id?: string; current_period_end?: string;
  } | null>(null);
  const planName = mySub?.plan_name ?? 'Free';
  const status = mySub?.status ?? 'free';
  const hasPaidSub = mySub?.razorpay_payment_id != null || status === 'cancelled';
  const currentPeriodEnd = mySub?.current_period_end ?? null;

  const [plans, setPlans] = useState<Plan[]>([]);
  const [billing, setBilling] = useState<'monthly' | 'yearly'>('monthly');
  const [plansLoading, setPlansLoading] = useState(true);
  const [plansError, setPlansError] = useState(false);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [confirmPlan, setConfirmPlan] = useState<Plan | null>(null);

  const refresh = () => subscriptionApi.getMySubscription().then(setMySub).catch(() => {});

  useEffect(() => {
    if (searchParams.get('success') === 'true') {
      toast.success('Subscription activated! Welcome to your new plan.');
      refetchSub();
      refresh();
      setSearchParams({});
    } else if (searchParams.get('cancelled') === 'true') {
      toast.info('Checkout cancelled.');
      setSearchParams({});
    }
  }, []);

  useEffect(() => {
    Promise.all([
      subscriptionApi.getPlans().then(setPlans).catch(() => setPlansError(true)),
      subscriptionApi.getMySubscription().then(setMySub).catch(() => {}),
    ]).finally(() => setPlansLoading(false));
  }, []);

  const openRazorpay = async (plan: Plan) => {
    setActionLoading(plan.id);
    setConfirmPlan(null);
    try {
      const res = await subscriptionApi.createCheckout({ plan_id: plan.id, billing_cycle: billing });

      if (!res.order_id) {
        toast.success(res.message || 'Plan updated');
        refetchSub();
        refresh();
        setActionLoading(null);
        return;
      }

      const rzp = new (window as any).Razorpay({
        key: res.key_id,
        amount: res.amount,
        currency: res.currency,
        order_id: res.order_id,
        name: 'FinPilot',
        description: `${res.plan_name} Plan — ${billing}`,
        prefill: { email: res.user_email },
        theme: { color: '#6366f1' },
        handler: async (payment: any) => {
          try {
            await subscriptionApi.verifyPayment({
              razorpay_order_id: payment.razorpay_order_id,
              razorpay_payment_id: payment.razorpay_payment_id,
              razorpay_signature: payment.razorpay_signature,
              plan_id: plan.id,
              billing_cycle: billing,
            });
            toast.success('Payment successful! Your plan is now active.');
            refetchSub();
            refresh();
          } catch {
            toast.error('Payment verification failed. Contact support.');
          }
          setActionLoading(null);
        },
        modal: { ondismiss: () => setActionLoading(null) },
      });
      rzp.open();
    } catch (err: any) {
      toast.error(err.message || 'Checkout failed');
      setActionLoading(null);
    }
  };

  const handleSelect = (plan: Plan) => {
    if (plan.name === planName) return;
    if (plan.price_monthly === 0) {
      openRazorpay(plan);
    } else {
      setConfirmPlan(plan);
    }
  };

  const handleCancelSubscription = async () => {
    setActionLoading('cancel');
    try {
      await subscriptionApi.cancelSubscription();
      toast.success('Subscription cancelled. You are now on the Free plan.');
      refresh();
    } catch (err: any) {
      toast.error(err.message || 'Failed to cancel subscription');
    } finally {
      setActionLoading(null);
    }
  };

  const getPrice = (plan: Plan) => billing === 'yearly' ? plan.price_yearly : plan.price_monthly;
  const getSavings = (plan: Plan) =>
    plan.price_monthly > 0
      ? Math.round(100 - (plan.price_yearly / (plan.price_monthly * 12)) * 100)
      : 0;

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
            <div className="flex gap-2">
              {hasPaidSub && status !== 'cancelled' && (
                <Button variant="outline" onClick={handleCancelSubscription} disabled={!!actionLoading}>
                  {actionLoading === 'cancel' && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
                  Cancel Subscription
                </Button>
              )}
              {status === 'cancelled' && mySub?.plan_id && mySub.plan_id !== 'plan_free' && (
                <Button onClick={async () => {
                  setActionLoading('resume');
                  try {
                    await subscriptionApi.resumeSubscription();
                    toast.success('Subscription resumed!');
                    refetchSub();
                    refresh();
                  } catch (err: any) {
                    toast.error(err.message || 'Failed to resume subscription');
                    setActionLoading(null);
                  }
                }} disabled={!!actionLoading}>
                  {actionLoading === 'resume' ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                  Resume Subscription
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Billing toggle */}
        <div className="flex items-center justify-center gap-3">
          <span className={cn('text-sm', billing === 'monthly' ? 'font-medium text-foreground' : 'text-muted-foreground')}>
            Monthly
          </span>
          <button
            type="button"
            role="switch"
            aria-checked={billing === 'yearly'}
            onClick={() => setBilling(b => b === 'monthly' ? 'yearly' : 'monthly')}
            className={cn(
              'relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors focus-visible:outline-none',
              billing === 'yearly' ? 'bg-primary' : 'bg-muted'
            )}
          >
            <span
              className={cn(
                'pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow-lg transition-transform',
                billing === 'yearly' ? 'translate-x-5' : 'translate-x-0'
              )}
            />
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
        ) : plansError ? (
          <div className="flex flex-col items-center justify-center py-12 gap-3 text-muted-foreground">
            <AlertCircle className="h-8 w-8 text-destructive" />
            <p className="text-sm">Could not load plans. Make sure the subscription service is running.</p>
            <Button variant="outline" size="sm" onClick={() => {
              setPlansError(false);
              setPlansLoading(true);
              subscriptionApi.getPlans().then(setPlans).catch(() => setPlansError(true)).finally(() => setPlansLoading(false));
            }}>Retry</Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {plans.map((plan) => {
              const isCurrent = plan.name === planName;
              const price = getPrice(plan);
              const savings = getSavings(plan);

              return (
                <Card key={plan.id} className={cn('relative transition-shadow hover:', planRing[plan.name])}>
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
                        {price === 0 ? 'Free' : `₹${price.toLocaleString('en-IN')}`}
                      </span>
                      {price > 0 && (
                        <span className="text-muted-foreground text-sm ml-1">
                          /{billing === 'yearly' ? 'yr' : 'mo'}
                        </span>
                      )}
                      {billing === 'yearly' && price > 0 && savings > 0 && (
                        <p className="text-xs text-green-600  mt-1">Save {savings}% vs monthly</p>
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
                      {actionLoading === plan.id
                        ? <Loader2 className="h-4 w-4 animate-spin mr-2" />
                        : price > 0 && <CreditCard className="h-4 w-4 mr-2" />
                      }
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
          Payments processed securely by Razorpay. Cancel anytime.
        </p>
      </div>

      {/* Payment confirmation dialog */}
      {confirmPlan && (
        <Dialog open onOpenChange={() => setConfirmPlan(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <CreditCard className="h-5 w-5 text-primary" />
                Confirm Upgrade to {confirmPlan.name}
              </DialogTitle>
              <DialogDescription>
                You'll be charged{' '}
                <strong>
                  ₹{getPrice(confirmPlan).toLocaleString('en-IN')}/{billing === 'yearly' ? 'year' : 'month'}
                </strong>{' '}
                via Razorpay. You can cancel anytime.
              </DialogDescription>
            </DialogHeader>

            <ul className="space-y-1 my-2">
              {confirmPlan.features.map((f) => (
                <li key={f} className="flex items-center gap-2 text-sm">
                  <Check className="h-4 w-4 text-green-500 shrink-0" />
                  {f}
                </li>
              ))}
            </ul>

            <DialogFooter className="gap-2">
              <Button variant="outline" onClick={() => setConfirmPlan(null)}>Cancel</Button>
              <Button onClick={() => openRazorpay(confirmPlan)} disabled={!!actionLoading}>
                {actionLoading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <CreditCard className="h-4 w-4 mr-2" />}
                Pay ₹{getPrice(confirmPlan).toLocaleString('en-IN')}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </DashboardLayout>
  );
};

export default Subscription;
