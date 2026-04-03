import { useState, useEffect } from 'react';
import { PaywallGate } from '@/components/PaywallGate';
import { DashboardLayout } from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AlertCircle, Calculator, Target, Loader2 } from "lucide-react";
import { Cell, Pie, PieChart as RechartsPie, ResponsiveContainer, Tooltip } from "recharts";
import { toast } from "sonner";
import { portfolioApi } from "@/api";


const renderCustomLabel = ({ cx, cy, midAngle, innerRadius, outerRadius, name, percent }: any) => {
  const RADIAN = Math.PI / 180;
  const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
  const x = cx + radius * Math.cos(-midAngle * RADIAN);
  const y = cy + radius * Math.sin(-midAngle * RADIAN);
  if (percent < 0.05) return null;
  return (
    <text x={x} y={y} fill="white" textAnchor="middle" dominantBaseline="central" fontSize={11} fontWeight={600}>
      {name}
    </text>
  );
};

const Portfolio = () => {
  const [allocations, setAllocations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [simulatorAllocation, setSimulatorAllocation] = useState({ equity: 45, debt: 30, realEstate: 15, gold: 8, cash: 2 });
  const [simulationResults, setSimulationResults] = useState({ expectedReturn: 0, risk: 0, projectedValue: 0, rebalancingCost: 0 });

  useEffect(() => {
    portfolioApi.getPortfolio()
      .then(setAllocations)
      .catch((err: any) => toast.error(err.message))
      .finally(() => setLoading(false));
  }, []);

  const totalValue = allocations.reduce((s, a) => s + Number(a.current_value), 0);

  const getRebalancingStatus = () => {
    const deviations = allocations.map(a => ({
      name: a.asset_class,
      deviation: Math.abs(Number(a.current_percent) - Number(a.target_percent)),
      status: Math.abs(Number(a.current_percent) - Number(a.target_percent)) > 5 ? 'high' : Math.abs(Number(a.current_percent) - Number(a.target_percent)) > 2 ? 'medium' : 'low',
    }));
    const maxDeviation = deviations.length ? Math.max(...deviations.map(d => d.deviation)) : 0;
    return { needsRebalancing: maxDeviation > 5, maxDeviation, deviations, status: maxDeviation > 10 ? 'critical' : maxDeviation > 5 ? 'moderate' : 'good' };
  };

  const rebalancingStatus = getRebalancingStatus();

  const calculateSimulation = () => {
    const a = simulatorAllocation;
    const total = Object.values(a).reduce((s, v) => s + v, 0);
    if (total !== 100) { toast.error('Total allocation must equal 100%'); return; }
    const returns = { equity: 14.5, debt: 7.2, realEstate: 9.8, gold: 6.5, cash: 4.0 };
    const risks = { equity: 18.5, debt: 4.2, realEstate: 12.0, gold: 15.8, cash: 1.0 };
    const expectedReturn = Object.entries(a).reduce((s, [k, v]) => s + (v / 100) * returns[k as keyof typeof returns], 0);
    const portfolioRisk = Math.sqrt(Object.entries(a).reduce((s, [k, v]) => s + Math.pow((v / 100) * risks[k as keyof typeof risks], 2), 0));
    const projectedValue = totalValue * Math.pow(1 + expectedReturn / 100, 5);
    setSimulationResults({ expectedReturn: Math.round(expectedReturn * 100) / 100, risk: Math.round(portfolioRisk * 100) / 100, projectedValue: Math.round(projectedValue), rebalancingCost: Math.round(totalValue * 0.005) });
    toast.success('Simulation calculated successfully!');
  };

  const simulatorData = [
    { name: 'Equity', value: simulatorAllocation.equity, color: 'hsl(217, 91%, 60%)' },
    { name: 'Debt', value: simulatorAllocation.debt, color: 'hsl(142, 71%, 45%)' },
    { name: 'Real Estate', value: simulatorAllocation.realEstate, color: 'hsl(38, 92%, 50%)' },
    { name: 'Gold', value: simulatorAllocation.gold, color: 'hsl(45, 93%, 47%)' },
    { name: 'Cash', value: simulatorAllocation.cash, color: 'hsl(215, 20%, 65%)' },
  ];

  if (loading) return <DashboardLayout><div className="flex items-center justify-center h-64"><Loader2 className="h-8 w-8 animate-spin" /></div></DashboardLayout>;

  return (
    <PaywallGate required="pro" feature="Portfolio management">
    <DashboardLayout>
      <div className="space-y-8">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Portfolio Management</h1>
          <p className="text-muted-foreground mt-1">Monitor allocation, rebalance, and simulate scenarios</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <Card><CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground">Total Value</CardTitle></CardHeader>
            <CardContent><div className="text-2xl font-bold">₹{(totalValue / 100000).toFixed(1)}L</div></CardContent></Card>
          <Card><CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground">Rebalancing</CardTitle></CardHeader>
            <CardContent>
              <div className={`text-2xl font-bold ${rebalancingStatus.status === 'good' ? 'text-success' : rebalancingStatus.status === 'moderate' ? 'text-warning' : 'text-destructive'}`}>
                {rebalancingStatus.status.toUpperCase()}
              </div>
              <p className="text-xs text-muted-foreground">Max deviation: {rebalancingStatus.maxDeviation.toFixed(1)}%</p>
            </CardContent></Card>
        </div>

        <Tabs defaultValue="current" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="current">Current Portfolio</TabsTrigger>
            <TabsTrigger value="simulator">Allocation Simulator</TabsTrigger>
          </TabsList>

          <TabsContent value="current" className="space-y-6">
            <Card className={`border-l-4 ${rebalancingStatus.needsRebalancing ? 'border-l-warning' : 'border-l-success'}`}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-2"><Target className="h-5 w-5" />Rebalancing Status</CardTitle>
                  <Badge variant={rebalancingStatus.needsRebalancing ? 'destructive' : 'default'}>
                    {rebalancingStatus.needsRebalancing ? 'Action Required' : 'Well Balanced'}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {rebalancingStatus.deviations.map((d, i) => (
                    <div key={i} className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                      <div className="flex items-center gap-3">
                        <span className="font-medium">{d.name}</span>
                        <Badge variant={d.status === 'high' ? 'destructive' : d.status === 'medium' ? 'secondary' : 'outline'}>{d.deviation.toFixed(1)}% deviation</Badge>
                      </div>
                      <div className="text-sm text-muted-foreground">
                        Current: {allocations.find(a => a.asset_class === d.name)?.current_percent}% | Target: {allocations.find(a => a.asset_class === d.name)?.target_percent}%
                      </div>
                    </div>
                  ))}
                </div>
                {rebalancingStatus.needsRebalancing && (
                  <div className="mt-4 p-4 bg-warning/10 rounded-lg border border-warning/20">
                    <p className="text-sm"><AlertCircle className="h-4 w-4 inline mr-2" />Your portfolio has drifted from target allocation. Consider rebalancing.</p>
                  </div>
                )}
              </CardContent>
            </Card>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card>
                <CardHeader><CardTitle>Current Allocation</CardTitle><CardDescription>Your actual portfolio distribution</CardDescription></CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <RechartsPie>
                      <Pie data={allocations.map(a => ({ name: a.asset_class, value: Number(a.current_percent), fill: a.color }))} cx="50%" cy="50%" innerRadius={60} outerRadius={120} dataKey="value">
                        {allocations.map((a, i) => <Cell key={i} fill={a.color} />)}
                      </Pie>
                      <Tooltip contentStyle={{ backgroundColor: 'hsl(0,0%,14%)', border: '1px solid hsl(0,0%,22%)', borderRadius: '6px', color: 'hsl(0,0%,95%)' }} itemStyle={{ color: 'hsl(0,0%,85%)' }} labelStyle={{ color: 'hsl(0,0%,60%)' }} formatter={(v) => [`${v}%`, 'Allocation']} />
                    </RechartsPie>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
              <Card>
                <CardHeader><CardTitle>Asset Breakdown</CardTitle><CardDescription>Value and allocation details</CardDescription></CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {allocations.map((a, i) => (
                      <div key={i} className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                        <div className="flex items-center gap-3">
                          <div className="w-4 h-4 rounded-full" style={{ backgroundColor: a.color }}></div>
                          <span className="font-medium">{a.asset_class}</span>
                        </div>
                        <div className="text-right">
                          <div className="font-semibold">₹{(Number(a.current_value) / 100000).toFixed(1)}L</div>
                          <div className="text-sm text-muted-foreground">{a.current_percent}%</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="simulator" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2"><Calculator className="h-5 w-5" />Allocation Simulator</CardTitle>
                <CardDescription>Simulate different allocation scenarios and see projected outcomes</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  <div className="space-y-6">
                    <h4 className="font-semibold">Adjust Allocation (%)</h4>
                    <div className="space-y-4">
                      {Object.entries(simulatorAllocation).map(([key, val]) => (
                        <div key={key}>
                          <Label htmlFor={key}>{key.charAt(0).toUpperCase() + key.slice(1)}</Label>
                          <Input id={key} type="number" min="0" max="100" value={val}
                            onChange={(e) => setSimulatorAllocation(prev => ({ ...prev, [key]: parseInt(e.target.value) || 0 }))} className="mt-1" />
                        </div>
                      ))}
                    </div>
                    <div className="pt-4 border-t">
                      <div className="flex justify-between items-center mb-4">
                        <span className="font-medium">Total:</span>
                        <span className={`font-bold ${Object.values(simulatorAllocation).reduce((a, b) => a + b, 0) === 100 ? 'text-success' : 'text-destructive'}`}>
                          {Object.values(simulatorAllocation).reduce((a, b) => a + b, 0)}%
                        </span>
                      </div>
                      <Button onClick={calculateSimulation} className="w-full">Calculate Scenario</Button>
                    </div>
                  </div>
                  <div className="space-y-6">
                    <h4 className="font-semibold mb-4">Simulated Allocation</h4>
                    <ResponsiveContainer width="100%" height={250}>
                      <RechartsPie>
                        <Pie data={simulatorData} cx="50%" cy="50%" innerRadius={50} outerRadius={100} dataKey="value">
                          {simulatorData.map((e, i) => <Cell key={i} fill={e.color} />)}
                        </Pie>
                        <Tooltip contentStyle={{ backgroundColor: 'hsl(0,0%,14%)', border: '1px solid hsl(0,0%,22%)', borderRadius: '6px', color: 'hsl(0,0%,95%)' }} itemStyle={{ color: 'hsl(0,0%,85%)' }} labelStyle={{ color: 'hsl(0,0%,60%)' }} formatter={(v) => [`${v}%`, 'Allocation']} />
                      </RechartsPie>
                    </ResponsiveContainer>
                    {simulationResults.expectedReturn > 0 && (
                      <div className="grid grid-cols-2 gap-4">
                        <div className="p-3 bg-primary/10 rounded-lg">
                          <div className="text-sm text-muted-foreground">Expected Return</div>
                          <div className="text-lg font-bold text-primary">{simulationResults.expectedReturn}%</div>
                        </div>
                        <div className="p-3 bg-warning/10 rounded-lg">
                          <div className="text-sm text-muted-foreground">Risk Level</div>
                          <div className="text-lg font-bold text-warning">{simulationResults.risk}%</div>
                        </div>
                        <div className="p-3 bg-success/10 rounded-lg">
                          <div className="text-sm text-muted-foreground">5-Year Value</div>
                          <div className="text-lg font-bold text-success">₹{(simulationResults.projectedValue / 100000).toFixed(1)}L</div>
                        </div>
                        <div className="p-3 bg-muted/50 rounded-lg">
                          <div className="text-sm text-muted-foreground">Rebalancing Cost</div>
                          <div className="text-lg font-bold">₹{simulationResults.rebalancingCost.toLocaleString()}</div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
    </PaywallGate>
  );
};

export default Portfolio;
