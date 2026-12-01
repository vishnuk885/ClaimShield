import React, { useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  Activity,
  BarChart3,
  Bell,
  ChevronLeft,
  ChevronRight,
  Cpu,
  FileSpreadsheet,
  FileText,
  FolderSearch,
  GitCompare,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  PlusCircle,
  ScrollText,
  ShieldAlert,
  Sparkles,
  Sun,
  User as UserIcon,
  Users,
  X,
} from "lucide-react";
import { BrandLogo } from "@/components/layout/BrandLogo";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { apiClient } from "@/services/api";
import type { NotificationItem } from "@/types";
import { cn } from "@/lib/utils";

interface NavItem {
  label: string;
  to: string;
  icon: React.ComponentType<{ className?: string }>;
  roles?: string[];
}

const NAV_GROUPS: { title: string; items: NavItem[] }[] = [
  {
    title: "Operations",
    items: [
      { label: "Dashboard", to: "/dashboard", icon: LayoutDashboard },
      { label: "Claims", to: "/claims", icon: FileSpreadsheet },
      { label: "New Claim", to: "/claims/new", icon: PlusCircle },
      { label: "Fraud Prediction", to: "/predict", icon: ShieldAlert },
      { label: "Prediction History", to: "/predictions/history", icon: History },
      { label: "Investigations", to: "/investigations", icon: FolderSearch },
    ],
  },
  {
    title: "Intelligence & ML",
    items: [
      { label: "Analytics", to: "/analytics", icon: BarChart3 },
      { label: "Provider Analytics", to: "/analytics/providers", icon: Activity },
      { label: "Model Performance", to: "/models/performance", icon: Cpu },
      { label: "Model Comparison", to: "/models/comparison", icon: GitCompare },
      { label: "Explainability", to: "/models/explainability", icon: Sparkles },
    ],
  },
  {
    title: "Governance",
    items: [
      { label: "Reports", to: "/reports", icon: FileText },
      { label: "Notifications", to: "/notifications", icon: Bell },
      { label: "Profile", to: "/profile", icon: UserIcon },
      { label: "Admin Overview", to: "/admin", icon: ShieldAlert, roles: ["ADMIN"] },
      { label: "User Management", to: "/admin/users", icon: Users, roles: ["ADMIN"] },
      { label: "Audit Logs", to: "/admin/audit-logs", icon: ScrollText, roles: ["ADMIN", "AUDITOR"] },
    ],
  },
];

