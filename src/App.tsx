import { useCallback, useEffect, useState } from 'react';
import { ShieldAlert } from 'lucide-react';
import { api, getStoredToken, setStoredToken } from './api/client';
import { AppShell, type AppRoute } from './components/AppShell';
import { AboutProjectPage } from './pages/AboutProjectPage';
import { AdminActivityLogsPage } from './pages/AdminActivityLogsPage';
import { AdminCategoryManagementPage } from './pages/AdminCategoryManagementPage';
import { AdminItemsPage } from './pages/AdminItemsPage';
import { AdminMatchVerificationPage } from './pages/AdminMatchVerificationPage';
import { AdminOverviewPage } from './pages/AdminOverviewPage';
import { AdminReportManagementPage } from './pages/AdminReportManagementPage';
import { AdminUsersPage } from './pages/AdminUsersPage';
import { AiMatchingPage } from './pages/AiMatchingPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { AuthPage } from './pages/AuthPage';
import { JavaSourcePage } from './pages/JavaSourcePage';
import { LandingPage } from './pages/LandingPage';
import { MyReportsPage } from './pages/MyReportsPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { ReportFormPage } from './pages/ReportFormPage';
import { SearchItemsPage } from './pages/SearchItemsPage';
import { UserDashboard } from './pages/UserDashboard';
import { UserProfilePage } from './pages/UserProfilePage';
import type {
  ActivityLog,
  CategoryRecord,
  ItemClaim,
  ItemReport,
  NotificationItem,
  PublicSummary,
  SmartMatch,
  UserProfile,
} from './types';

const ROUTE_PATHS: Record<AppRoute, string> = {
  landing: '/',
  auth: '/login',
  // User routes
  dashboard: '/dashboard',
  'report-lost': '/report-lost',
  'report-found': '/report-found',
  'search-items': '/search-items',
  'ai-matching': '/matching',
  'my-reports': '/my-reports',
  notifications: '/notifications',
  'my-profile': '/profile',
  // Admin routes
  'admin-overview': '/admin',
  'admin-users': '/admin/users',
  'admin-lost': '/admin/lost-items',
  'admin-found': '/admin/found-items',
  'admin-matches': '/admin/matches',
  'admin-reports': '/admin/reports',
  'admin-categories': '/admin/categories',
  'admin-analytics': '/admin/analytics',
  'admin-logs': '/admin/logs',
  // Documentation routes
  'java-source': '/java-source',
  'about-project': '/about-project',
};

const ADMIN_ROUTES = new Set<AppRoute>([
  'admin-overview',
  'admin-users',
  'admin-lost',
  'admin-found',
  'admin-matches',
  'admin-reports',
  'admin-categories',
  'admin-analytics',
  'admin-logs',
]);

const SHARED_DOC_ROUTES = new Set<AppRoute>(['java-source', 'about-project']);

function resolveRouteFromLocation(): AppRoute {
  if (typeof window === 'undefined') return 'landing';
  const rawPath = window.location.pathname.replace(/\/+$/, '') || '/';
  const entry = (Object.entries(ROUTE_PATHS) as Array<[AppRoute, string]>).find(
    ([, p]) => p === rawPath
  );
  return entry ? entry[0] : 'landing';
}

function syncBrowserUrl(next: AppRoute, replace = false) {
  if (typeof window === 'undefined') return;
  const targetPath = ROUTE_PATHS[next] || '/';
  if (window.location.pathname === targetPath) return;
  try {
    if (replace) {
      window.history.replaceState({ route: next }, '', targetPath);
    } else {
      window.history.pushState({ route: next }, '', targetPath);
    }
  } catch {
    // ignore history API errors in restricted contexts
  }
}

