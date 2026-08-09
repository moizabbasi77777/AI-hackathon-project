'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import {
  TrendingUp, Droplets, Utensils, Moon, Flame, Sparkles,
  Upload, Camera, X, Award
} from 'lucide-react';
import {
  ResponsiveContainer, LineChart, Line, XAxis, YAxis,
  Tooltip, CartesianGrid, Legend, BarChart, Bar
} from 'recharts';

const IMAGE_POSITIONS = [
  { key: 'front', label: 'Front' },
  { key: 'back', label: 'Back' },
  { key: 'left', label: 'Left' },
  { key: 'right', label: 'Right' },
];

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export default function ProgressPage() {
  const { apiFetch } = useAuth();
  const toast = useToast();

  const [progress, setProgress] = useState([]);
  const [currentStreak, setCurrentStreak] = useState(0);
  const [loading, setLoading] = useState(true);
  const [images, setImages] = useState({ front: '', back: '', left: '', right: '' });
  const [savingImages, setSavingImages] = useState(false);
  const [insights, setInsights] = useState(null);
  const [insightsLoading, setInsightsLoading] = useState(false);
  const fileInputRefs = useRef({});

  const fetchProgressData = useCallback(async () => {
    const res = await apiFetch('/api/user/progress?days=90');
    if (!res.ok) return null;
    return await res.json();
  }, [apiFetch]);

  const applyProgress = useCallback(({ progress, currentStreak }) => {
    setProgress(progress);
    setCurrentStreak(currentStreak);
    const today = new Date().toISOString().split('T')[0];
    const todayEntry = progress.find((p) => p.date === today);
    if (todayEntry?.bodyImages) {
      setImages((prev) => {
        const next = { ...prev };
        for (const pos of IMAGE_POSITIONS) {
          if (todayEntry.bodyImages[pos.key]) next[pos.key] = todayEntry.bodyImages[pos.key];
        }
        return next;
      });
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const data = await fetchProgressData();
      if (cancelled) return;
      if (data) applyProgress(data);
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [fetchProgressData, applyProgress]);

  const handleImageUpload = (position, e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error('Please upload an image file');
      return;
    }
    const reader = new FileReader();
    reader.onload = (ev) => {
      setImages((prev) => ({ ...prev, [position]: ev.target.result }));
    };
    reader.readAsDataURL(file);
  };

  const saveImages = async () => {
    const hasImage = Object.values(images).some(Boolean);
    if (!hasImage) {
      toast.error('Upload at least one body photo');
      return;
    }
    setSavingImages(true);
    try {
      const res = await apiFetch('/api/user/progress', {
        method: 'POST',
        body: JSON.stringify({ bodyImages: images }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to save photos');
      }
      toast.success('Progress photos saved! 📸');
      const data = await fetchProgressData();
      if (data) applyProgress(data);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSavingImages(false);
    }
  };

  const generateInsights = async () => {
    setInsightsLoading(true);
    try {
      const res = await apiFetch('/api/ai/insights', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to generate insights');
      setInsights(data.insights);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setInsightsLoading(false);
    }
  };

  // Chart data: last 14 days ascending
  const chartData = [...progress]
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-14)
    .map((p) => ({
      date: p.date.slice(5).replace('-', '/'),
      Water: p.waterIntakeLiters || 0,
      Sleep: p.sleepHours || 0,
      Calories: p.caloriesConsumed || 0,
    }));

  // Heatmap: last 13 weeks
  const today = new Date();
  const progressByDate = new Map(progress.map((p) => [p.date, p]));
  const dayOfWeekStart = (today.getDay() + 6) % 7;

  const heatmapColors = ['#1e293b', 'rgba(218,41,28,0.35)', 'rgba(218,41,28,0.7)', '#da291c'];

  const summary = {
    avgWater: progress.length ? (progress.reduce((s, p) => s + (p.waterIntakeLiters || 0), 0) / progress.length).toFixed(1) : 0,
    avgSleep: progress.length ? (progress.reduce((s, p) => s + (p.sleepHours || 0), 0) / progress.length).toFixed(1) : 0,
    workoutsDone: progress.filter((p) => p.workoutCompleted).length,
    mealsLogged: progress.reduce((s, p) => s + (p.mealsLogged?.length || 0), 0),
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-32">
        <div className="spinner spinner-lg" style={{ borderTopColor: 'var(--color-accent-primary)' }} />
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold mb-1">Your Progress</h1>
          <p className="text-sm text-[var(--color-text-secondary)]">
            Track your transformation over time
            {currentStreak > 0 && (
              <span className="ml-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[rgba(245,158,11,0.1)] border border-[rgba(245,158,11,0.2)]">
                <Flame size={12} className="text-amber-400" /> {currentStreak}-day streak
              </span>
            )}
          </p>
        </div>
        <button onClick={generateInsights} disabled={insightsLoading} className="btn btn-primary">
          {insightsLoading ? <div className="spinner" /> : <Sparkles size={16} />}
          {insights ? 'Regenerate Insights' : 'Get AI Insights'}
        </button>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {[
          { icon: Droplets, label: 'Avg Water/Day', value: `${summary.avgWater}L`, color: '#3b82f6' },
          { icon: Moon, label: 'Avg Sleep/Night', value: `${summary.avgSleep}h`, color: '#da291c' },
          { icon: Flame, label: 'Workouts Completed', value: summary.workoutsDone, color: '#f59e0b' },
          { icon: Utensils, label: 'Meals Logged', value: summary.mealsLogged, color: '#10b981' },
        ].map((s) => (
          <div key={s.label} className="card stat-card">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: `${s.color}15` }}>
                <s.icon size={18} style={{ color: s.color }} />
              </div>
              <span className="text-xs text-[var(--color-text-muted)] uppercase tracking-wide">{s.label}</span>
            </div>
            <p className="text-xl font-bold">{s.value}</p>
          </div>
        ))}
      </div>

      {/* AI Insights */}
      {insights && (
        <div className="card mb-8 gradient-border">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-xl gradient-primary flex items-center justify-center">
              <Sparkles size={18} className="text-white" />
            </div>
            <div>
              <h3 className="font-semibold">AI Progress Insights</h3>
              <p className="text-xs text-[var(--color-text-secondary)]">Overall score: {insights.overallScore}/100</p>
            </div>
          </div>
          <div className="h-2 rounded-full bg-[var(--color-bg-input)] mb-6 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#da291c] to-[#b01e0a] transition-all duration-500"
              style={{ width: `${insights.overallScore}%` }}
            />
          </div>
          <p className="text-sm text-[var(--color-text-secondary)] mb-6 leading-relaxed">{insights.summary}</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
            <div className="p-4 rounded-xl bg-[rgba(16,185,129,0.08)] border border-[rgba(16,185,129,0.2)]">
              <h4 className="text-sm font-semibold mb-2 flex items-center gap-2" style={{ color: '#6ee7b7' }}>
                <Award size={14} /> Strengths
              </h4>
              <ul className="space-y-1">
                {(insights.strengths || []).map((s, i) => (
                  <li key={i} className="text-sm text-[var(--color-text-secondary)]">• {s}</li>
                ))}
              </ul>
            </div>
            <div className="p-4 rounded-xl bg-[rgba(245,158,11,0.08)] border border-[rgba(245,158,11,0.2)]">
              <h4 className="text-sm font-semibold mb-2" style={{ color: '#fcd34d' }}>Focus Areas</h4>
              <ul className="space-y-1">
                {(insights.improvements || []).map((s, i) => (
                  <li key={i} className="text-sm text-[var(--color-text-secondary)]">• {s}</li>
                ))}
              </ul>
            </div>
          </div>
          <p className="text-sm italic" style={{ color: '#ff8a7d' }}>&ldquo;{insights.motivationalMessage}&rdquo;</p>
        </div>
      )}

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <div className="card">
          <h3 className="font-semibold mb-4 flex items-center gap-2">
            <Droplets size={16} style={{ color: '#3b82f6' }} /> Water & Sleep (14 days)
          </h3>
          <div className="chart-container">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(150,150,150,0.15)" />
                <XAxis dataKey="date" tick={{ fill: '#64748b', fontSize: 11 }} stroke="rgba(150,150,150,0.3)" />
                <YAxis tick={{ fill: '#64748b', fontSize: 11 }} stroke="rgba(150,150,150,0.3)" />
                <Tooltip
                  contentStyle={{ background: '#303030', border: '1px solid rgba(48,48,48,0.9)', borderRadius: 0, fontSize: 12 }}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Line type="monotone" dataKey="Water" stroke="#3b82f6" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="Sleep" stroke="#da291c" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <h3 className="font-semibold mb-4 flex items-center gap-2">
            <Utensils size={16} style={{ color: '#10b981' }} /> Calories (14 days)
          </h3>
          <div className="chart-container">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(150,150,150,0.15)" />
                <XAxis dataKey="date" tick={{ fill: '#64748b', fontSize: 11 }} stroke="rgba(150,150,150,0.3)" />
                <YAxis tick={{ fill: '#64748b', fontSize: 11 }} stroke="rgba(150,150,150,0.3)" />
                <Tooltip
                  cursor={{ fill: 'rgba(218,41,28,0.08)' }}
                  contentStyle={{ background: '#303030', border: '1px solid rgba(48,48,48,0.9)', borderRadius: 0, fontSize: 12 }}
                />
                <Bar dataKey="Calories" fill="#10b981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Heatmap */}
      <div className="card mb-8">
        <h3 className="font-semibold mb-1">Consistency Heatmap</h3>
        <p className="text-xs text-[var(--color-text-muted)] mb-6">Last 13 weeks — darker = more complete days</p>
        <div className="overflow-x-auto">
          <div className="grid grid-rows-7 grid-flow-col gap-1" style={{ gridAutoColumns: 'min-content' }}>
            {DAYS.map((day, dow) => (
              <div key={day} className="flex items-center pr-2">
                <span className="text-[0.6rem] text-[var(--color-text-muted)] w-8">{day}</span>
                <div className="flex gap-1">
                  {Array.from({ length: 13 }).map((_, week) => {
                    const d = new Date(today);
                    d.setDate(d.getDate() - (week * 7 + (dayOfWeekStart - dow)));
                    const key = d.toISOString().split('T')[0];
                    const entry = progressByDate.get(key);
                    let level = 0;
                    if (entry) {
                      const score = (entry.workoutCompleted ? 1 : 0) + (entry.waterIntakeLiters >= 2 ? 1 : 0) + (entry.sleepHours >= 6 ? 1 : 0);
                      level = Math.min(3, score);
                    }
                    return (
                      <div
                        key={key}
                        title={`${key} — level ${level}/3`}
                        className="heatmap-cell"
                        style={{ background: heatmapColors[level] }}
                      />
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Progress Photos */}
      <div className="card mb-8">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-10 h-10 rounded-xl bg-[rgba(218,41,28,0.1)] flex items-center justify-center">
            <Camera size={18} style={{ color: '#ff8a7d' }} />
          </div>
          <div className="flex-1">
            <h3 className="font-semibold">Progress Photos</h3>
            <p className="text-xs text-[var(--color-text-muted)]">Upload today&apos;s photos to visually track your transformation</p>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6 mt-6">
          {IMAGE_POSITIONS.map((pos) => (
            <div key={pos.key} className="relative">
              <input
                type="file"
                accept="image/*"
                className="hidden"
                ref={(el) => (fileInputRefs.current[pos.key] = el)}
                onChange={(e) => handleImageUpload(pos.key, e)}
              />
              {images[pos.key] ? (
                <div className="relative aspect-[3/4] rounded-xl overflow-hidden border border-[var(--color-border-default)]">
                  <img src={images[pos.key]} alt={pos.label} className="w-full h-full object-cover" />
                  <button
                    onClick={() => setImages((prev) => ({ ...prev, [pos.key]: '' }))}
                    className="absolute top-2 right-2 w-7 h-7 rounded-full bg-red-500/80 flex items-center justify-center text-white hover:bg-red-500 cursor-pointer"
                  >
                    <X size={14} />
                  </button>
                  <div className="absolute bottom-0 left-0 right-0 bg-black/50 px-3 py-1.5">
                    <p className="text-xs text-white font-medium">{pos.label}</p>
                  </div>
                </div>
              ) : (
                <button
                  onClick={() => fileInputRefs.current[pos.key]?.click()}
                  className="w-full aspect-[3/4] rounded-xl border-2 border-dashed border-[var(--color-border-default)] hover:border-[var(--color-accent-primary)] flex flex-col items-center justify-center gap-2 transition-all cursor-pointer bg-[var(--color-bg-input)]"
                >
                  <Upload size={20} className="text-[var(--color-text-muted)]" />
                  <span className="text-xs text-[var(--color-text-muted)]">{pos.label}</span>
                </button>
              )}
            </div>
          ))}
        </div>

        <button onClick={saveImages} disabled={savingImages} className="btn btn-primary" id="progress-save-photos">
          {savingImages ? <div className="spinner" /> : <TrendingUp size={16} />}
          Save Today&apos;s Photos
        </button>
      </div>
    </div>
  );
}
