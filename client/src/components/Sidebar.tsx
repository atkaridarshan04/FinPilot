import { LayoutDashboard, Wallet, TrendingUp, Calculator, Shield, Settings, Menu, PieChart, CreditCard, FileCheck, UserCog, BarChart3, Receipt, PieChart as Analytics, X, Crown, Lock } from "lucide-react";
import { NavLink } from "@/components/NavLink";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/contexts/AuthContext";
import { useSubscription } from "@/hooks/useSubscription";

const navigationItems = [
  { title: "Dashboard", path: "/dashboard", icon: LayoutDashboard, pro: false },
  { title: "Accounts", path: "/accounts", icon: Wallet, pro: false },
  { title: "Transactions", path: "/transactions", icon: Receipt, pro: false },
  { title: "Spending Analysis", path: "/spending", icon: Analytics, pro: true },
  { title: "Insights", path: "/insights", icon: TrendingUp, pro: true },
  { title: "Portfolio", path: "/portfolio", icon: PieChart, pro: true },
  { title: "Holdings Overview", path: "/portfolio/overview", icon: BarChart3, pro: true },
  { title: "Debt Planner", path: "/debt-planner", icon: CreditCard, pro: true },
  { title: "Tools", path: "/tools", icon: Calculator, pro: false },
  { title: "Compliance", path: "/compliance", icon: FileCheck, pro: false },
  { title: "Consent Center", path: "/consent", icon: Shield, pro: false },
  { title: "Settings", path: "/settings", icon: Settings, pro: false },
];

const adminItems = [{ title: "Admin Panel", path: "/admin", icon: UserCog }];

interface SidebarProps {
  mobileOpen?: boolean;
  onMobileClose?: () => void;
}

export function Sidebar({ mobileOpen, onMobileClose }: SidebarProps) {
  const [collapsed, setCollapsed] = useState(false);
  const { user, logout } = useAuth();

  const allItems = user?.role === 'admin' ? [...navigationItems, ...adminItems] : navigationItems;
  const { hasAccess } = useSubscription();

  const Logo = () => (
    <div className="flex items-center gap-2.5">
      <div className="w-7 h-7 rounded-md bg-primary flex items-center justify-center shrink-0">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none">
          <path d="M3 17L9 11L13 15L21 7" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
          <path d="M17 7H21V11" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      </div>
      {!collapsed && <span className="font-bold text-sm text-sidebar-foreground tracking-wide">FinPilot</span>}
    </div>
  );

  const sidebarContent = (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between px-4 h-14 border-b border-sidebar-border shrink-0">
        <Logo />
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setCollapsed(!collapsed)}
          className="text-sidebar-foreground/60 hover:text-sidebar-foreground hover:bg-sidebar-accent hidden md:flex h-7 w-7"
        >
          <Menu className="h-4 w-4" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          onClick={onMobileClose}
          className="text-sidebar-foreground/60 hover:text-sidebar-foreground hover:bg-sidebar-accent md:hidden h-7 w-7"
        >
          <X className="h-4 w-4" />
        </Button>
      </div>

      {/* User */}
      {!collapsed && user && (
        <div className="px-4 py-3 border-b border-sidebar-border">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-full bg-primary/20 flex items-center justify-center shrink-0">
              <span className="text-primary font-semibold text-xs">{user.name.charAt(0).toUpperCase()}</span>
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-sidebar-foreground truncate">{user.name}</p>
              <p className="text-xs text-sidebar-foreground/50 capitalize">{user.role.replace('_', ' ')}</p>
            </div>
          </div>
        </div>
      )}

      {/* Nav */}
      <nav className="flex-1 px-2 py-3 space-y-0.5 overflow-y-auto">
        {allItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            onClick={onMobileClose}
            className="flex items-center gap-3 px-3 py-2 rounded-md text-sidebar-foreground/60 hover:text-sidebar-foreground hover:bg-sidebar-accent transition-colors text-sm"
            activeClassName="bg-sidebar-accent text-sidebar-foreground font-medium"
          >
            <item.icon className="h-4 w-4 shrink-0" />
            {!collapsed && (
              <span className="flex-1">{item.title}</span>
            )}
            {!collapsed && item.pro && !hasAccess('pro') && (
              <Lock className="h-3 w-3 text-muted-foreground/50 shrink-0" />
            )}
          </NavLink>
        ))}
        <NavLink
          to="/subscription"
          onClick={onMobileClose}
          className="flex items-center gap-3 px-3 py-2 rounded-md text-sidebar-foreground/60 hover:text-sidebar-foreground hover:bg-sidebar-accent transition-colors text-sm"
          activeClassName="bg-sidebar-accent text-sidebar-foreground font-medium"
        >
          <Crown className="h-4 w-4 shrink-0" />
          {!collapsed && <span>Subscription</span>}
        </NavLink>
      </nav>

      {/* Footer */}
      <div className="px-2 py-3 border-t border-sidebar-border">
        {!collapsed && (
          <Button
            variant="ghost"
            size="sm"
            onClick={logout}
            className="w-full text-sidebar-foreground/60 hover:text-sidebar-foreground hover:bg-sidebar-accent text-xs justify-start px-3"
          >
            Sign Out
          </Button>
        )}
      </div>
    </div>
  );

  return (
    <>
      <aside className={cn(
        "fixed left-0 top-0 h-screen bg-sidebar border-r border-sidebar-border transition-all duration-200 z-50 hidden md:block",
        collapsed ? "w-14" : "w-60"
      )}>
        {sidebarContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 bg-black/60 z-40 md:hidden" onClick={onMobileClose} />
      )}

      <aside className={cn(
        "fixed left-0 top-0 h-screen w-60 bg-sidebar border-r border-sidebar-border transition-transform duration-200 z-50 md:hidden",
        mobileOpen ? "translate-x-0" : "-translate-x-full"
      )}>
        {sidebarContent}
      </aside>
    </>
  );
}
