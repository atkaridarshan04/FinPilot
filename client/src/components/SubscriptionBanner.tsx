import { Link } from "react-router-dom";
import { Crown } from "lucide-react";
import { useSubscription } from "@/hooks/useSubscription";

export function SubscriptionBanner() {
  const { tier, loading } = useSubscription();
  if (loading || tier === 'pro' || tier === 'premium') return null;
  return (
    <div className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-primary/10 border border-primary/20 text-sm">
      <Crown className="h-4 w-4 text-primary shrink-0" />
      <span className="text-foreground">
        Unlock unlimited accounts, advanced insights & more —{" "}
        <Link to="/subscription" className="text-primary font-medium underline underline-offset-2 hover:no-underline">
          View plans
        </Link>
      </span>
    </div>
  );
}
