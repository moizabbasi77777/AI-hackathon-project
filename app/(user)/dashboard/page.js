'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import Link from 'next/link';
import {
  Flame, Droplets, Moon, Utensils, Dumbbell, MessageSquare,
  TrendingUp, Zap, Calendar, ChevronRight, Award
} from 'lucide-react';

export default function DashboardPage() {
  const { user, apiFetch } = useAuth();
  const toast = useToast();
  const [dietPlan, setDietPlan] = useState(null);
  const [workoutPlan, setWorkoutPlan] = useState(null);
  const [todayProgress, setTodayProgress] = useState(null);
  const [streak, setStreak] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [progressRes] = await Promise.all([
          apiFetch('/api/user/progress?days=30'),
        ]);
        if (cancelled) return;

        if (progressRes.ok) {
          const { progress, currentStreak } = await progressRes.json();
          if (cancelled) return;
          setStreak(currentStreak);
          const today = new Date().toISOString().split('T')[0];
          setTodayProgress(progress.find((p) => p.date === today) || null);
        }
      } catch (err) {
        if (!cancelled) console.error('Dashboard load error:', err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [apiFetch]);

  const dayOfWeek = new Date().toLocaleDateString('en-US', { weekday: 'long' });
  const todayDate = new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });

  const motivationalQuotes = [
    "The only bad workout is the one that didn't happen.",
    "Your body achieves what your mind believes.",
    "Small daily improvements lead to stunning results.",
    "Consistency is more important than perfection.",
    "The pain you feel today will be the strength you feel tomorrow.",
  ];
  const quote = motivationalQuotes[new Date().getDay() % motivationalQuotes.length];

  const quickStats = [
    {
      icon: Droplets,
      label: 'Water',
      value: todayProgress?.waterIntakeLiters ? `${todayProgress.waterIntakeLiters}L` : '0L',
      target: '3L',
      color: '#3b82f6',
      bgColor: 'rgba(59, 130, 246, 0.1)',
    },
    {
      icon: Utensils,
      label: 'Calories',
      value: todayProgress?.caloriesConsumed || 0,
      target: '2000',
      color: '#10b981',
      bgColor: 'rgba(16, 185, 129, 0.1)',
    },
    {
      icon: Moon,
      label: 'Sleep',
      value: todayProgress?.sleepHours ? `${todayProgress.sleepHours}h` : '—',
      target: '8h',
      color: '#da291c',
      bgColor: 'rgba(218, 41, 28, 0.1)',
    },
    {
      icon: Dumbbell,
      label: 'Workout',
      value: todayProgress?.workoutCompleted ? '✅ Done' : '⏳ Pending',
      target: '',
      color: '#f59e0b',
      bgColor: 'rgba(245, 158, 11, 0.1)',
    },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center py-32">
        <div className="spinner spinner-lg" style={{ borderTopColor: 'var(--color-accent-primary)' }} />
      </div>
    );
  }

  return (
    <div>
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-1">
          <h1 className="text-2xl font-bold">
            Good {new Date().getHours() < 12 ? 'Morning' : new Date().getHours() < 17 ? 'Afternoon' : 'Evening'},{' '}
            {user?.name?.split(' ')[0]} 👋
          </h1>
          {streak > 0 && (
            <div className="flex items-center gap-1 px-3 py-1 rounded-full bg-[rgba(245,158,11,0.1)] border border-[rgba(245,158,11,0.2)]">
              <span className="flame">🔥</span>
              <span className="text-sm font-bold text-amber-400">{streak}</span>
            </div>
          )}
        </div>
        <p className="text-[var(--color-text-secondary)] text-sm">
          {dayOfWeek}, {todayDate} — <em>&ldquo;{quote}&rdquo;</em>
        </p>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {quickStats.map((stat) => (
          <div key={stat.label} className="card stat-card">
            <div className="flex items-center gap-3 mb-3">
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center"
                style={{ background: stat.bgColor }}
              >
                <stat.icon size={18} style={{ color: stat.color }} />
              </div>
              <span className="text-xs text-[var(--color-text-muted)] uppercase tracking-wide">{stat.label}</span>
            </div>
            <p className="text-xl font-bold">{stat.value}</p>
            {stat.target && (
              <p className="text-xs text-[var(--color-text-muted)] mt-1">Goal: {stat.target}</p>
            )}
          </div>
        ))}
      </div>

      {/* Streak & Goal Banner */}
      <div className="card mb-8 gradient-border">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl gradient-primary flex items-center justify-center">
              <Award size={28} className="text-white" />
            </div>
            <div>
              <h3 className="font-semibold text-lg">
                {user?.profile?.goal || 'Set Your Goal'}
              </h3>
              <p className="text-sm text-[var(--color-text-secondary)]">
                {streak > 0 ? `${streak}-day streak! Keep it up!` : 'Start your streak by logging today'}
              </p>
            </div>
          </div>
          <Link href="/tracker" className="btn btn-primary btn-sm">
            Log Today <ChevronRight size={14} />
          </Link>
        </div>
      </div>

      {/* Quick Actions */}
      <h2 className="text-lg font-semibold mb-4">Quick Actions</h2>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        {[
          { href: '/tracker', icon: Utensils, label: 'Log Meal & Water', desc: 'Track your daily intake', color: '#10b981' },
          { href: '/chat', icon: MessageSquare, label: 'Chat with AI Coach', desc: 'Get personalized advice', color: '#da291c' },
          { href: '/progress', icon: TrendingUp, label: 'View Progress', desc: 'See your transformation', color: '#f59e0b' },
        ].map((action) => (
          <Link key={action.href} href={action.href} className="card group flex items-center gap-4">
            <div
              className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0"
              style={{ background: `${action.color}15` }}
            >
              <action.icon size={22} style={{ color: action.color }} />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="font-semibold text-sm">{action.label}</h3>
              <p className="text-xs text-[var(--color-text-muted)]">{action.desc}</p>
            </div>
            <ChevronRight size={16} className="text-[var(--color-text-muted)] group-hover:text-[var(--color-text-primary)] transition-colors" />
          </Link>
        ))}
      </div>

      {/* Profile Summary */}
      {user?.profile && (
        <div className="card">
          <h3 className="font-semibold mb-4 flex items-center gap-2">
            <Zap size={16} className="text-amber-400" />
            Your Profile
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { label: 'Goal', value: user.profile.goal || '—' },
              { label: 'BMI', value: user.profile.estimatedBMI || '—' },
              { label: 'Fitness Score', value: user.profile.fitnessScore ? `${user.profile.fitnessScore}/100` : '—' },
              { label: 'Allergies', value: user.profile.allergies?.length ? user.profile.allergies.join(', ') : 'None' },
            ].map((item) => (
              <div key={item.label} className="p-3 rounded-xl bg-[var(--color-bg-input)]">
                <p className="text-xs text-[var(--color-text-muted)] mb-1">{item.label}</p>
                <p className="text-sm font-medium capitalize">{item.value}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
