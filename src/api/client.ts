import type {
  ActivityLog,
  CategoryRecord,
  ClaimStatus,
  ItemClaim,
  ItemReport,
  JavaSourceFile,
  MatchStatus,
  NotificationItem,
  PublicSummary,
  ReportStatus,
  SmartMatch,
  UserProfile,
  UserRole,
  VerificationStatus,
} from '../types';

const TOKEN_KEY = 'tracegrid_session_token';

export function getStoredToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string | null) {
  try {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

async function request<T>(url: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(url, { ...options, headers });
  const contentType = res.headers.get('content-type') || '';
  let data: Record<string, unknown> | null = null;
  if (contentType.includes('application/json')) {
    try {
      data = (await res.json()) as Record<string, unknown>;
    } catch {
      data = null;
    }
  }

  if (!res.ok) {
    const errMsg =
      (data && typeof data.error === 'string' && data.error) ||
      `Request failed (${res.status})`;
    throw new Error(errMsg);
  }

  return data as T;
}

export const api = {
  getPublicSummary: () => request<PublicSummary>('/api/public/summary'),

  login: (email: string, password: string, portalType?: UserRole) =>
    request<{ token: string; user: UserProfile }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password, ...(portalType ? { portalType } : {}) }),
    }),

  register: (payload: {
    name: string;
    email: string;
    password: string;
    department: string;
  }) =>
    request<{ token: string; user: UserProfile }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  me: () => request<{ user: UserProfile }>('/api/auth/me'),

  updateProfile: (payload: { name?: string; department?: string; password?: string }) =>
    request<{ user: UserProfile }>('/api/auth/profile', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  logout: () =>
    request<{ ok: boolean }>('/api/auth/logout', {
      method: 'POST',
    }),

  getCategories: () => request<{ categories: CategoryRecord[] }>('/api/categories'),

  getReports: () => request<{ reports: ItemReport[] }>('/api/reports'),

  createReport: (payload: Partial<ItemReport>) =>
    request<{ report: ItemReport }>('/api/reports', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateReport: (id: string, patch: Partial<ItemReport>) =>
    request<{ report: ItemReport }>(`/api/reports/${id}`, {
      method: 'PUT',
      body: JSON.stringify(patch),
    }),

  deleteReport: (id: string) =>
    request<{ ok: boolean }>(`/api/reports/${id}`, {
      method: 'DELETE',
    }),

  getMatches: () => request<{ matches: SmartMatch[] }>('/api/matches'),

  runAiMatching: (reportId?: string, mode: 'algorithmic' | 'gemini' = 'algorithmic') =>
    request<{ matches: SmartMatch[]; newlyEvaluated: SmartMatch[] }>('/api/matches/run', {
      method: 'POST',
      body: JSON.stringify({ ...(reportId ? { reportId } : {}), mode }),
    }),

  requestMatchConfirmation: (id: string, note?: string) =>
    request<{ match: SmartMatch }>(`/api/matches/${id}/request-confirm`, {
      method: 'POST',
      body: JSON.stringify({ note }),
    }),

  updateMatchStatus: (id: string, status: MatchStatus) =>
    request<{ match: SmartMatch }>(`/api/matches/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),

  getClaims: () => request<{ claims: ItemClaim[] }>('/api/claims'),

  createClaim: (payload: {
    foundReportId: string;
    lostReportId?: string;
    matchId?: string;
    proofColorBrand: string;
    proofIdentifyingMarks: string;
    proofDescription: string;
    proofLocationDetails?: string;
  }) =>
    request<{ claim: ItemClaim }>('/api/claims', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  verifyClaim: (
    id: string,
    status: Exclude<ClaimStatus, 'pending'>,
    adminNotes?: string
  ) =>
    request<{ claim: ItemClaim }>(`/api/admin/claims/${id}/verify`, {
      method: 'PATCH',
      body: JSON.stringify({ status, adminNotes }),
    }),

  getNotifications: () => request<{ notifications: NotificationItem[] }>('/api/notifications'),

  markNotificationRead: (id: string) =>
    request<{ ok: boolean }>(`/api/notifications/${id}/read`, {
      method: 'PATCH',
    }),

  markAllNotificationsRead: () =>
    request<{ ok: boolean }>('/api/notifications/read-all', {
      method: 'POST',
    }),

  deleteNotification: (id: string) =>
    request<{ ok: boolean }>(`/api/notifications/${id}`, {
      method: 'DELETE',
    }),

  getActivities: () => request<{ activities: ActivityLog[] }>('/api/activities'),

  // Admin APIs
  getAdminUsers: () => request<{ users: UserProfile[] }>('/api/admin/users'),

  updateUserRole: (id: string, role: UserRole) =>
    request<{ user: UserProfile }>(`/api/admin/users/${id}/role`, {
      method: 'PATCH',
      body: JSON.stringify({ role }),
    }),

  updateUserStatus: (id: string, active: boolean) =>
    request<{ user: UserProfile }>(`/api/admin/users/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ active }),
    }),

  verifyReport: (id: string, verificationStatus: VerificationStatus, rejectionReason?: string) =>
    request<{ report: ItemReport }>(`/api/admin/reports/${id}/verify`, {
      method: 'PATCH',
      body: JSON.stringify({ verificationStatus, rejectionReason }),
    }),

  updateReportStatusAdmin: (id: string, status: ReportStatus) =>
    request<{ report: ItemReport }>(`/api/admin/reports/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),

  createCategory: (payload: { name: string; description: string }) =>
    request<{ category: CategoryRecord }>('/api/admin/categories', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateCategory: (id: string, patch: { name?: string; description?: string; active?: boolean }) =>
    request<{ category: CategoryRecord }>(`/api/admin/categories/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    }),

  deleteCategory: (id: string) =>
    request<{ ok: boolean }>(`/api/admin/categories/${id}`, {
      method: 'DELETE',
    }),

  clearDemoData: () =>
    request<{ ok: boolean }>('/api/admin/demo/clear', { method: 'POST' }),

  restoreDemoData: () =>
    request<{ ok: boolean }>('/api/admin/demo/restore', { method: 'POST' }),

  getJavaSources: () => request<{ files: JavaSourceFile[] }>('/api/java-sources'),
};
