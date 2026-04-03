import { useState, useEffect } from 'react';
import { DashboardLayout } from "@/components/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { Download, Filter, Search, TrendingUp, TrendingDown, Loader2 } from "lucide-react";
import { transactionApi } from "@/api";
import { toast } from "sonner";

const Transactions = () => {
  const [transactions, setTransactions] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [summary, setSummary] = useState<any>({});
  const [monthlyData, setMonthlyData] = useState<any[]>([]);
  const [categoryData, setCategoryData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filtering, setFiltering] = useState(false);
  const [selectedMonth, setSelectedMonth] = useState('all');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    const init = async () => {
      try {
        const [sum, trends, cats] = await Promise.all([
          transactionApi.getSummary(),
          transactionApi.getMonthlyTrends(),
          transactionApi.getCategoryBreakdown(),
        ]);
        setSummary(sum);
        setMonthlyData(trends.map((t: any) => ({ month: t.month.slice(0, 3), income: Number(t.income), expenses: Number(t.expenses) })));
        setCategoryData(cats.map((c: any) => ({ category: c.category, amount: Number(c.amount) })));
        await loadTransactions();
      } catch (err: any) {
        toast.error(err.message || 'Failed to load transactions');
      } finally {
        setLoading(false);
      }
    };
    init();
  }, []);

  const loadTransactions = async (params: Record<string, string> = {}) => {
    const { data, count } = await transactionApi.getTransactions({ limit: '50', page: '1', ...params })
      .then((r: any) => ({ data: r.transactions, count: r.total }));
    setTransactions(data);
    setTotal(count);
  };

  const applyFilters = async () => {
    setFiltering(true);
    try {
      const params: Record<string, string> = {};
      if (selectedMonth !== 'all') params.month = selectedMonth;
      if (selectedCategory !== 'all') params.category = selectedCategory;
      if (searchTerm) params.search = searchTerm;
      await loadTransactions(params);
    } finally {
      setFiltering(false);
    }
  };

  const formatCurrency = (amount: number) => `₹${Math.abs(amount).toLocaleString()}`;
  const formatDate = (d: string) => new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });

  if (loading) return <DashboardLayout><div className="flex items-center justify-center h-64"><Loader2 className="h-8 w-8 animate-spin" /></div></DashboardLayout>;

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Transactions</h1>
            <p className="text-muted-foreground mt-1">Complete transaction history and spending analysis</p>
          </div>
          <Button variant="outline"><Download className="h-4 w-4 mr-2" />Export CSV</Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground">Total Transactions</CardTitle></CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{Number(summary.total_transactions || 0).toLocaleString()}</div>
              <p className="text-xs text-muted-foreground">Last 12 months</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground">Total Income</CardTitle></CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-success">{formatCurrency(summary.total_income || 0)}</div>
              <p className="text-xs text-success flex items-center"><TrendingUp className="h-3 w-3 mr-1" />+8.5% vs last year</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground">Total Expenses</CardTitle></CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-destructive">{formatCurrency(summary.total_expenses || 0)}</div>
              <p className="text-xs text-destructive flex items-center"><TrendingDown className="h-3 w-3 mr-1" />+3.2% vs last year</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground">Average Monthly</CardTitle></CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{formatCurrency((summary.total_expenses || 0) / 12)}</div>
              <p className="text-xs text-muted-foreground">Monthly spending</p>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader><CardTitle>Monthly Trends</CardTitle></CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={monthlyData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="month" />
                  <YAxis />
                  <Tooltip contentStyle={{ backgroundColor: 'hsl(0,0%,14%)', border: '1px solid hsl(0,0%,22%)', borderRadius: '6px', color: 'hsl(0,0%,95%)' }} itemStyle={{ color: 'hsl(0,0%,85%)' }} labelStyle={{ color: 'hsl(0,0%,60%)' }} formatter={(v) => [`₹${Number(v).toLocaleString()}`, '']} />
                  <Line type="monotone" dataKey="income" stroke="hsl(142, 71%, 45%)" name="Income" />
                  <Line type="monotone" dataKey="expenses" stroke="hsl(0, 84%, 60%)" name="Expenses" />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Category Breakdown</CardTitle></CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={categoryData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="category" />
                  <YAxis />
                  <Tooltip contentStyle={{ backgroundColor: 'hsl(0,0%,14%)', border: '1px solid hsl(0,0%,22%)', borderRadius: '6px', color: 'hsl(0,0%,95%)' }} itemStyle={{ color: 'hsl(0,0%,85%)' }} labelStyle={{ color: 'hsl(0,0%,60%)' }} formatter={(v) => [`₹${Number(v).toLocaleString()}`, 'Amount']} />
                  <Bar dataKey="amount" fill="hsl(217, 91%, 60%)" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><Filter className="h-5 w-5" />Filter Transactions</CardTitle></CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-4">
              <div className="flex items-center gap-2">
                <Search className="h-4 w-4" />
                <Input placeholder="Search merchant or category..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="w-64" />
              </div>
              <Select value={selectedMonth} onValueChange={setSelectedMonth}>
                <SelectTrigger className="w-40"><SelectValue placeholder="Select month" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Months</SelectItem>
                  {Array.from({ length: 12 }, (_, i) => (
                    <SelectItem key={i} value={(i + 1).toString()}>{new Date(0, i).toLocaleString('default', { month: 'long' })}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                <SelectTrigger className="w-40"><SelectValue placeholder="Select category" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  {['Food', 'Transport', 'Shopping', 'Entertainment', 'Healthcare', 'Utilities', 'Income'].map(c => (
                    <SelectItem key={c} value={c}>{c}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button onClick={applyFilters} disabled={filtering}>
                {filtering ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}Apply Filters
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Transaction History ({total.toLocaleString()} transactions)</CardTitle></CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Merchant</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Account</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {transactions.map((t) => (
                  <TableRow key={t.id}>
                    <TableCell>{formatDate(t.date)}</TableCell>
                    <TableCell className="font-medium">{t.merchant}</TableCell>
                    <TableCell><Badge variant="outline">{t.category}</Badge></TableCell>
                    <TableCell>{t.account_name}</TableCell>
                    <TableCell className={`font-semibold ${t.amount > 0 ? 'text-success' : 'text-destructive'}`}>
                      {t.amount > 0 ? '+' : ''}{formatCurrency(t.amount)}
                    </TableCell>
                    <TableCell><Badge variant="default">{t.status}</Badge></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default Transactions;
