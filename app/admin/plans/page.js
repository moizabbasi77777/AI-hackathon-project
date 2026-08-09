'use client';

import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import {
  Dumbbell, Utensils, ChevronDown, ChevronLeft, ChevronRight, Save, CheckCircle2
} from 'lucide-react';

export default function AdminPlansPage() {
  const { apiFetch } = useAuth();
  const toast = useToast();
  const [plans, setPlans] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [type, setType] = useState('');
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState(null);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);

  const fetchPlansData = useCallback(async (page = 1) => {
    const params = new URLSearchParams({ page, limit: '15' });
    if (type) params.set('type', type);
    const res = await apiFetch(`/api/admin/plans?${params}`);
    if (!res.ok) return null;
    return await res.json();
  }, [apiFetch, type]);

  const reload = async (page = 1) => {
    setLoading(true);
    const data = await fetchPlansData(page);
    if (data) {
      setPlans(data.plans);
      setPagination(data.pagination);
    }
    setLoading(false);
  };

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const data = await fetchPlansData(1);
      if (cancelled) return;
      if (data) {
        setPlans(data.plans);
        setPagination(data.pagination);
      }
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [fetchPlansData]);

  const toggleExpand = (plan) => {
    if (expanded === plan._id) {
      setExpanded(null);
      setEditing(null);
    } else {
      setExpanded(plan._id);
      setEditing(null);
    }
  };

  const startEdit = (plan) => {
    setEditing({
      planId: plan._id,
      content: JSON.stringify(plan.content, null, 2),
      adminNotes: plan.adminNotes || '',
    });
  };

  const saveOverride = async () => {
    if (!editing) return;
    setSaving(true);
    try {
      let parsedContent;
      try {
        parsedContent = JSON.parse(editing.content);
      } catch {
        throw new Error('Content must be valid JSON');
      }
      const res = await apiFetch('/api/admin/plans', {
        method: 'PUT',
        body: JSON.stringify({
          planId: editing.planId,
          content: parsedContent,
          adminNotes: editing.adminNotes,
        }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to save');
      }
      toast.success('Plan overridden by admin');
      setEditing(null);
      reload(pagination.page);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const planSummary = (plan) => {
    const c = plan.content || {};
    if (plan.type === 'diet') {
      return `${c.dailyCalories ? c.dailyCalories + ' kcal/day' : '—'} · ${c.meals?.length || 0} meals · ${c.hydrationGoalLiters || 0}L water`;
    }
    return `${c.weeklySchedule?.filter((d) => d.focus && d.focus !== 'Rest').length || 0} active days · ${c.weeklySchedule?.length || 0} entries`;
  };

  return (
    <div>
      <h1 className="text-2xl font-bold mb-1">Plan Management</h1>
      <p className="text-sm text-[var(--color-text-secondary)] mb-8">{pagination.total} plans across all users</p>

      <div className="flex items-center gap-3 mb-6">
        <div className="flex gap-2">
          {[
            { value: '', label: 'All Plans' },
            { value: 'diet', label: 'Diet' },
            { value: 'workout', label: 'Workout' },
          ].map((t) => (
            <button
              key={t.value}
              onClick={() => {
                setType(t.value);
                setExpanded(null);
              }}
              className={`badge cursor-pointer px-4 py-2 ${type === t.value ? 'badge-primary' : 'bg-[var(--color-bg-input)] text-[var(--color-text-secondary)]'}`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-32">
          <div className="spinner spinner-lg" style={{ borderTopColor: 'var(--color-accent-primary)' }} />
        </div>
      ) : plans.length === 0 ? (
        <div className="card text-center py-16 text-[var(--color-text-muted)]">
          No plans found. Plans are created when users complete onboarding.
        </div>
      ) : (
        <div className="space-y-3">
          {plans.map((plan) => (
            <div key={plan._id} className="card p-0 overflow-hidden">
              <button
                onClick={() => toggleExpand(plan)}
                className="w-full flex items-center gap-4 p-4 hover:bg-[var(--color-bg-input)] transition-colors cursor-pointer text-left"
              >
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${
                    plan.type === 'diet' ? 'bg-[rgba(16,185,129,0.1)]' : 'bg-[rgba(245,158,11,0.1)]'
                  }`}
                >
                  {plan.type === 'diet' ? (
                    <Utensils size={18} style={{ color: '#10b981' }} />
                  ) : (
                    <Dumbbell size={18} style={{ color: '#f59e0b' }} />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-semibold capitalize">{plan.type} Plan</span>
                    <span className="badge badge-primary">v{plan.version}</span>
                    {plan.isOverriddenByAdmin && (
                      <span className="badge badge-warning">
                        <CheckCircle2 size={12} /> Admin Override
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[var(--color-text-muted)] mt-1 truncate">
                    {plan.userId?.name || 'Unknown user'} · {plan.userId?.email || ''} · {planSummary(plan)}
                  </p>
                  {plan.adminNotes && (
                    <p className="text-xs mt-1" style={{ color: '#fcd34d' }}>Note: {plan.adminNotes}</p>
                  )}
                </div>
                <div className="text-xs text-[var(--color-text-muted)] flex-shrink-0">
                  {new Date(plan.updatedAt).toLocaleDateString('en-US')}
                </div>
                <ChevronDown
                  size={16}
                  className={`text-[var(--color-text-muted)] flex-shrink-0 transition-transform ${expanded === plan._id ? 'rotate-180' : ''}`}
                />
              </button>

              {expanded === plan._id && (
                <div className="border-t border-[var(--color-border-default)] p-4">
                  {editing?.planId === plan._id ? (
                    <div className="space-y-4">
                      <div>
                        <label className="label">Plan Content (JSON)</label>
                        <textarea
                          value={editing.content}
                          onChange={(e) => setEditing({ ...editing, content: e.target.value })}
                          className="input font-mono text-xs min-h-[240px] resize-y"
                        />
                      </div>
                      <div>
                        <label className="label">Admin Notes</label>
                        <input
                          type="text"
                          value={editing.adminNotes}
                          onChange={(e) => setEditing({ ...editing, adminNotes: e.target.value })}
                          className="input"
                          placeholder="Reason for override..."
                        />
                      </div>
                      <div className="flex gap-2">
                        <button onClick={saveOverride} disabled={saving} className="btn btn-primary">
                          {saving ? <div className="spinner" /> : <Save size={16} />}
                          Save Override
                        </button>
                        <button onClick={() => setEditing(null)} className="btn btn-ghost">
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <pre className="text-xs text-[var(--color-text-secondary)] bg-[var(--color-bg-input)] rounded-xl p-4 overflow-x-auto max-h-64 whitespace-pre-wrap font-mono">
                        {JSON.stringify(plan.content, null, 2)}
                      </pre>
                      <button onClick={() => startEdit(plan)} className="btn btn-secondary btn-sm">
                        Edit & Override
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {pagination.pages > 1 && (
        <div className="flex items-center justify-between mt-6">
          <button
            onClick={() => reload(pagination.page - 1)}
            disabled={pagination.page <= 1}
            className="btn btn-secondary btn-sm"
          >
            <ChevronLeft size={14} /> Prev
          </button>
          <span className="text-sm text-[var(--color-text-muted)]">
            Page {pagination.page} of {pagination.pages}
          </span>
          <button
            onClick={() => reload(pagination.page + 1)}
            disabled={pagination.page >= pagination.pages}
            className="btn btn-secondary btn-sm"
          >
            Next <ChevronRight size={14} />
          </button>
        </div>
      )}
    </div>
  );
}
