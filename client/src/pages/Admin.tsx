import { useState, useEffect } from 'react';
import { DashboardLayout } from "@/components/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Users, Activity, Shield, Download, RefreshCw, AlertTriangle, Loader2 } from "lucide-react";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";
import { adminApi } from "@/api";
import { toast } from "sonner";

const COLORS = ['hsl(217, 91%, 60%)', 'hsl(142, 71%, 45%)', 'hsl(38, 92%, 50%)', 'hsl(215, 20%, 65%)'];

const Admin = () => {
  const [stats, setStats] = useState<any>({});
  const [users, setUsers] = useState<any[]>([]);
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      const [s, u, l] = await Promise.all([adminApi.getStats(), adminApi.getUsers(), adminApi.getLogs()]);
      setStats(s);
      setUsers(u);
      setLogs(l);
    } catch (err: any) {
      toast.error(err.message || 'Failed to load admin data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handleToggleUser = async (id: string, currentStatus: boolean) => {
    try {
      await adminApi.updateUserStatus(id, !currentStatus);
      setUsers(prev => prev.map(u => u.id === id ? { ...u, is_active: !currentStatus } : u));
      toast.success('User status updated');
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const pieData = (stats.by_role || []).map((r: any) => ({ name: r.role, value: Number(r.count) }));

  if (loading) return <DashboardLayout><div className="flex items-center justify-center h-64"><Loader2 className="h-8 w-8 animate-spin" /></div></DashboardLayout>;

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-foreground">System Administration</h1>
            <p className="text-muted-foreground mt-1">Monitor platform health and manage users</p>
          </div>
          <div className="flex gap-2">
            <Button onClick={load} variant="outline"><RefreshCw className="h-4 w-4 mr-2" />Refresh</Button>
            <Button onClick={() => toast.info('Audit download triggered')}><Download className="h-4 w-4 mr-2" />Download Audit</Button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card className=" hover: transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Total Users</CardTitle>
              <Users className="h-4 w-4 text-primary" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-foreground">{stats.total_users || 0}</div>
              <p className="text-xs text-success">+{stats.new_this_month || 0} this month</p>
            </CardContent>
          </Card>
          <Card className=" hover: transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">System Uptime</CardTitle>
              <Activity className="h-4 w-4 text-success" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-foreground">{stats.system_uptime}</div>
              <p className="text-xs text-success">Last 30 days</p>
            </CardContent>
          </Card>
          <Card className=" hover: transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Compliance Status</CardTitle>
              <Shield className="h-4 w-4 text-success" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-foreground">{stats.compliance_status}</div>
              <p className="text-xs text-success">All checks passed</p>
            </CardContent>
          </Card>
          <Card className=" hover: transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Active Alerts</CardTitle>
              <AlertTriangle className="h-4 w-4 text-warning" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-foreground">{stats.active_alerts}</div>
              <p className="text-xs text-warning">Requires attention</p>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="">
            <CardHeader><CardTitle>User Distribution by Role</CardTitle></CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie data={pieData} cx="50%" cy="50%" innerRadius={60} outerRadius={120} dataKey="value">
                    {pieData.map((_: any, i: number) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip contentStyle={{ backgroundColor: 'hsl(0,0%,14%)', border: '1px solid hsl(0,0%,22%)', borderRadius: '6px', color: 'hsl(0,0%,95%)' }} itemStyle={{ color: 'hsl(0,0%,85%)' }} labelStyle={{ color: 'hsl(0,0%,60%)' }} formatter={(v, name) => [`${v} users`, name]} />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
          <Card className="">
            <CardHeader><CardTitle>Recent System Activity</CardTitle></CardHeader>
            <CardContent>
              <div className="space-y-3">
                {logs.map((log: any, i: number) => (
                  <div key={i} className={`flex justify-between items-center p-3 rounded-lg bg-${log.type === 'success' ? 'success' : log.type === 'warning' ? 'warning' : 'primary'}/10`}>
                    <div>
                      <p className="font-medium">{log.title}</p>
                      <p className="text-sm text-muted-foreground">{log.description}</p>
                    </div>
                    <span className="text-sm text-muted-foreground">{log.time}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        <Card className="">
          <CardHeader><CardTitle>Recent User Registrations</CardTitle></CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Join Date</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users.map((u) => (
                  <TableRow key={u.id}>
                    <TableCell className="font-medium">{u.name}</TableCell>
                    <TableCell>{u.email}</TableCell>
                    <TableCell><Badge variant="outline">{u.role}</Badge></TableCell>
                    <TableCell><Badge variant={u.is_active ? 'default' : 'secondary'}>{u.is_active ? 'active' : 'inactive'}</Badge></TableCell>
                    <TableCell>{new Date(u.created_at).toLocaleDateString()}</TableCell>
                    <TableCell>
                      <Button size="sm" variant="outline" onClick={() => handleToggleUser(u.id, u.is_active)}>
                        {u.is_active ? 'Deactivate' : 'Activate'}
                      </Button>
                    </TableCell>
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

export default Admin;
