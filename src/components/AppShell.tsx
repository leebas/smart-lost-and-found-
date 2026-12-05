import { useState, type ReactNode } from 'react';
import {
  Activity,
  BarChart3,
  Bell,
  BookOpen,
  CheckSquare,
  ChevronRight,
  ClipboardList,
  Cpu,
  FileCode2,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Menu,
  PackageCheck,
  PackageSearch,
  Search,
  ShieldCheck,
  Tags,
  User,
  Users,
  X,
} from 'lucide-react';
import type { UserProfile } from '../types';

export type AppRoute =
  | 'landing'
  | 'auth'
  // User routes
  | 'dashboard'
  | 'report-lost'
  | 'report-found'
  | 'search-items'
  | 'ai-matching'
  | 'my-reports'
  | 'notifications'
  | 'my-profile'
  // Admin routes
  | 'admin-overview'
  | 'admin-users'
  | 'admin-lost'
  | 'admin-found'
  | 'admin-matches'
  | 'admin-reports'
  | 'admin-categories'
  | 'admin-analytics'
  | 'admin-logs'
  // Shared project documentation routes
  | 'java-source'
  | 'about-project';

interface AppShellProps {
  user: UserProfile;
  activeRoute: AppRoute;
  unreadCount: number;
  pendingAdminCount?: number;
  onNavigate: (route: AppRoute) => void;
  onLogout: () => void;
  children: ReactNode;
}

const ROUTE_LABELS: Record<AppRoute, string> = {
  landing: 'Project Overview',
  auth: 'Login & Registration',
  dashboard: 'My Dashboard',
  'report-lost': 'Report Lost Item',
  'report-found': 'Report Found Item',
  'search-items': 'Search Items',
  'ai-matching': 'AI Matching Results',
  'my-reports': 'My Reports',
  notifications: 'Notifications',
  'my-profile': 'My Profile',
  'admin-overview': 'Admin Overview',
  'admin-users': 'User Management',
  'admin-lost': 'All Lost Items',
  'admin-found': 'All Found Items',
  'admin-matches': 'Claims & Match Verification',
  'admin-reports': 'Report Management',
  'admin-categories': 'Category Management',
  'admin-analytics': 'Analytics and Statistics',
  'admin-logs': 'System Activity Logs',
  'java-source': 'Java Source Code',
  'about-project': 'About Project',
};

interface NavItem {
  route: AppRoute;
  label: string;
  icon: typeof LayoutDashboard;
  badge?: number;
}

