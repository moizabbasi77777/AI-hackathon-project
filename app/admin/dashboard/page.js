'use client';

import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import {
  Users, Activity, CalendarCheck, ClipboardList, MessageSquare,
  Cpu, AlertTriangle, TrendingUp, UserCheck
} from 'lucide-react';
import {
  ResponsiveContainer, LineChart, Line, XAxis, YAxis,
  Tooltip, CartesianGrid, Legend, PieChart, Pie, Cell
} from 'recharts';

export default function AdminDashboard() {
  const { apiFetch } = useAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchStats = useCallback(async () => {
    const res = await apiFetch('/api/admin/stats');
    if (!res.ok) return null;
    return await res.json();
  }, [apiFetch]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const data = await fetchStats();
      if (cancelled) return;
      if (data) setStats(data);
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [fetchStats]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-32">
        <div className="spinner spinner-lg" style={{ borderTopColor: 'var(--color-accent-primary)' }} />
      </div>
    );
  }

  if (!stats) {
    return <p className="text-center text-[var(--color-text-secondary)] py-20">Failed to load analytics.</p>;
  }

  const o = stats.overview;

  const cards = [
    { icon: Users, label: 'Total Users', value: o.totalUsers, color: '#da291c', sub: `${o.recentSignups} new this week` },
    { icon: Activity, label: 'Daily Active', value: o.dailyActiveUsers, color: '#10b981', sub: `${o.weeklyActiveUsers} this week` },
    { icon: UserCheck, label: 'Onboarding Rate', value: `${o.onboardingRate}%`, color: '#b01e0a', sub: 'users with plans' },
    { icon: ClipboardList, label: 'Total Plans', value: o.totalPlans, color: '#f59e0b', sub: `${o.totalProgressEntries} progress entries` },
    { icon: MessageSquare, label: 'Chats Today', value: o.chatMessagesToday, color: '#da291c', sub: 'messages sent' },
    { icon: Cpu, label: 'AI Calls / Mo', value: o.apiCallsThisMonth, color: '#06b6d4', sub: 'Gemini requests' },
    { icon: AlertTriangle, label: 'Errors / Week', value: o.errorsThisWeek, color: '#ef4444', sub: 'system errors' },
    { icon: CalendarCheck, label: 'Signups / Week', value: o.recentSignups, color: '#3b82f6', sub: 'new accounts' },
  ];

  const userGrowth = (stats.userGrowth || []).map((d) => ({
    date: d._id.slice(5).replace('-', '/'),
    Users: d.count,
  }));

  const planDist = (stats.planDistribution || []).map((d) => ({
    name: d._id === 'diet' ? 'Diet' : 'Workout',
    value: d.count,
  }));

  const PIE_COLORS = ['#da291c', '#b01e0a'];

  return (
    <div>
      <h1 className="text-2xl font-bold mb-1">Analytics Dashboard</h1>
      <p className="text-sm text-[var(--color-text-secondary)] mb-8">Platform overview & user insights</p>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {cards.map((card) => (
          <div key={card.label} className="card stat-card">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: `${card.color}15` }}>
                <card.icon size={18} style={{ color: card.color }} />
              </div>
              <span className="text-xs text-[var(--color-text-muted)] uppercase tracking-wide">{card.label}</span>
            </div>
            <p className="text-2xl font-bold">{card.value}</p>
            <p className="text-xs text-[var(--color-text-muted)] mt-1">{card.sub}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="card lg:col-span-2">
          <h3 className="font-semibold mb-4 flex items-center gap-2">
            <TrendingUp size={16} style={{ color: '#10b981' }} /> User Growth (30 days)
          </h3>
          <div className="chart-container">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={userGrowth}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(150,150,150,0.15)" />
                <XAxis dataKey="date" tick={{ fill: '#64748b', fontSize: 11 }} stroke="rgba(150,150,150,0.3)" />
                <YAxis allowDecimals={false} tick={{ fill: '#64748b', fontSize: 11 }} stroke="rgba(150,150,150,0.3)" />
                <Tooltip
                  contentStyle={{ background: '#303030', border: '1px solid rgba(48,48,48,0.9)', borderRadius: 0, fontSize: 12 }}
                />
                <Line type="monotone" dataKey="Users" stroke="#10b981" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <h3 className="font-semibold mb-4">Plan Distribution</h3>
          {planDist.length > 0 ? (
            <div className="chart-container-sm">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={planDist} dataKey="value" nameKey="name" innerRadius={45} outerRadius={75} paddingAngle={4}>
                    {planDist.map((_, i) => (
                      <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ background: '#303030', border: '1px solid rgba(48,48,48,0.9)', borderRadius: 0, fontSize: 12 }}
                  />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="text-sm text-[var(--color-text-muted)] text-center py-16">No plans generated yet.</p>
          )}
        </div>
      </div>
    </div>
  );
}
