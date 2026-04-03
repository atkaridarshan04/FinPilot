import { DashboardLayout } from "@/components/DashboardLayout";
import { PaywallGate } from '@/components/PaywallGate';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TrendingUp, AlertCircle, Star, CheckCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/contexts/AuthContext";
import { getConcreteInsights } from "@/utils/concreteInsights";

const Insights = () => {
  const { user } = useAuth();
  const insights = user ? getConcreteInsights(user.role) : [];

  const recommendations = insights.filter(i => i.type === 'recommendation');
  const warnings = insights.filter(i => i.type === 'warning');
  const positiveInsights = insights.filter(i => i.type === 'positive');

  const riskVariant = (r?: string): 'default' | 'secondary' | 'destructive' | 'outline' =>
    r === 'low' ? 'default' : r === 'medium' ? 'secondary' : r === 'high' ? 'destructive' : 'outline';

  const riskBg = (r?: string) =>
    r === 'low' ? 'border-success/20 bg-success/5'
    : r === 'medium' ? 'border-warning/20 bg-warning/5'
    : r === 'high' ? 'border-destructive/20 bg-destructive/5'
    : 'border-border';

  return (
    <PaywallGate required="pro" feature="Financial insights">
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Financial Insights</h1>
          <p className="text-muted-foreground text-sm mt-1">
            AI-powered recommendations for your {user?.role?.replace('_', ' ')} profile
          </p>
        </div>

        <Tabs defaultValue="recommendations">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="recommendations" className="flex items-center gap-2">
              <Star className="h-3.5 w-3.5" /> Recommendations
            </TabsTrigger>
            <TabsTrigger value="warnings" className="flex items-center gap-2">
              <AlertCircle className="h-3.5 w-3.5" /> Warnings
            </TabsTrigger>
            <TabsTrigger value="positive" className="flex items-center gap-2">
              <TrendingUp className="h-3.5 w-3.5" /> Positives
            </TabsTrigger>
          </TabsList>

          <TabsContent value="recommendations" className="space-y-3 mt-4">
            {recommendations.length === 0
              ? <p className="text-muted-foreground text-sm">No recommendations at this time.</p>
              : recommendations.map((insight) => (
                <Card key={insight.id} className={`border ${riskBg(insight.riskLevel)}`}>
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between gap-2">
                      <CardTitle className="text-sm font-semibold">{insight.title}</CardTitle>
                      {insight.riskLevel && (
                        <Badge variant={riskVariant(insight.riskLevel)} className="shrink-0">
                          {insight.riskLevel} risk
                        </Badge>
                      )}
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    <p className="text-sm text-muted-foreground">{insight.description}</p>
                    {insight.expectedReturn && (
                      <p className="text-xs text-success font-medium">Expected: {insight.expectedReturn}</p>
                    )}
                    {insight.actionItems?.length > 0 && (
                      <ul className="text-xs text-muted-foreground space-y-0.5 mt-1">
                        {insight.actionItems.map((a, i) => <li key={i} className="flex gap-1.5"><span className="text-primary">•</span>{a}</li>)}
                      </ul>
                    )}
                  </CardContent>
                </Card>
              ))
            }
          </TabsContent>

          <TabsContent value="warnings" className="space-y-3 mt-4">
            {warnings.length === 0
              ? <p className="text-muted-foreground text-sm">No warnings at this time.</p>
              : warnings.map((insight) => (
                <Card key={insight.id} className="border border-destructive/20 bg-destructive/5">
                  <CardHeader className="pb-2">
                    <div className="flex items-center gap-2">
                      <AlertCircle className="h-4 w-4 text-destructive shrink-0" />
                      <CardTitle className="text-sm font-semibold">{insight.title}</CardTitle>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    <p className="text-sm text-muted-foreground">{insight.description}</p>
                    {insight.actionItems?.length > 0 && (
                      <ul className="text-xs text-muted-foreground space-y-0.5">
                        {insight.actionItems.map((a, i) => <li key={i} className="flex gap-1.5"><span className="text-destructive">•</span>{a}</li>)}
                      </ul>
                    )}
                  </CardContent>
                </Card>
              ))
            }
          </TabsContent>

          <TabsContent value="positive" className="space-y-3 mt-4">
            {positiveInsights.length === 0
              ? <p className="text-muted-foreground text-sm">No positive trends yet.</p>
              : positiveInsights.map((insight) => (
                <Card key={insight.id} className="border border-success/20 bg-success/5">
                  <CardHeader className="pb-2">
                    <div className="flex items-center gap-2">
                      <CheckCircle className="h-4 w-4 text-success shrink-0" />
                      <CardTitle className="text-sm font-semibold">{insight.title}</CardTitle>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground">{insight.description}</p>
                  </CardContent>
                </Card>
              ))
            }
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
    </PaywallGate>
  );
};

export default Insights;