export function AppShell({
  user,
  activeRoute,
  unreadCount,
  pendingAdminCount = 0,
  onNavigate,
  onLogout,
  children,
}: AppShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const isAdmin = user.role === 'admin';

  const userNavItems: NavItem[] = [
    { route: 'dashboard', label: 'My Dashboard', icon: LayoutDashboard },
    { route: 'report-lost', label: 'Report Lost Item', icon: PackageSearch },
    { route: 'report-found', label: 'Report Found Item', icon: PackageCheck },
    { route: 'search-items', label: 'Search Items', icon: Search },
    { route: 'ai-matching', label: 'AI Matching Results', icon: Cpu },
    { route: 'my-reports', label: 'My Reports', icon: FolderKanban },
    {
      route: 'notifications',
      label: 'Notifications',
      icon: Bell,
      badge: unreadCount > 0 ? unreadCount : undefined,
    },
    { route: 'my-profile', label: 'My Profile', icon: User },
  ];

  const adminNavItems: NavItem[] = [
    { route: 'admin-overview', label: 'Admin Overview', icon: ShieldCheck },
    { route: 'admin-users', label: 'User Management', icon: Users },
    { route: 'admin-lost', label: 'All Lost Items', icon: PackageSearch },
    { route: 'admin-found', label: 'All Found Items', icon: PackageCheck },
    {
      route: 'admin-matches',
      label: 'Claims & Matches',
      icon: CheckSquare,
      badge: pendingAdminCount > 0 ? pendingAdminCount : undefined,
    },
    { route: 'admin-reports', label: 'Report Management', icon: ClipboardList },
    { route: 'admin-categories', label: 'Category Management', icon: Tags },
    { route: 'admin-analytics', label: 'Analytics & Statistics', icon: BarChart3 },
    { route: 'admin-logs', label: 'System Activity Logs', icon: Activity },
  ];

  const docsNavItems: NavItem[] = [
    { route: 'java-source', label: 'Java Source Code', icon: FileCode2 },
    { route: 'about-project', label: 'About Project', icon: BookOpen },
  ];

  const primaryItems = isAdmin ? adminNavItems : userNavItems;

  const handleNav = (route: AppRoute) => {
    onNavigate(route);
    setMobileOpen(false);
  };

  const renderNavButton = (item: NavItem) => {
    const Icon = item.icon;
    const isActive = activeRoute === item.route;
    return (
      <button
        key={item.route}
        type="button"
        onClick={() => handleNav(item.route)}
        className={`w-full flex items-center justify-between px-3 py-2.5 rounded-md text-sm font-medium transition-colors whitespace-nowrap ${
          isActive
            ? 'bg-white text-[#0f2557]'
            : 'text-slate-200 hover:bg-white/10 hover:text-white'
        }`}
      >
        <span className="flex items-center gap-3 min-w-0">
          <Icon className="w-4 h-4 shrink-0" />
          <span className="truncate">{item.label}</span>
        </span>
        {item.badge !== undefined && (
          <span
            className={`ml-2 px-1.5 py-0.5 text-[11px] font-mono tabular-nums rounded ${
              isActive ? 'bg-[#0f2557] text-white' : 'bg-white/20 text-white'
            }`}
          >
            {item.badge}
          </span>
        )}
      </button>
    );
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#0f2557] text-slate-200 select-none">
      {/* Brand Title */}
      <div className="h-16 px-5 flex items-center justify-between border-b border-white/15">
        <button
          type="button"
          onClick={() => handleNav(isAdmin ? 'admin-overview' : 'dashboard')}
          className="text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white rounded"
        >
          <span className="font-semibold text-sm tracking-tight text-white block whitespace-nowrap">
            Smart Lost &amp; Found
          </span>
          <span className="text-[11px] text-slate-300 block whitespace-nowrap">
            {isAdmin ? 'Administrator Console' : 'Student & Staff Portal'}
          </span>
        </button>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1.5 text-slate-300 hover:text-white rounded"
          aria-label="Close navigation menu"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Role-Specific Navigation Links */}
      <nav
        className="flex-1 px-3 py-4 space-y-5 overflow-y-auto"
        aria-label={isAdmin ? 'Admin navigation' : 'User navigation'}
      >
        <div>
          <p className="px-3 mb-2 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            {isAdmin ? 'Admin Management' : 'User Workspace'}
          </p>
          <div className="space-y-1">{primaryItems.map(renderNavButton)}</div>
        </div>

        <div className="pt-3 border-t border-white/10">
          <p className="px-3 mb-2 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Project Documentation
          </p>
          <div className="space-y-1">{docsNavItems.map(renderNavButton)}</div>
        </div>
      </nav>

      {/* Account Footer */}
      <div className="p-4 border-t border-white/15 space-y-3 bg-[#091738]">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded bg-white/10 border border-white/20 flex items-center justify-center text-xs font-mono font-semibold text-white shrink-0">
            {user.avatarInitials}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-white truncate">{user.name}</p>
            <p className="text-xs text-slate-300 truncate">
              {isAdmin ? 'Administrator' : 'User'} · {user.isDemo ? 'Demo' : 'Registered'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => handleNav('landing')}
            className="flex-1 px-3 py-1.5 text-xs font-medium text-slate-200 hover:text-white bg-white/10 hover:bg-white/15 rounded transition-colors whitespace-nowrap"
          >
            Home Page
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-200 hover:text-white bg-white/10 hover:bg-white/15 rounded transition-colors whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-100 flex">
      <aside className="hidden lg:block w-64 shrink-0 border-r border-slate-200 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/50"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <div className="relative w-72 max-w-[85vw] h-full z-10">{sidebarContent}</div>
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900 rounded"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-500 hidden sm:inline whitespace-nowrap">
                {isAdmin ? 'Admin Console' : 'User Portal'}
              </span>
              <ChevronRight className="w-4 h-4 text-slate-300 hidden sm:inline shrink-0" />
              <h1 className="font-semibold text-slate-900 truncate">
                {ROUTE_LABELS[activeRoute]}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {isAdmin ? (
              <>
                <button
                  type="button"
                  onClick={() => handleNav('admin-matches')}
                  className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded transition-colors whitespace-nowrap shrink-0"
                >
                  <CheckSquare className="w-3.5 h-3.5 text-[#0f2557]" />
                  Claims &amp; Matches
                </button>
                <button
                  type="button"
                  onClick={() => handleNav('admin-reports')}
                  className="inline-flex items-center px-4 py-2 text-xs font-semibold text-white bg-[#0f2557] hover:bg-[#173475] rounded transition-colors whitespace-nowrap shrink-0"
                >
                  Report Management
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => handleNav('search-items')}
                  className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded transition-colors whitespace-nowrap shrink-0"
                >
                  <Search className="w-3.5 h-3.5 text-[#0f2557]" />
                  Search Items
                </button>
                <button
                  type="button"
                  onClick={() => handleNav('report-lost')}
                  className="inline-flex items-center px-4 py-2 text-xs font-semibold text-white bg-[#0f2557] hover:bg-[#173475] rounded transition-colors whitespace-nowrap shrink-0"
                >
                  Report Lost Item
                </button>
              </>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-[1280px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
