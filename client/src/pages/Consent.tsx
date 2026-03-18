import { useState, useEffect } from 'react';
import { DashboardLayout } from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Shield, CheckCircle2, XCircle, Clock, AlertTriangle, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { accountApi } from "@/api";

const Consent = () => {
  const [consents, setConsents] = useState<any[]>([]);
  const [revoking, setRevoking] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    accountApi.getConsents()
      .then(setConsents)
      .catch((err: any) => toast.error(err.message))
      .finally(() => setLoading(false));
  }, []);

  const handleRevoke = async (id: string) => {
    setRevoking(id);
    try {
      await accountApi.revokeConsent(id);
      setConsents(prev => prev.map(c => c.id === id ? { ...c, status: 'revoked' } : c));
      toast.success('Consent revoked successfully', { description: 'Data sharing has been stopped immediately.' });
    } catch (err: any) {
      toast.error(err.message || 'Revoke failed');
    } finally {
      setRevoking(null);
    }
  };

  if (loading) return <DashboardLayout><div className="flex items-center justify-center h-64"><Loader2 className="h-8 w-8 animate-spin" /></div></DashboardLayout>;

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Consent Center</h1>
          <p className="text-muted-foreground mt-1">Manage your data sharing preferences and privacy settings</p>
        </div>

        <Card className="shadow-card border-primary/20">
          <CardHeader>
            <div className="flex items-center gap-2"><Shield className="h-6 w-6 text-primary" /><CardTitle>Your Privacy, Your Control</CardTitle></div>
            <CardDescription>We use the RBI-approved Account Aggregator framework to securely access your financial data.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[['AES-256 Encrypted', 'All data is encrypted at rest and in transit'], ['TLS 1.3+ Security', 'Highest grade transport security'], ['RBI Compliant', 'Following all regulatory guidelines']].map(([title, desc]) => (
                <div key={title} className="p-4 rounded-lg bg-accent">
                  <div className="flex items-center gap-2 mb-2"><CheckCircle2 className="h-5 w-5 text-success" /><span className="font-semibold text-foreground">{title}</span></div>
                  <p className="text-sm text-muted-foreground">{desc}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <div className="space-y-4">
          <h2 className="text-2xl font-bold text-foreground">Active Consents</h2>
          {consents.length === 0 && <p className="text-muted-foreground">No consents found.</p>}
          {consents.map((consent) => (
            <Card key={consent.id} className={`shadow-card ${consent.status === 'revoked' ? 'opacity-60' : ''}`}>
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      {consent.provider}
                      {consent.status === 'active'
                        ? <Badge className="bg-success/10 text-success border-success/20">Active</Badge>
                        : <Badge variant="outline" className="bg-destructive/10 text-destructive border-destructive/20">Revoked</Badge>}
                    </CardTitle>
                    <CardDescription>Data types: {(typeof consent.data_types === 'string' ? JSON.parse(consent.data_types) : consent.data_types).join(', ')}</CardDescription>
                  </div>
                  {consent.status === 'active' && (
                    <Button variant="destructive" size="sm" onClick={() => handleRevoke(consent.id)} disabled={revoking === consent.id}>
                      {revoking === consent.id ? <><Clock className="h-4 w-4 mr-2 animate-spin" />Revoking...</> : <><XCircle className="h-4 w-4 mr-2" />Revoke Consent</>}
                    </Button>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div><span className="text-muted-foreground">Granted On:</span><p className="font-medium">{new Date(consent.granted_date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</p></div>
                  <div><span className="text-muted-foreground">Expires On:</span><p className="font-medium">{new Date(consent.expiry_date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</p></div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <Card className="shadow-card border-warning/20 bg-warning/5">
          <CardHeader>
            <div className="flex items-center gap-2"><AlertTriangle className="h-5 w-5 text-warning" /><CardTitle>Important Security Notice</CardTitle></div>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-foreground">When you revoke consent, we immediately stop fetching new data. Existing data is retained for 30 days as per RBI Account Aggregator guidelines.</p>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default Consent;
