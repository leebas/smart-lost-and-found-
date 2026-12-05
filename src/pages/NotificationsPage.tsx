import { useState } from 'react';
import { Bell, Check, CheckCheck, Cpu, Trash2 } from 'lucide-react';
import { api } from '../api/client';
import type { AppRoute } from '../components/AppShell';
import type { NotificationItem } from '../types';

interface NotificationsPageProps {
  notifications: NotificationItem[];
  onRefreshAll: () => Promise<void>;
  onNavigate: (route: AppRoute) => void;
}

export function NotificationsPage({
  notifications,
  onRefreshAll,
  onNavigate,
}: NotificationsPageProps) {
  const [filter, setFilter] = useState<'all' | 'unread' | 'match_found' | 'status_update'>('all');
  const [busy, setBusy] = useState(false);

  const filtered = notifications.filter((n) => {
    if (filter === 'unread') return !n.read;
    if (filter === 'match_found') return n.category === 'match_found';
    if (filter === 'status_update') return n.category === 'status_update';
    return true;
  });

  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleMarkRead = async (id: string) => {
    setBusy(true);
    try {
      await api.markNotificationRead(id);
      await onRefreshAll();
    } finally {
      setBusy(false);
    }
  };

  const handleMarkAllRead = async () => {
    setBusy(true);
    try {
      await api.markAllNotificationsRead();
      await onRefreshAll();
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (id: string) => {
    setBusy(true);
    try {
      await api.deleteNotification(id);
      await onRefreshAll();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            Notifications
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Match detection alerts and status updates ({unreadCount} unread).
          </p>
        </div>

        <button
          type="button"
          disabled={busy || unreadCount === 0}
          onClick={handleMarkAllRead}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 disabled:opacity-50 rounded transition-colors whitespace-nowrap self-start"
        >
          <CheckCheck className="w-4 h-4 text-[#0f2557]" />
          Mark All as Read
        </button>
      </div>

      <div className="flex items-center gap-1 p-1 bg-slate-200 rounded w-fit">
        {(
          [
            { id: 'all', label: 'All Alerts' },
            { id: 'unread', label: 'Unread' },
            { id: 'match_found', label: 'Match Alerts' },
            { id: 'status_update', label: 'Status Updates' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`px-3 py-1.5 text-xs font-medium rounded whitespace-nowrap ${
              filter === tab.id
                ? 'bg-white text-[#0f2557] border border-slate-200'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-lg p-12 text-center space-y-2">
          <Bell className="w-7 h-7 text-slate-300 mx-auto" />
          <p className="text-sm font-medium text-slate-700">No notifications in this view.</p>
          <p className="text-xs text-slate-500">
            Alerts are created when matching pairs exceed 65% similarity or when status changes.
          </p>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
          {filtered.map((n) => (
            <div
              key={n.id}
              className={`p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                n.read ? 'bg-white' : 'bg-slate-50'
              }`}
            >
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2 text-[11px] text-slate-500">
                  <span className="font-semibold text-[#0f2557]">
                    {n.read ? 'Read' : 'Unread'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{n.isDemo ? 'Demo Data' : 'User Alert'}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    {new Date(n.createdAt).toLocaleString()}
                  </span>
                </div>
                <h3 className="text-sm font-semibold text-slate-900">{n.title}</h3>
                <p className="text-xs text-slate-600">{n.message}</p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {n.relatedMatchId && (
                  <button
                    type="button"
                    onClick={() => onNavigate('ai-matching')}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0f2557] bg-slate-100 hover:bg-slate-200 rounded whitespace-nowrap"
                  >
                    <Cpu className="w-3.5 h-3.5" />
                    View Match
                  </button>
                )}
                {!n.read && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleMarkRead(n.id)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 border border-slate-300 hover:bg-slate-50 rounded whitespace-nowrap"
                  >
                    <Check className="w-3.5 h-3.5" />
                    Mark Read
                  </button>
                )}
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleDelete(n.id)}
                  className="p-1.5 text-slate-400 hover:text-red-600 rounded"
                  aria-label="Delete notification"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