export function AppLayout() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const reducedMotion = useReducedMotion();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const { data: notifData } = useQuery({
    queryKey: ["notifications-badge"],
    queryFn: async () => {
      const res = await apiClient.get<{ items: NotificationItem[]; unread_count: number }>("/api/notifications?limit=10");
      return res.data;
    },
    refetchInterval: 30000,
    enabled: Boolean(user),
  });

  const unreadCount = notifData?.unread_count ?? 0;

  const handleLogout = async () => {
    await logout();
    navigate("/signin");
  };

  const breadcrumbs = location.pathname
    .split("/")
    .filter(Boolean)
    .map((seg) => seg.replace(/-/g, " "));

  const renderNav = (onNavigate?: () => void) => (
    <div className="flex flex-col gap-5 py-3">
      {NAV_GROUPS.map((group) => {
        const visibleItems = group.items.filter(
          (item) => !item.roles || (user && item.roles.includes(user.role))
        );
        if (visibleItems.length === 0) return null;
        return (
          <div key={group.title}>
            {!collapsed && (
              <p className="mb-1.5 px-3 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                {group.title}
              </p>
            )}
            <div className="space-y-0.5 px-2">
              {visibleItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to === "/admin" || item.to === "/analytics" || item.to === "/claims"}
                    onClick={onNavigate}
                    className={({ isActive }) =>
                      cn(
                        "flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors",
                        isActive
                          ? "bg-primary text-primary-foreground shadow-sm"
                          : "text-muted-foreground hover:bg-muted hover:text-foreground"
                      )
                    }
                    title={collapsed ? item.label : undefined}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    {!collapsed && <span className="truncate">{item.label}</span>}
                  </NavLink>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          "hidden md:flex flex-col border-r border-border bg-card transition-all duration-200 sticky top-0 h-screen",
          collapsed ? "w-[74px]" : "w-64"
        )}
      >
        <div className="flex h-16 items-center justify-between border-b border-border px-3">
          <Link to="/dashboard">
            <BrandLogo compact={collapsed} />
          </Link>
          <button
            onClick={() => setCollapsed((c) => !c)}
            className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
            aria-label="Toggle sidebar"
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        </div>
        <div className="flex-1 overflow-y-auto">{renderNav()}</div>
        <div className="border-t border-border p-3">
          <button
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-semibold text-[#E05A47] hover:bg-[#E05A47]/10"
          >
            <LogOut className="h-4 w-4 shrink-0" />
            {!collapsed && <span>Sign Out</span>}
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 flex md:hidden">
            <div className="fixed inset-0 bg-black/50" onClick={() => setMobileOpen(false)} />
            <motion.aside
              initial={reducedMotion ? undefined : { x: -260 }}
              animate={{ x: 0 }}
              exit={reducedMotion ? undefined : { x: -260 }}
              className="relative z-10 flex w-64 flex-col bg-card border-r border-border h-full"
            >
              <div className="flex h-16 items-center justify-between border-b border-border px-4">
                <BrandLogo />
                <button onClick={() => setMobileOpen(false)} className="rounded-lg p-1.5 hover:bg-muted">
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto">{renderNav(() => setMobileOpen(false))}</div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <div className="flex flex-1 flex-col min-w-0">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-card/90 px-4 md:px-6 backdrop-blur">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="rounded-lg p-2 hover:bg-muted md:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <nav aria-label="Breadcrumb" className="hidden sm:flex items-center gap-1.5 text-xs font-medium text-muted-foreground capitalize">
              <Link to="/dashboard" className="hover:text-foreground">
                ClaimShield
              </Link>
              {breadcrumbs.map((crumb, idx) => (
                <React.Fragment key={idx}>
                  <span>/</span>
                  <span className={idx === breadcrumbs.length - 1 ? "font-bold text-foreground" : ""}>
                    {crumb}
                  </span>
                </React.Fragment>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <span className="hidden lg:inline-flex items-center rounded-full bg-[#D97706]/15 px-2.5 py-1 text-[11px] font-semibold text-[#B45309] dark:text-[#FCD34D]">
              Synthetic Dataset ML • Risk Signal Only
            </span>

            <button
              onClick={toggleTheme}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-background hover:bg-muted"
              aria-label="Toggle color theme"
            >
              {theme === "dark" ? <Sun className="h-4 w-4 text-[#F59E0B]" /> : <Moon className="h-4 w-4" />}
            </button>

            <Link
              to="/notifications"
              className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-background hover:bg-muted"
              aria-label="Notifications"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#E05A47] px-1 text-[10px] font-bold text-white">
                  {unreadCount > 9 ? "9+" : unreadCount}
                </span>
              )}
            </Link>

            <Link
              to="/profile"
              className="flex items-center gap-2 rounded-xl border border-border bg-background px-2.5 py-1.5 hover:bg-muted"
            >
              <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-primary text-xs font-bold text-primary-foreground">
                {user?.full_name?.charAt(0).toUpperCase() || "U"}
              </div>
              <div className="hidden sm:block text-left leading-tight">
                <p className="text-xs font-bold">{user?.full_name}</p>
                <p className="text-[10px] text-muted-foreground">{user?.role}</p>
              </div>
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 md:p-6 lg:p-8">
          <motion.div
            key={location.pathname}
            initial={reducedMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.18 }}
          >
            <Outlet />
          </motion.div>
        </main>
      </div>
    </div>
  );
}
