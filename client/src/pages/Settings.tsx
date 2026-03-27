import { useState, useEffect } from 'react';
import { DashboardLayout } from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { User, Bell, Lock, Smartphone, Moon, Sun, Loader2, Crown } from "lucide-react";
import { Link } from "react-router-dom";
import { useTheme } from "next-themes";
import { useAuth } from "@/contexts/AuthContext";
import { authApi } from "@/api";
import { toast } from "sonner";

const Settings = () => {
  const { theme, setTheme } = useTheme();
  const { user } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [settings, setSettings] = useState<any>({
    mfa_enabled: false, biometric_enabled: true, transaction_alerts: true,
    unusual_activity_alerts: true, budget_alerts: true, insights_tips: false, auto_refresh: true,
  });
  const [saving, setSaving] = useState(false);
  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '' });

  useEffect(() => {
    authApi.getMe().then((u: any) => {
      setName(u.name);
      setSettings({
        mfa_enabled: !!u.mfa_enabled, biometric_enabled: !!u.biometric_enabled,
        transaction_alerts: !!u.transaction_alerts, unusual_activity_alerts: !!u.unusual_activity_alerts,
        budget_alerts: !!u.budget_alerts, insights_tips: !!u.insights_tips, auto_refresh: !!u.auto_refresh,
      });
    }).catch(() => {});
  }, []);

  const handleSaveProfile = async () => {
    setSaving(true);
    try {
      await authApi.updateProfile({ name });
      toast.success('Profile updated');
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveSettings = async () => {
    setSaving(true);
    try {
      await authApi.updateSettings(settings);
      toast.success('Settings saved');
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async () => {
    if (!passwords.currentPassword || !passwords.newPassword) return toast.error('Fill in both fields');
    setSaving(true);
    try {
      await authApi.changePassword(passwords);
      toast.success('Password changed');
      setPasswords({ currentPassword: '', newPassword: '' });
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const toggle = (key: string) => setSettings((prev: any) => ({ ...prev, [key]: !prev[key] }));

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Settings</h1>
          <p className="text-muted-foreground mt-1">Manage your account and preferences</p>
        </div>

        <Card className="shadow-card">
          <CardHeader>
            <div className="flex items-center gap-2"><User className="h-5 w-5 text-primary" /><CardTitle>Profile Information</CardTitle></div>
            <CardDescription>Update your personal details</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="name">Full Name</Label>
                <Input id="name" value={name} onChange={(e) => setName(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">Email Address</Label>
                <Input id="email" type="email" value={user?.email || ''} disabled />
              </div>
            </div>
            <Button onClick={handleSaveProfile} disabled={saving}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}Save Changes
            </Button>
          </CardContent>
        </Card>

        <Card className="shadow-card">
          <CardHeader>
            <div className="flex items-center gap-2"><Lock className="h-5 w-5 text-primary" /><CardTitle>Security & Authentication</CardTitle></div>
            <CardDescription>Manage your security preferences</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex items-center justify-between">
              <div><Label>Multi-Factor Authentication (MFA)</Label><p className="text-sm text-muted-foreground">Add an extra layer of security</p></div>
              <Switch checked={settings.mfa_enabled} onCheckedChange={() => toggle('mfa_enabled')} />
            </div>
            <div className="flex items-center justify-between">
              <div><Label>Biometric Login</Label><p className="text-sm text-muted-foreground">Use fingerprint or face recognition</p></div>
              <Switch checked={settings.biometric_enabled} onCheckedChange={() => toggle('biometric_enabled')} />
            </div>
            <div className="pt-4 border-t space-y-4">
              <h4 className="font-medium">Change Password</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Current Password</Label>
                  <Input type="password" value={passwords.currentPassword} onChange={(e) => setPasswords(p => ({ ...p, currentPassword: e.target.value }))} />
                </div>
                <div className="space-y-2">
                  <Label>New Password</Label>
                  <Input type="password" value={passwords.newPassword} onChange={(e) => setPasswords(p => ({ ...p, newPassword: e.target.value }))} />
                </div>
              </div>
              <Button variant="outline" onClick={handleChangePassword} disabled={saving}>Change Password</Button>
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-card">
          <CardHeader>
            <div className="flex items-center gap-2"><Bell className="h-5 w-5 text-primary" /><CardTitle>Notifications</CardTitle></div>
            <CardDescription>Choose what you want to be notified about</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {[
              ['transaction_alerts', 'Transaction Alerts', 'Get notified for all transactions'],
              ['unusual_activity_alerts', 'Unusual Activity Alerts', 'Alert for suspicious transactions'],
              ['budget_alerts', 'Budget Alerts', 'Notify when nearing budget limits'],
              ['insights_tips', 'Insights & Tips', 'Weekly financial insights'],
            ].map(([key, label, desc]) => (
              <div key={key} className="flex items-center justify-between">
                <div><Label>{label}</Label><p className="text-sm text-muted-foreground">{desc}</p></div>
                <Switch checked={settings[key]} onCheckedChange={() => toggle(key)} />
              </div>
            ))}
            <Button onClick={handleSaveSettings} disabled={saving}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}Save Notification Settings
            </Button>
          </CardContent>
        </Card>

        <Card className="shadow-card">
          <CardHeader>
            <div className="flex items-center gap-2"><Smartphone className="h-5 w-5 text-primary" /><CardTitle>App Preferences</CardTitle></div>
            <CardDescription>Customize your app experience</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div><Label>Theme</Label><p className="text-sm text-muted-foreground">Switch between light and dark mode</p></div>
              <div className="flex items-center gap-2">
                <Button variant={theme === 'light' ? 'default' : 'outline'} size="sm" onClick={() => setTheme('light')} className="gap-2"><Sun className="h-4 w-4" />Light</Button>
                <Button variant={theme === 'dark' ? 'default' : 'outline'} size="sm" onClick={() => setTheme('dark')} className="gap-2"><Moon className="h-4 w-4" />Dark</Button>
              </div>
            </div>
            <div className="flex items-center justify-between">
              <div><Label>Auto-refresh Dashboard</Label><p className="text-sm text-muted-foreground">Daily at 06:00 IST</p></div>
              <Switch checked={settings.auto_refresh} onCheckedChange={() => toggle('auto_refresh')} />
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-card">
          <CardHeader>
            <div className="flex items-center gap-2"><Crown className="h-5 w-5 text-yellow-500" /><CardTitle>Subscription</CardTitle></div>
            <CardDescription>Your current plan and billing</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <p className="font-semibold text-foreground text-lg">Manage your plan</p>
              <p className="text-sm text-muted-foreground">View plans, billing and upgrade options</p>
            </div>
            <Button asChild variant="outline">
              <Link to="/subscription">Manage Subscription</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default Settings;
