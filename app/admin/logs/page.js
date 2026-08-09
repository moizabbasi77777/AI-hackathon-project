'use client';

import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import {
  Cpu, AlertTriangle, Info, Wrench,
  ChevronLeft, ChevronRight
} from 'lucide-react';
import {
  ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid
} from 'recharts';

export default function AdminLogsPage() {
  const { apiFetch } = useAuth();
  const [type, setType] = useState('all');
  const [logs, setLogs] = useState([]);
  const [apiUsage, setApiUsage] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [loading, setLoading] = useState(true);

  const fetchLogsData = useCallback(async (page = 1) => {
    const params = new URLSearchParams({ type, page, limit: '50' });
    const res = await apiFetch(`/api/admin/logs?${params}`);
    if (!res.ok) return null;
    return await res.json();
  }, [apiFetch, type]);

  const reload = async (page = 1) => {
    setLoading(true);
    const data = await fetchLogsData(page);
    if (data) {
      setLogs(data.logs);
      setApiUsage((data.apiUsage || []).map((d) => ({
        date: d._id.slice(5).replace('-', '/'),
        Calls: d.count,
      })));
      setPagination(data.pagination);
    }
    setLoading(false);
  };

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const data = await fetchLogsData(1);
      if (cancelled) return;
      if (data) {
        setLogs(data.logs);
        setApiUsage((data.apiUsage || []).map((d) => ({
          date: d._id.slice(5).replace('-', '/'),
          Calls: d.count,
        })));
        setPagination(data.pagination);
      }
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [fetchLogsData]);

  const logIcon = (log) => {
    if (log.logType === 'admin') return <Wrench size={14} style={{ color: '#fcd34d' }} />;
    if (log.type === 'error') return <AlertTriangle size={14} style={{ color: '#fca5a5' }} />;
    if (log.type === 'api_call') return <Cpu size={14} style={{ color: '#67e8f9' }} />;
    if (log.type === 'warning') return <AlertTriangle size={14} style={{ color: '#fcd34d' }} />;
    return <Info size={14} style={{ color: '#93c5fd' }} />;
  };

  const logTitle = (log) => {
    if (log.logType === 'admin') {
      return `${log.action}: ${log.targetUserId?.name || 'N/A'}`;
    }
    return log.message;
  };

  const logSub = (log) => {
    if (log.logType === 'admin') {
      return `by ${log.adminId?.name || 'N/A'} (${log.adminId?.email || ''})`;
    }
    const meta = log.metadata || {};
    return `[${log.source}] ${Object.keys(meta).length ? JSON.stringify(meta) : ''}`;
  };

  return (
    <div>
      <h1 className="text-2xl font-bold mb-1">System Logs</h1>
      <p className="text-sm text-[var(--color-text-secondary)] mb-8">
        Audit trail of admin actions, API usage, and system errors
      </p>

      <div className="flex gap-2 mb-6">
        {[
          { value: 'all', label: 'All' },
          { value: 'admin', label: 'Admin Actions' },
          { value: 'system', label: 'System' },
        ].map((t) => (
          <button
            key={t.value}
            onClick={() => setType(t.value)}
            className={`badge cursor-pointer px-4 py-2 ${type === t.value ? 'badge-primary' : 'bg-[var(--color-bg-input)] text-[var(--color-text-secondary)]'}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* API usage chart */}
      {type !== 'admin' && apiUsage.length > 0 && (
        <div className="card mb-6">
          <h3 className="font-semibold mb-4 flex items-center gap-2">
            <Cpu size={16} style={{ color: '#06b6d4' }} /> Gemini API Usage (30 days)
          </h3>
          <div className="chart-container-sm">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={apiUsage}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(150,150,150,0.15)" />
                <XAxis dataKey="date" tick={{ fill: '#64748b', fontSize: 11 }} stroke="rgba(150,150,150,0.3)" />
                <YAxis allowDecimals={false} tick={{ fill: '#64748b', fontSize: 11 }} stroke="rgba(150,150,150,0.3)" />
                <Tooltip
                  contentStyle={{ background: '#303030', border: '1px solid rgba(48,48,48,0.9)', borderRadius: 0, fontSize: 12 }}
                />
                <Line type="monotone" dataKey="Calls" stroke="#06b6d4" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      <div className="card p-0 overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-32">
            <div className="spinner spinner-lg" style={{ borderTopColor: 'var(--color-accent-primary)' }} />
          </div>
        ) : logs.length === 0 ? (
          <p className="text-center text-[var(--color-text-muted)] py-16">No logs found.</p>
        ) : (
          <div className="divide-y divide-[rgba(218,41,28,0.08)]">
            {logs.map((log) => (
              <div key={log._id} className="flex items-start gap-3 px-5 py-4 hover:bg-[var(--color-bg-input)] transition-colors">
                <div className="mt-0.5 flex-shrink-0">{logIcon(log)}</div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-[var(--color-text-primary)]">{logTitle(log)}</p>
                  <p className="text-xs text-[var(--color-text-muted)] mt-0.5 truncate">{logSub(log)}</p>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <span className={`badge ${log.logType === 'admin' ? 'badge-warning' : log.type === 'error' ? 'badge-danger' : log.type === 'api_call' ? 'badge-info' : 'badge-primary'}`}>
                    {log.logType === 'admin' ? 'admin' : log.type}
                  </span>
                  <span className="text-xs text-[var(--color-text-muted)] whitespace-nowrap">
                    {new Date(log.createdAt).toLocaleDateString('en-US')} {new Date(log.createdAt).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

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
