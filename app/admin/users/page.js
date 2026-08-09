'use client';

import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { Search, ChevronLeft, ChevronRight, ShieldBan, ShieldCheck } from 'lucide-react';

export default function AdminUsersPage() {
  const { apiFetch } = useAuth();
  const toast = useToast();
  const [users, setUsers] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [status, setStatus] = useState('');
  const [role, setRole] = useState('');
  const [loading, setLoading] = useState(true);
  const [acting, setActing] = useState(null);

  const fetchUsersData = useCallback(async (page = 1) => {
    const params = new URLSearchParams({ page, limit: '20' });
    if (search) params.set('search', search);
    if (status) params.set('status', status);
    if (role) params.set('role', role);
    const res = await apiFetch(`/api/admin/users?${params}`);
    if (!res.ok) return null;
    return await res.json();
  }, [apiFetch, search, status, role]);

  const reload = async (page = 1) => {
    setLoading(true);
    const data = await fetchUsersData(page);
    if (data) {
      setUsers(data.users);
      setPagination(data.pagination);
    }
    setLoading(false);
  };

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const data = await fetchUsersData(1);
      if (cancelled) return;
      if (data) {
        setUsers(data.users);
        setPagination(data.pagination);
      }
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [fetchUsersData]);

  const toggleBan = async (user) => {
    setActing(user._id);
    try {
      const res = await apiFetch('/api/admin/users', {
        method: 'PATCH',
        body: JSON.stringify({
          userId: user._id,
          action: user.status === 'banned' ? 'unban' : 'ban',
        }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Action failed');
      }
      toast.success(user.status === 'banned' ? 'User unbanned' : 'User banned');
      reload(pagination.page);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setActing(null);
    }
  };

  return (
    <div>
      <h1 className="text-2xl font-bold mb-1">User Management</h1>
      <p className="text-sm text-[var(--color-text-secondary)] mb-8">{pagination.total} registered users</p>

      {/* Filters */}
      <div className="flex flex-col md:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)]" />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && setSearch(searchInput)}
            className="input pl-10"
            placeholder="Search by name or email..."
          />
        </div>
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="input md:w-40">
          <option value="">All Status</option>
          <option value="active">Active</option>
          <option value="banned">Banned</option>
        </select>
        <select value={role} onChange={(e) => setRole(e.target.value)} className="input md:w-40">
          <option value="">All Roles</option>
          <option value="user">User</option>
          <option value="admin">Admin</option>
        </select>
        <button onClick={() => reload(1)} className="btn btn-secondary">Filter</button>
      </div>

      {/* Table */}
      <div className="card overflow-x-auto">
        <table className="data-table">
          <thead>
            <tr>
              <th>User</th>
              <th>Email</th>
              <th>Role</th>
              <th>Status</th>
              <th>Goal</th>
              <th>Joined</th>
              <th className="text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={7} className="text-center py-12">
                  <div className="spinner inline-block" style={{ borderTopColor: 'var(--color-accent-primary)' }} />
                </td>
              </tr>
            ) : users.length === 0 ? (
              <tr>
                <td colSpan={7} className="text-center py-12 text-[var(--color-text-muted)]">No users found.</td>
              </tr>
            ) : (
              users.map((u) => (
                <tr key={u._id}>
                  <td>
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full gradient-primary flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                        {u.name?.[0]?.toUpperCase() || 'U'}
                      </div>
                      <span className="font-medium text-[var(--color-text-primary)]">{u.name}</span>
                    </div>
                  </td>
                  <td>{u.email}</td>
                  <td>
                    <span className={`badge ${u.role === 'admin' ? 'badge-warning' : 'badge-primary'}`}>
                      {u.role}
                    </span>
                  </td>
                  <td>
                    <span className={`badge ${u.status === 'banned' ? 'badge-danger' : 'badge-success'}`}>
                      {u.status}
                    </span>
                  </td>
                  <td className="capitalize">{u.profile?.goal || '—'}</td>
                  <td className="text-xs">{new Date(u.createdAt).toLocaleDateString('en-US')}</td>
                  <td className="text-right">
                    {u.role !== 'admin' && (
                      <button
                        onClick={() => toggleBan(u)}
                        disabled={acting === u._id}
                        className={`btn btn-sm ${u.status === 'banned' ? 'btn-success' : 'btn-danger'}`}
                      >
                        {acting === u._id ? (
                          <div className="spinner" />
                        ) : u.status === 'banned' ? (
                          <ShieldCheck size={14} />
                        ) : (
                          <ShieldBan size={14} />
                        )}
                        {u.status === 'banned' ? 'Unban' : 'Ban'}
                      </button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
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