export default function App() {
  const [route, setRoute] = useState<AppRoute>(() => resolveRouteFromLocation());
  const [user, setUser] = useState<UserProfile | null>(null);
  const [authChecked, setAuthChecked] = useState(false);

  const [summary, setSummary] = useState<PublicSummary | null>(null);
  const [reports, setReports] = useState<ItemReport[]>([]);
  const [matches, setMatches] = useState<SmartMatch[]>([]);
  const [claims, setClaims] = useState<ItemClaim[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [activities, setActivities] = useState<ActivityLog[]>([]);
  const [categories, setCategories] = useState<CategoryRecord[]>([]);

  const loadPublicSummary = useCallback(async () => {
    try {
      const data = await api.getPublicSummary();
      setSummary(data);
    } catch {
      // ignore transient error
    }
  }, []);

  const loadWorkspaceData = useCallback(async () => {
    const [repRes, matchRes, claimRes, notifRes, actRes, catRes, sumRes] = await Promise.all([
      api.getReports(),
      api.getMatches(),
      api.getClaims(),
      api.getNotifications(),
      api.getActivities(),
      api.getCategories(),
      api.getPublicSummary(),
    ]);
    setReports(repRes.reports);
    setMatches(matchRes.matches);
    setClaims(claimRes.claims);
    setNotifications(notifRes.notifications);
    setActivities(actRes.activities);
    setCategories(catRes.categories);
    setSummary(sumRes);
  }, []);

  useEffect(() => {
    loadPublicSummary();
    const token = getStoredToken();
    if (!token) {
      setAuthChecked(true);
      return;
    }
    api
      .me()
      .then(async (res) => {
        setUser(res.user);
        await loadWorkspaceData();
      })
      .catch(() => {
        setStoredToken(null);
      })
      .finally(() => {
        setAuthChecked(true);
      });
  }, [loadPublicSummary, loadWorkspaceData]);

  useEffect(() => {
    const onPopState = () => {
      setRoute(resolveRouteFromLocation());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const handleNavigate = (next: AppRoute) => {
    if (next !== 'landing' && next !== 'auth' && !user) {
      setRoute('auth');
      syncBrowserUrl('auth');
      return;
    }
    if (user && user.role !== 'admin' && ADMIN_ROUTES.has(next)) {
      setRoute('dashboard');
      syncBrowserUrl('dashboard');
      return;
    }
    if (user && user.role === 'admin' && !ADMIN_ROUTES.has(next) && !SHARED_DOC_ROUTES.has(next) && next !== 'landing' && next !== 'auth') {
      setRoute('admin-overview');
      syncBrowserUrl('admin-overview');
      return;
    }
    setRoute(next);
    syncBrowserUrl(next);
    window.scrollTo({ top: 0 });
  };

  const handleAuthSuccess = async (loggedInUser: UserProfile) => {
    setUser(loggedInUser);
    await loadWorkspaceData();
    const isAdmin = loggedInUser.role === 'admin';
    let targetRoute: AppRoute = isAdmin ? 'admin-overview' : 'dashboard';
    if (
      route !== 'landing' &&
      route !== 'auth' &&
      ((isAdmin && (ADMIN_ROUTES.has(route) || SHARED_DOC_ROUTES.has(route))) ||
        (!isAdmin && !ADMIN_ROUTES.has(route)))
    ) {
      targetRoute = route;
    }
    setRoute(targetRoute);
    syncBrowserUrl(targetRoute, true);
  };

  const handleLogout = async () => {
    try {
      await api.logout();
    } catch {
      // ignore
    }
    setStoredToken(null);
    setUser(null);
    setReports([]);
    setMatches([]);
    setClaims([]);
    setNotifications([]);
    setActivities([]);
    setCategories([]);
    setRoute('landing');
    syncBrowserUrl('landing');
    loadPublicSummary();
  };

  if (!authChecked) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center">
        <p className="text-sm font-medium text-slate-600">
          Loading Smart Lost &amp; Found System...
        </p>
      </div>
    );
  }

  if (route === 'landing') {
    return <LandingPage summary={summary} user={user} onNavigate={handleNavigate} />;
  }

  if (route === 'auth' || !user) {
    return (
      <AuthPage
        onSuccess={handleAuthSuccess}
        onBackToLanding={() => {
          setRoute('landing');
          syncBrowserUrl('landing');
        }}
      />
    );
  }

  const isAdmin = user.role === 'admin';
  const unreadCount = notifications.filter((n) => !n.read).length;
  const pendingAdminCount = isAdmin
    ? claims.filter((c) => c.status === 'pending').length +
      matches.filter((m) => m.status === 'potential' && m.userConfirmationRequested).length +
      reports.filter((r) => r.verificationStatus === 'pending_review').length
    : 0;

  // Enforce strict role separation if a deep-link URL mismatches the signed-in role
  const unauthorizedAdminAttempt = !isAdmin && ADMIN_ROUTES.has(route);
  const unauthorizedUserRouteForAdmin =
    isAdmin && !ADMIN_ROUTES.has(route) && !SHARED_DOC_ROUTES.has(route);

  const effectiveRoute: AppRoute = unauthorizedUserRouteForAdmin
    ? 'admin-overview'
    : route;

  return (
    <AppShell
      user={user}
      activeRoute={effectiveRoute}
      unreadCount={unreadCount}
      pendingAdminCount={pendingAdminCount}
      onNavigate={handleNavigate}
      onLogout={handleLogout}
    >
      {unauthorizedAdminAttempt ? (
        <div className="bg-white border border-red-200 rounded-lg p-10 text-center space-y-3 max-w-xl mx-auto mt-8">
          <ShieldAlert className="w-9 h-9 text-red-600 mx-auto" />
          <h2 className="text-lg font-bold text-slate-900">
            403 Access Denied — Administrator Role Required
          </h2>
          <p className="text-xs text-slate-600">
            Standard user accounts do not have permission to access Admin Console pages or management controls.
          </p>
          <button
            type="button"
            onClick={() => handleNavigate('dashboard')}
            className="inline-flex items-center px-4 py-2 text-xs font-semibold text-white bg-[#0f2557] hover:bg-[#173475] rounded"
          >
            Return to My Dashboard
          </button>
        </div>
      ) : isAdmin ? (
        <>
          {effectiveRoute === 'admin-overview' && (
            <AdminOverviewPage
              user={user}
              reports={reports}
              matches={matches}
              claims={claims}
              activities={activities}
              onRefreshAll={loadWorkspaceData}
              onNavigate={handleNavigate}
            />
          )}

          {effectiveRoute === 'admin-users' && (
            <AdminUsersPage currentUser={user} />
          )}

          {effectiveRoute === 'admin-lost' && (
            <AdminItemsPage
              itemType="lost"
              reports={reports}
              categories={categories}
              onRefreshAll={loadWorkspaceData}
            />
          )}

          {effectiveRoute === 'admin-found' && (
            <AdminItemsPage
              itemType="found"
              reports={reports}
              categories={categories}
              onRefreshAll={loadWorkspaceData}
            />
          )}

          {effectiveRoute === 'admin-matches' && (
            <AdminMatchVerificationPage
              reports={reports}
              matches={matches}
              claims={claims}
              onRefreshAll={loadWorkspaceData}
            />
          )}

          {effectiveRoute === 'admin-reports' && (
            <AdminReportManagementPage
              reports={reports}
              matches={matches}
              onRefreshAll={loadWorkspaceData}
            />
          )}

          {effectiveRoute === 'admin-categories' && (
            <AdminCategoryManagementPage
              categories={categories}
              reports={reports}
              onRefreshAll={loadWorkspaceData}
            />
          )}

          {effectiveRoute === 'admin-analytics' && (
            <AnalyticsPage reports={reports} matches={matches} />
          )}

          {effectiveRoute === 'admin-logs' && (
            <AdminActivityLogsPage activities={activities} reports={reports} />
          )}

          {effectiveRoute === 'java-source' && <JavaSourcePage />}

          {effectiveRoute === 'about-project' && (
            <AboutProjectPage onNavigate={handleNavigate} />
          )}
        </>
      ) : (
        <>
          {effectiveRoute === 'dashboard' && (
            <UserDashboard
              user={user}
              reports={reports}
              matches={matches}
              claims={claims}
              notifications={notifications}
              onNavigate={handleNavigate}
            />
          )}

          {effectiveRoute === 'report-lost' && (
            <ReportFormPage
              mode="lost"
              user={user}
              categories={categories}
              onReportCreated={(rep) => setReports((prev) => [rep, ...prev])}
              onMatchesGenerated={loadWorkspaceData}
              onNavigate={handleNavigate}
            />
          )}

          {effectiveRoute === 'report-found' && (
            <ReportFormPage
              mode="found"
              user={user}
              categories={categories}
              onReportCreated={(rep) => setReports((prev) => [rep, ...prev])}
              onMatchesGenerated={loadWorkspaceData}
              onNavigate={handleNavigate}
            />
          )}

          {effectiveRoute === 'search-items' && (
            <SearchItemsPage
              user={user}
              reports={reports}
              claims={claims}
              categories={categories}
              onNavigate={handleNavigate}
              onRefreshAll={loadWorkspaceData}
            />
          )}

          {effectiveRoute === 'ai-matching' && (
            <AiMatchingPage
              user={user}
              reports={reports}
              matches={matches}
              claims={claims}
              onRefreshAll={loadWorkspaceData}
            />
          )}

          {effectiveRoute === 'my-reports' && (
            <MyReportsPage
              user={user}
              reports={reports}
              claims={claims}
              categories={categories}
              onRefreshAll={loadWorkspaceData}
              onNavigate={handleNavigate}
            />
          )}

          {effectiveRoute === 'notifications' && (
            <NotificationsPage
              notifications={notifications}
              onRefreshAll={loadWorkspaceData}
              onNavigate={handleNavigate}
            />
          )}

          {effectiveRoute === 'my-profile' && (
            <UserProfilePage
              user={user}
              reports={reports}
              onProfileUpdated={(updated) => setUser(updated)}
            />
          )}

          {effectiveRoute === 'java-source' && <JavaSourcePage />}

          {effectiveRoute === 'about-project' && (
            <AboutProjectPage onNavigate={handleNavigate} />
          )}
        </>
      )}
    </AppShell>
  );
}
