'use client';

import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { Flag, Ban, Trash2, Camera, MessageSquare, AlertTriangle } from 'lucide-react';

export default function AdminModerationPage() {
  const { apiFetch } = useAuth();
  const toast = useToast();
  const [tab, setTab] = useState('images');
  const [entries, setEntries] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [flaggedOnly, setFlaggedOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [acting, setActing] = useState(null);

  const fetchModerationData = useCallback(async (page = 1) => {
    const params = new URLSearchParams({ type: tab, page, limit: '20' });
    if (flaggedOnly) params.set('flagged', 'true');
    const res = await apiFetch(`/api/admin/moderation?${params}`);
    if (!res.ok) return null;
    return await res.json();
  }, [apiFetch, tab, flaggedOnly]);

  const reload = async (page = 1) => {
    setLoading(true);
    const data = await fetchModerationData(page);
    if (data) {
      setEntries(tab === 'images' ? data.entries : data.messages);
      setPagination(data.pagination);
    }
    setLoading(false);
  };

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const data = await fetchModerationData(1);
      if (cancelled) return;
      if (data) {
        setEntries(tab === 'images' ? data.entries : data.messages);
        setPagination(data.pagination);
      }
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [fetchModerationData, tab]);

  const doAction = async (action, targetId, targetType) => {
    setActing(targetId);
    try {
      const res = await apiFetch('/api/admin/moderation', {
        method: 'PATCH',
        body: JSON.stringify({ action, targetId, targetType }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Action failed');
      }
      toast.success('Action completed');
      reload(pagination.page);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setActing(null);
    }
  };

  const imagePositions = (entry) => {
    const imgs = entry.bodyImages || {};
    return ['front', 'back', 'left', 'right'].filter((k) => imgs[k]);
  };

  return (
    <div>
      <h1 className="text-2xl font-bold mb-1">Content Moderation</h1>
      <p className="text-sm text-[var(--color-text-secondary)] mb-8">
        Review user-uploaded images and AI chat messages for policy compliance
      </p>

      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
        <div className="flex gap-2">
          {[
            { value: 'images', label: 'Body Images', icon: Camera },
            { value: 'chat', label: 'Chat Messages', icon: MessageSquare },
          ].map((t) => (
            <button
              key={t.value}
              onClick={() => setTab(t.value)}
              className={`badge cursor-pointer px-4 py-2 flex items-center gap-1.5 ${tab === t.value ? 'badge-primary' : 'bg-[var(--color-bg-input)] text-[var(--color-text-secondary)]'}`}
            >
              <t.icon size={13} /> {t.label}
            </button>
          ))}
        </div>
        <button
          onClick={() => setFlaggedOnly(!flaggedOnly)}
          className={`badge cursor-pointer px-4 py-2 flex items-center gap-1.5 ${flaggedOnly ? 'badge-danger' : 'bg-[var(--color-bg-input)] text-[var(--color-text-secondary)]'}`}
        >
          <AlertTriangle size={13} /> Flagged only
        </button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-32">
          <div className="spinner spinner-lg" style={{ borderTopColor: 'var(--color-accent-primary)' }} />
        </div>
      ) : entries.length === 0 ? (
        <div className="card text-center py-16 text-[var(--color-text-muted)]">
          {flaggedOnly ? 'No flagged content.' : 'Nothing to review yet.'}
        </div>
      ) : tab === 'images' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {entries.map((entry) => (
            <div key={entry._id} className="card p-0 overflow-hidden">
              <div className="p-4 pb-0">
                <div className="flex items-center justify-between mb-2">
                  <div>
                    <p className="font-semibold text-sm">{entry.userId?.name || 'Unknown user'}</p>
                    <p className="text-xs text-[var(--color-text-muted)]">{entry.userId?.email || ''} · {entry.date}</p>
                  </div>
                  {entry.flaggedForReview && <span className="badge badge-danger"><Flag size={12} /> Flagged</span>}
                </div>
              </div>
              <div className="grid grid-cols-4 gap-1 mt-3">
                {imagePositions(entry).map((pos) => (
                  <div key={pos} className="aspect-[3/4] bg-[var(--color-bg-input)]">
                    <img src={entry.bodyImages[pos]} alt={pos} className="w-full h-full object-cover" />
                  </div>
                ))}
              </div>
              <div className="p-4 flex gap-2">
                <button
                  onClick={() => doAction(entry.flaggedForReview ? 'unflag' : 'flag', entry._id, 'image')}
                  disabled={acting === entry._id}
                  className={`btn btn-sm flex-1 ${entry.flaggedForReview ? 'btn-success' : 'btn-secondary'}`}
                >
                  <Flag size={13} /> {entry.flaggedForReview ? 'Unflag' : 'Flag'}
                </button>
                <button
                  onClick={() => doAction('delete_images', entry._id, 'image')}
                  disabled={acting === entry._id}
                  className="btn btn-sm btn-danger flex-1"
                >
                  <Ban size={13} /> Delete Photos
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="card p-0 overflow-hidden">
          <table className="data-table">
            <thead>
              <tr>
                <th>User</th>
                <th>Role</th>
                <th>Message</th>
                <th>Time</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {entries.map((msg) => (
                <tr key={msg._id}>
                  <td className="whitespace-nowrap">
                    <p className="font-medium text-[var(--color-text-primary)]">{msg.userId?.name || 'Unknown'}</p>
                    <p className="text-xs text-[var(--color-text-muted)]">{msg.userId?.email || ''}</p>
                  </td>
                  <td>
                    <span className={`badge ${msg.role === 'assistant' ? 'badge-primary' : 'badge-info'}`}>{msg.role}</span>
                  </td>
                  <td>
                    <p className="max-w-md truncate" title={msg.message}>{msg.message}</p>
                    {msg.flagged && <p className="text-xs mt-1" style={{ color: '#fca5a5' }}>{msg.flagReason}</p>}
                  </td>
                  <td className="text-xs whitespace-nowrap">
                    {new Date(msg.createdAt).toLocaleDateString('en-US')}
                    <br />
                    {new Date(msg.createdAt).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}
                  </td>
                  <td className="text-right whitespace-nowrap">
                    <div className="flex justify-end gap-1.5">
                      <button
                        onClick={() => doAction(msg.flagged ? 'unflag' : 'flag', msg._id, 'chat')}
                        disabled={acting === msg._id}
                        className={`btn btn-sm ${msg.flagged ? 'btn-success' : 'btn-secondary'}`}
                      >
                        <Flag size={12} /> {msg.flagged ? 'Unflag' : 'Flag'}
                      </button>
                      <button
                        onClick={() => doAction('delete', msg._id, 'chat')}
                        disabled={acting === msg._id}
                        className="btn btn-sm btn-danger"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
