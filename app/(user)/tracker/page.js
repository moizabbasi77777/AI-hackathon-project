'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import {
  Droplets, Moon, Utensils, Dumbbell, Plus, Trash2, Flame,
  CalendarCheck, Save, NotebookPen
} from 'lucide-react';

const QUICK_WATER_AMOUNTS = [0.25, 0.5, 0.75, 1];

export default function TrackerPage() {
  const { apiFetch } = useAuth();
  const toast = useToast();

  const [date] = useState(() => new Date().toISOString().split('T')[0]);
  const [waterIntakeLiters, setWaterIntakeLiters] = useState(0);
  const [sleepHours, setSleepHours] = useState(8);
  const [caloriesConsumed, setCaloriesConsumed] = useState(0);
  const [workoutCompleted, setWorkoutCompleted] = useState(false);
  const [mealsLogged, setMealsLogged] = useState([]);
  const [notes, setNotes] = useState('');
  const [mealName, setMealName] = useState('');
  const [mealCalories, setMealCalories] = useState('');
  const [currentStreak, setCurrentStreak] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await apiFetch('/api/user/progress?days=1');
        if (cancelled) return;
        if (res.ok) {
          const { progress, currentStreak } = await res.json();
          if (cancelled) return;
          setCurrentStreak(currentStreak);
          const today = progress.find((p) => p.date === date);
          if (today) {
            setWaterIntakeLiters(today.waterIntakeLiters || 0);
            setSleepHours(today.sleepHours || 0);
            setCaloriesConsumed(today.caloriesConsumed || 0);
            setWorkoutCompleted(!!today.workoutCompleted);
            setMealsLogged(today.mealsLogged || []);
            setNotes(today.notes || '');
          }
        }
      } catch (err) {
        if (!cancelled) toast.error(err.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [apiFetch, date, toast]);

  const addMeal = () => {
    const name = mealName.trim();
    const calories = parseInt(mealCalories);
    if (!name) {
      toast.error('Enter a meal name');
      return;
    }
    if (isNaN(calories) || calories < 0) {
      toast.error('Enter valid calories');
      return;
    }
    setMealsLogged((prev) => [
      ...prev,
      {
        name,
        calories,
        time: new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }),
      },
    ]);
    setCaloriesConsumed((prev) => prev + calories);
    setMealName('');
    setMealCalories('');
  };

  const removeMeal = (index) => {
    setMealsLogged((prev) => {
      const meal = prev[index];
      if (meal) setCaloriesConsumed((c) => Math.max(0, c - meal.calories));
      return prev.filter((_, i) => i !== index);
    });
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await apiFetch('/api/user/progress', {
        method: 'POST',
        body: JSON.stringify({
          date,
          waterIntakeLiters,
          sleepHours,
          caloriesConsumed,
          workoutCompleted,
          mealsLogged,
          notes,
        }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to save');
      }
      toast.success('Progress saved! Keep it up 💪');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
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
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold mb-1">Daily Tracker</h1>
          <p className="text-sm text-[var(--color-text-secondary)]">
            {new Date(date).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
            {currentStreak > 0 && (
              <span className="ml-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[rgba(245,158,11,0.1)] border border-[rgba(245,158,11,0.2)]">
                <Flame size={12} className="text-amber-400" /> {currentStreak}-day streak
              </span>
            )}
          </p>
        </div>
        <button onClick={handleSave} disabled={saving} className="btn btn-primary" id="tracker-save">
          {saving ? <div className="spinner" /> : <Save size={16} />}
          Save Progress
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {/* Water */}
        <div className="card">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-xl bg-[rgba(59,130,246,0.1)] flex items-center justify-center">
              <Droplets size={18} style={{ color: '#3b82f6' }} />
            </div>
            <div className="flex-1">
              <h3 className="font-semibold">Water Intake</h3>
              <p className="text-xs text-[var(--color-text-muted)]">Target: 3L per day</p>
            </div>
            <span className="text-2xl font-bold" style={{ color: '#3b82f6' }}>{waterIntakeLiters}L</span>
          </div>
          <div className="h-2 rounded-full bg-[var(--color-bg-input)] mb-4 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-blue-500 to-blue-400 transition-all duration-300"
              style={{ width: `${Math.min(100, (waterIntakeLiters / 3) * 100)}%` }}
            />
          </div>
          <div className="flex flex-wrap gap-2">
            {QUICK_WATER_AMOUNTS.map((amount) => (
              <button
                key={amount}
                onClick={() => setWaterIntakeLiters((w) => Math.max(0, Math.round((w + amount) * 100) / 100))}
                className="btn btn-secondary btn-sm"
              >
                +{amount}L
              </button>
            ))}
            <button
              onClick={() => setWaterIntakeLiters(0)}
              className="btn btn-ghost btn-sm"
            >
              Reset
            </button>
          </div>
        </div>

        {/* Sleep */}
        <div className="card">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-xl bg-[rgba(218,41,28,0.1)] flex items-center justify-center">
              <Moon size={18} style={{ color: '#da291c' }} />
            </div>
            <div className="flex-1">
              <h3 className="font-semibold">Sleep</h3>
              <p className="text-xs text-[var(--color-text-muted)]">Target: 7-9 hours</p>
            </div>
            <span className="text-2xl font-bold" style={{ color: '#da291c' }}>{sleepHours}h</span>
          </div>
          <input
            type="range"
            min="0"
            max="12"
            step="0.5"
            value={sleepHours}
            onChange={(e) => setSleepHours(parseFloat(e.target.value))}
            className="w-full accent-[var(--color-accent-secondary)]"
          />
          <div className="flex justify-between text-xs text-[var(--color-text-muted)] mt-1">
            <span>0h</span>
            <span>12h</span>
          </div>
        </div>
      </div>

      {/* Calories + Meals */}
      <div className="card mb-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-[rgba(16,185,129,0.1)] flex items-center justify-center">
            <Utensils size={18} style={{ color: '#10b981' }} />
          </div>
          <div className="flex-1">
            <h3 className="font-semibold">Meals & Calories</h3>
            <p className="text-xs text-[var(--color-text-muted)]">Log everything you eat today</p>
          </div>
          <div className="text-right">
            <p className="text-2xl font-bold" style={{ color: '#10b981' }}>{caloriesConsumed}</p>
            <p className="text-xs text-[var(--color-text-muted)]">calories</p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2 mb-4">
          <input
            type="text"
            value={mealName}
            onChange={(e) => setMealName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && addMeal()}
            className="input flex-1"
            placeholder="Meal name (e.g. Grilled chicken bowl)"
          />
          <input
            type="number"
            value={mealCalories}
            onChange={(e) => setMealCalories(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && addMeal()}
            className="input sm:w-32"
            placeholder="kcal"
          />
          <button onClick={addMeal} className="btn btn-primary">
            <Plus size={16} /> Add
          </button>
        </div>

        {mealsLogged.length > 0 ? (
          <div className="space-y-2">
            {mealsLogged.map((meal, i) => (
              <div key={i} className="flex items-center gap-3 px-4 py-3 rounded-xl bg-[var(--color-bg-input)]">
                <div className="w-8 h-8 rounded-lg bg-[rgba(16,185,129,0.1)] flex items-center justify-center flex-shrink-0">
                  <Utensils size={14} style={{ color: '#10b981' }} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{meal.name}</p>
                  <p className="text-xs text-[var(--color-text-muted)]">{meal.time}</p>
                </div>
                <span className="text-sm font-semibold">{meal.calories} kcal</span>
                <button
                  onClick={() => removeMeal(i)}
                  className="text-[var(--color-text-muted)] hover:text-red-400 transition-colors cursor-pointer"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-[var(--color-text-muted)] text-center py-6">
            No meals logged yet. Add your first meal above.
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Workout */}
        <div className="card">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-xl bg-[rgba(245,158,11,0.1)] flex items-center justify-center">
              <Dumbbell size={18} style={{ color: '#f59e0b' }} />
            </div>
            <div className="flex-1">
              <h3 className="font-semibold">Workout</h3>
              <p className="text-xs text-[var(--color-text-muted)]">Did you complete today&apos;s workout?</p>
            </div>
            <button
              onClick={() => setWorkoutCompleted(!workoutCompleted)}
              className={`relative w-12 h-7 rounded-full transition-colors cursor-pointer ${
                workoutCompleted ? 'bg-green-500' : 'bg-[var(--color-bg-input)]'
              }`}
              id="tracker-workout-toggle"
            >
              <span
                className={`absolute top-1 w-5 h-5 rounded-full bg-white transition-all ${
                  workoutCompleted ? 'left-6' : 'left-1'
                }`}
              />
            </button>
          </div>
          <div className={`text-sm rounded-xl p-4 ${workoutCompleted ? 'bg-[rgba(16,185,129,0.1)] text-[#6ee7b7]' : 'bg-[var(--color-bg-input)] text-[var(--color-text-muted)]'}`}>
            {workoutCompleted ? (
              <span className="flex items-center gap-2"><CalendarCheck size={16} /> Workout completed. Great job!</span>
            ) : (
              'Mark as complete once you finish today&apos;s routine.'
            )}
          </div>
        </div>

        {/* Notes */}
        <div className="card">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-xl bg-[rgba(218,41,28,0.1)] flex items-center justify-center">
              <NotebookPen size={18} style={{ color: '#ff8a7d' }} />
            </div>
            <h3 className="font-semibold">Notes</h3>
          </div>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="input min-h-[96px] resize-y"
            placeholder="How did you feel today? Any aches, energy levels, or observations?"
          />
        </div>
      </div>
    </div>
  );
}
