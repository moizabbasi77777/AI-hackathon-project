'use client';

import { useAuth } from '@/contexts/AuthContext';
import { useRouter, usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import {
  LayoutDashboard, Utensils, Dumbbell, MessageSquare, TrendingUp,
  LogOut, Menu, X, ChevronLeft, Flame, User
} from 'lucide-react';
import Link from 'next/link';

const userNavItems = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/tracker', label: 'Daily Tracker', icon: Utensils },
  { href: '/chat', label: 'AI Coach Chat', icon: MessageSquare },
  { href: '/progress', label: 'Progress', icon: TrendingUp },
];

const adminNavItems = [
  { href: '/admin/dashboard', label: 'Analytics', icon: LayoutDashboard },
  { href: '/admin/users', label: 'Users', icon: User },
  { href: '/admin/plans', label: 'Plans', icon: Dumbbell },
  { href: '/admin/moderation', label: 'Moderation', icon: MessageSquare },
  { href: '/admin/logs', label: 'System Logs', icon: TrendingUp },
];

export default function Sidebar({ variant = 'user' }) {
  const { user, logout } = useAuth();
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = variant === 'admin' ? adminNavItems : userNavItems;
  const accentColor = variant === 'admin' ? 'rgba(245, 158, 11, 0.15)' : 'rgba(99, 102, 241, 0.15)';
  const accentText = variant === 'admin' ? '#fcd34d' : '#a5b4fc';

  return (
    <>
      {/* Mobile toggle */}
      <button
        id="sidebar-mobile-toggle"
        className="fixed top-4 left-4 z-50 md:hidden btn btn-ghost"
        onClick={() => setMobileOpen(!mobileOpen)}
      >
        {mobileOpen ? <X size={20} /> : <Menu size={20} />}
      </button>

      {/* Overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-30 md:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <aside className={`sidebar ${collapsed ? 'sidebar-collapsed' : ''} ${mobileOpen ? 'sidebar-open' : ''}`}>
        {/* Logo */}
        <div className="flex items-center gap-3 px-5 py-5 border-b border-[var(--color-border-default)]">
          <div className="w-9 h-9 rounded-xl gradient-primary flex items-center justify-center flex-shrink-0">
            <Flame size={20} className="text-white" />
          </div>
          {!collapsed && (
            <div className="overflow-hidden">
              <h1 className="font-bold text-sm text-[var(--color-text-primary)]">
                {variant === 'admin' ? 'Admin Panel' : 'AI Fitness'}
              </h1>
              <p className="text-[0.65rem] text-[var(--color-text-muted)]">
                {variant === 'admin' ? 'Management' : 'Your Coach'}
              </p>
            </div>
          )}
          <button
            id="sidebar-collapse-toggle"
            className="ml-auto hidden md:block cursor-pointer text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]"
            onClick={() => setCollapsed(!collapsed)}
          >
            <ChevronLeft size={16} className={`transition-transform ${collapsed ? 'rotate-180' : ''}`} />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                id={`nav-${item.label.toLowerCase().replace(/\s+/g, '-')}`}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-all
                  ${isActive
                    ? `bg-[${accentColor}] text-[${accentText}] font-medium`
                    : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-input)] hover:text-[var(--color-text-primary)]'
                  }`}
                style={isActive ? { background: accentColor, color: accentText } : {}}
              >
                <item.icon size={18} className="flex-shrink-0" />
                {!collapsed && <span>{item.label}</span>}
              </Link>
            );
          })}
        </nav>

        {/* User section */}
        <div className="px-3 py-4 border-t border-[var(--color-border-default)]">
          {!collapsed && user && (
            <div className="flex items-center gap-3 px-3 py-2 mb-2">
              <div className="w-8 h-8 rounded-full gradient-primary flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                {user.name?.[0]?.toUpperCase() || 'U'}
              </div>
              <div className="overflow-hidden">
                <p className="text-sm font-medium text-[var(--color-text-primary)] truncate">{user.name}</p>
                <p className="text-[0.65rem] text-[var(--color-text-muted)] truncate">{user.email}</p>
              </div>
            </div>
          )}
          <button
            id="logout-button"
            onClick={logout}
            className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-[var(--color-text-secondary)] hover:bg-[rgba(239,68,68,0.1)] hover:text-red-400 transition-all w-full cursor-pointer"
          >
            <LogOut size={18} className="flex-shrink-0" />
            {!collapsed && <span>Logout</span>}
          </button>
        </div>
      </aside>
    </>
  );
}
