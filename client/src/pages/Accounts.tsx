import { useState, useEffect } from 'react';
import { DashboardLayout } from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Link2, Download, IndianRupee, DollarSign, Building2, Wallet, CreditCard, TrendingUp, ShoppingBag, Utensils, Car, Film, Loader2 } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "sonner";
import CryptoWallet from "@/components/CryptoWallet";
import ConnectAccountDialog from "@/components/ConnectAccountDialog";
import AccountDetailsDialog from "@/components/AccountDetailsDialog";
import { accountApi, transactionApi } from "@/api";
import { downloadCSV } from "@/utils/accountSync";

const Accounts = () => {
  const [activeTab, setActiveTab] = useState("traditional");
  const [accounts, setAccounts] = useState<any[]>([]);
  const [summary, setSummary] = useState<any>({});
  const [recentTransactions, setRecentTransactions] = useState<any[]>([]);
  const [connectDialogOpen, setConnectDialogOpen] = useState(false);
  const [selectedAccount, setSelectedAccount] = useState<any>(null);
  const [detailsDialogOpen, setDetailsDialogOpen] = useState(false);
  const [syncingAccounts, setSyncingAccounts] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const [accs, sum, txns] = await Promise.all([
          accountApi.getAccounts(),
          accountApi.getSummary(),
          transactionApi.getTransactions({ limit: '5' }),
        ]);
        setAccounts(accs);
        setSummary(sum);
        setRecentTransactions(txns.transactions || []);
      } catch (err: any) {
        toast.error(err.message || 'Failed to load accounts');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const formatCurrency = (amount: number, currency = 'INR') => {
    if (currency === 'INR') return `₹${Number(amount).toLocaleString('en-IN')}`;
    return `$${Number(amount).toLocaleString('en-US')}`;
  };

  const formatDate = (dateString: string) =>
    new Date(dateString).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

  const getCategoryIcon = (category: string) => {
    switch (category.toLowerCase()) {
      case 'income': return <TrendingUp className="h-4 w-4 text-success" />;
      case 'shopping': return <ShoppingBag className="h-4 w-4 text-primary" />;
      case 'food': return <Utensils className="h-4 w-4 text-warning" />;
      case 'transport': return <Car className="h-4 w-4 text-info" />;
      case 'entertainment': return <Film className="h-4 w-4 text-purple-500" />;
      default: return <CreditCard className="h-4 w-4 text-muted-foreground" />;
    }
  };

  const handleSyncAccount = async (accountId: string) => {
    setSyncingAccounts(prev => [...prev, accountId]);
    try {
      await accountApi.syncAccount(accountId);
      toast.success('Account synced successfully!');
      const accs = await accountApi.getAccounts();
      setAccounts(accs);
    } catch {
      toast.error('Sync failed. Please try again.');
    } finally {
      setSyncingAccounts(prev => prev.filter(id => id !== accountId));
    }
  };

  const handleExportData = () => {
    const csvHeaders = ['Account Name', 'Type', 'Institution', 'Balance', 'Currency', 'Status'];
    const csvRows = [csvHeaders.join(',')];
    accounts.forEach(a => csvRows.push([a.name, a.type, a.institution, a.balance, a.currency, a.status].join(',')));
    downloadCSV(csvRows.join('\n'), 'finpilot_accounts_export.csv');
    toast.success('Account data exported successfully!');
  };

  if (loading) return <DashboardLayout><div className="flex items-center justify-center h-64"><Loader2 className="h-8 w-8 animate-spin" /></div></DashboardLayout>;

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Accounts</h1>
            <p className="text-muted-foreground mt-1">Manage your bank accounts and crypto wallets</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setConnectDialogOpen(true)}>
              <Link2 className="h-4 w-4 mr-2" />Connect Account
            </Button>
            <Button variant="outline" onClick={handleExportData}>
              <Download className="h-4 w-4 mr-2" />Export Data
            </Button>
          </div>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="traditional">Traditional Banking</TabsTrigger>
            <TabsTrigger value="crypto">Crypto Wallets</TabsTrigger>
          </TabsList>

          <TabsContent value="traditional" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <Card className="shadow-card hover:shadow-elevated transition-shadow">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">Total Balance</CardTitle>
                  <Wallet className="h-4 w-4 text-primary" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-foreground">₹{Number(summary.total_inr || 0).toLocaleString('en-IN')}</div>
                  <p className="text-xs text-success">Across all accounts</p>
                </CardContent>
              </Card>
              <Card className="shadow-card hover:shadow-elevated transition-shadow">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">Active Accounts</CardTitle>
                  <Building2 className="h-4 w-4 text-success" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-foreground">{summary.active_accounts || 0}</div>
                  <p className="text-xs text-muted-foreground">Connected banks</p>
                </CardContent>
              </Card>
              <Card className="shadow-card hover:shadow-elevated transition-shadow">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">Total Accounts</CardTitle>
                  <IndianRupee className="h-4 w-4 text-success" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-foreground">{summary.total_accounts || 0}</div>
                  <p className="text-xs text-muted-foreground">All linked accounts</p>
                </CardContent>
              </Card>
              <Card className="shadow-card hover:shadow-elevated transition-shadow">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">Foreign Currency</CardTitle>
                  <DollarSign className="h-4 w-4 text-warning" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-foreground">${Number(summary.total_usd || 0).toLocaleString('en-US')}</div>
                  <p className="text-xs text-muted-foreground">USD equivalent</p>
                </CardContent>
              </Card>
            </div>

            <Card className="shadow-card">
              <CardHeader>
                <CardTitle>Connected Accounts</CardTitle>
                <CardDescription>Your linked bank accounts and their current balances</CardDescription>
              </CardHeader>
              <CardContent>
                {accounts.length === 0 ? (
                  <p className="text-muted-foreground text-center py-8">No accounts connected yet. Click "Connect Account" to add one.</p>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Account Name</TableHead>
                        <TableHead>Type</TableHead>
                        <TableHead>Institution</TableHead>
                        <TableHead>Balance</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {accounts.map((account) => (
                        <TableRow key={account.id}>
                          <TableCell className="font-medium">{account.name}</TableCell>
                          <TableCell><Badge variant="outline">{account.type}</Badge></TableCell>
                          <TableCell>{account.institution}</TableCell>
                          <TableCell className="font-semibold">{formatCurrency(account.balance, account.currency)}</TableCell>
                          <TableCell>
                            <Badge variant={account.status === 'Active' ? 'default' : 'secondary'}>{account.status}</Badge>
                          </TableCell>
                          <TableCell>
                            <div className="flex gap-2">
                              <Button size="sm" variant="outline" onClick={() => { setSelectedAccount(account); setDetailsDialogOpen(true); }}>View</Button>
                              <Button size="sm" variant="outline" onClick={() => handleSyncAccount(account.id)} disabled={syncingAccounts.includes(account.id)}>
                                {syncingAccounts.includes(account.id) ? <><Loader2 className="h-3 w-3 mr-1 animate-spin" />Syncing...</> : 'Sync'}
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>

            <Card className="shadow-card">
              <CardHeader>
                <CardTitle>Recent Transactions</CardTitle>
                <CardDescription>Latest transactions across all your accounts</CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Merchant</TableHead>
                      <TableHead>Category</TableHead>
                      <TableHead>Amount</TableHead>
                      <TableHead>Type</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {recentTransactions.map((t) => (
                      <TableRow key={t.id}>
                        <TableCell className="text-sm">{formatDate(t.date)}</TableCell>
                        <TableCell className="font-medium">{t.merchant}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">{getCategoryIcon(t.category)}<span>{t.category}</span></div>
                        </TableCell>
                        <TableCell className={`font-semibold ${t.amount > 0 ? 'text-success' : 'text-destructive'}`}>
                          {t.amount > 0 ? '+' : ''}₹{Math.abs(t.amount).toLocaleString()}
                        </TableCell>
                        <TableCell>
                          <Badge variant={t.type === 'credit' ? 'default' : 'secondary'}>{t.type}</Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="crypto"><CryptoWallet /></TabsContent>
        </Tabs>

        <div className="text-center text-xs text-muted-foreground p-4 bg-muted/30 rounded-lg">
          <p>🟢 AMFI & SEBI Compliant | AES-256 Encrypted | TLS 1.3 Secured</p>
          <p className="mt-1">All account data synced via RBI-approved Account Aggregator framework.</p>
        </div>

        <ConnectAccountDialog open={connectDialogOpen} onOpenChange={setConnectDialogOpen} />
        <AccountDetailsDialog account={selectedAccount} open={detailsDialogOpen} onOpenChange={setDetailsDialogOpen} />
      </div>
    </DashboardLayout>
  );
};

export default Accounts;
