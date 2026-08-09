'use client';

import { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { processBodyImages } from '@/lib/mediapipe';
import {
  Upload, Camera, Target, AlertTriangle, ArrowRight, ArrowLeft,
  Check, Sparkles, Loader2, X, ChevronRight
} from 'lucide-react';

const GOALS = [
  { value: 'Weight Loss', emoji: '🔥', desc: 'Burn fat, get lean' },
  { value: 'Weight Gain', emoji: '📈', desc: 'Build mass, bulk up' },
  { value: 'Muscle Building', emoji: '💪', desc: 'Gain strength & definition' },
  { value: 'Maintenance', emoji: '⚖️', desc: 'Stay fit, maintain progress' },
];

const COMMON_ALLERGIES = ['Dairy', 'Gluten', 'Nuts', 'Shellfish', 'Soy', 'Eggs', 'Fish', 'Wheat'];

const IMAGE_POSITIONS = [
  { key: 'front', label: 'Front View' },
  { key: 'back', label: 'Back View' },
  { key: 'left', label: 'Left Side' },
  { key: 'right', label: 'Right Side' },
];

export default function OnboardingPage() {
  const [step, setStep] = useState(0);
  const [images, setImages] = useState({ front: null, back: null, left: null, right: null });
  const [imagePreviews, setImagePreviews] = useState({ front: '', back: '', left: '', right: '' });
  const [goal, setGoal] = useState('');
  const [allergies, setAllergies] = useState([]);
  const [metrics, setMetrics] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [plans, setPlans] = useState(null);
  const fileInputRefs = useRef({});
  const { user, apiFetch, updateUser } = useAuth();
  const toast = useToast();
  const router = useRouter();

  const handleImageUpload = (position, e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast.error('Please upload an image file');
      return;
    }

    const reader = new FileReader();
    reader.onload = (ev) => {
      setImagePreviews((prev) => ({ ...prev, [position]: ev.target.result }));
      setImages((prev) => ({ ...prev, [position]: file }));
    };
    reader.readAsDataURL(file);
  };

  const removeImage = (position) => {
    setImagePreviews((prev) => ({ ...prev, [position]: '' }));
    setImages((prev) => ({ ...prev, [position]: null }));
  };

  const analyzeImages = async () => {
    setAnalyzing(true);
    try {
      // Real MediaPipe body analysis on uploaded photos
      const images = await Promise.all(
        IMAGE_POSITIONS.map(async (pos) => {
          const src = imagePreviews[pos.key];
          if (!src) return null;
          const img = new Image();
          img.src = src;
          await new Promise((resolve, reject) => {
            img.onload = resolve;
            img.onerror = reject;
          });
          return img;
        })
      );

      const result = await processBodyImages(images);

      if (result.success) {
        setMetrics({
          estimatedBMI: Math.round(result.metrics.estimatedBMI * 10) / 10,
          fitnessScore: result.metrics.fitnessScore,
          postureScore: result.metrics.postureScore,
          bodyType: result.metrics.bodyType,
        });
      } else {
        // Fallback to defaults if no pose detected
        setMetrics({
          estimatedBMI: 22,
          fitnessScore: 50,
          postureScore: 70,
          bodyType: 'average',
        });
        toast.info('Could not detect a full body pose. Using default estimates.');
      }
      setStep(2);
      toast.success('Body analysis complete!');
    } catch (err) {
      console.error('MediaPipe analysis error:', err);
      toast.error('Analysis failed. Please try again or skip photos.');
    } finally {
      setAnalyzing(false);
    }
  };

  const toggleAllergy = (allergy) => {
    setAllergies((prev) =>
      prev.includes(allergy) ? prev.filter((a) => a !== allergy) : [...prev, allergy]
    );
  };

  const generatePlans = async () => {
    setGenerating(true);
    try {
      // Save uploaded body photos to today's progress
      if (Object.values(imagePreviews).some(Boolean)) {
        await apiFetch('/api/user/progress', {
          method: 'POST',
          body: JSON.stringify({ bodyImages: imagePreviews }),
        });
      }

      // Update user profile
      await apiFetch('/api/user', {
        method: 'PUT',
        body: JSON.stringify({
          profile: {
            goal,
            allergies,
            estimatedBMI: metrics?.estimatedBMI || 22,
            fitnessScore: metrics?.fitnessScore || 50,
            bodyType: metrics?.bodyType || 'average',
            onboardingCompleted: true,
          },
        }),
      });

      // Generate AI plans
      const res = await apiFetch('/api/ai/generate', {
        method: 'POST',
        body: JSON.stringify({ type: 'both' }),
      });

      const data = await res.json();
      if (res.ok) {
        setPlans(data);
        updateUser({
          profile: {
            ...user?.profile,
            goal,
            allergies,
            estimatedBMI: metrics?.estimatedBMI,
            fitnessScore: metrics?.fitnessScore,
            onboardingCompleted: true,
          },
        });
        setStep(4);
        toast.success('Your personalized plans are ready! 🎉');
      } else {
        throw new Error(data.error || 'Plan generation failed');
      }
    } catch (err) {
      toast.error(err.message);
    } finally {
      setGenerating(false);
    }
  };

  const steps = [
    { title: 'Upload Photos', icon: Camera },
    { title: 'Body Analysis', icon: Target },
    { title: 'Set Goals', icon: Target },
    { title: 'Generate Plans', icon: Sparkles },
    { title: 'Your Plans', icon: Check },
  ];

  return (
    <div className="max-w-3xl mx-auto">
      {/* Progress Steps */}
      <div className="flex items-center justify-center gap-2 mb-10">
        {steps.map((s, i) => (
          <div key={i} className="flex items-center gap-2">
            <div
              className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all
                ${i <= step
                  ? 'gradient-primary text-white'
                  : 'bg-[var(--color-bg-input)] text-[var(--color-text-muted)]'
                }`}
            >
              {i < step ? <Check size={14} /> : i + 1}
            </div>
            {i < steps.length - 1 && (
              <div className={`w-8 h-0.5 ${i < step ? 'bg-[var(--color-accent-primary)]' : 'bg-[var(--color-bg-input)]'}`} />
            )}
          </div>
        ))}
      </div>

      {/* Step 0: Photo Upload */}
      {step === 0 && (
        <div style={{ animation: 'slide-up 0.4s ease-out' }}>
          <div className="text-center mb-8">
            <h2 className="text-2xl font-bold mb-2">Upload Body Photos</h2>
            <p className="text-[var(--color-text-secondary)]">
              Upload 4 photos for AI body analysis. These are used privately to estimate your metrics.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4 mb-8">
            {IMAGE_POSITIONS.map((pos) => (
              <div key={pos.key} className="relative">
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  ref={(el) => (fileInputRefs.current[pos.key] = el)}
                  onChange={(e) => handleImageUpload(pos.key, e)}
                  id={`upload-${pos.key}`}
                />
                {imagePreviews[pos.key] ? (
                  <div className="relative aspect-[3/4] rounded-xl overflow-hidden border border-[var(--color-border-default)]">
                    <img
                      src={imagePreviews[pos.key]}
                      alt={pos.label}
                      className="w-full h-full object-cover"
                    />
                    <button
                      onClick={() => removeImage(pos.key)}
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
                    <Upload size={24} className="text-[var(--color-text-muted)]" />
                    <span className="text-sm text-[var(--color-text-muted)]">{pos.label}</span>
                  </button>
                )}
              </div>
            ))}
          </div>

          <div className="flex gap-3">
            <button
              onClick={() => {
                // Skip photos, use defaults
                setMetrics({
                  estimatedBMI: 22,
                  fitnessScore: 50,
                  postureScore: 70,
                  bodyType: 'average',
                });
                setStep(2);
              }}
              className="btn btn-secondary flex-1"
            >
              Skip for Now
            </button>
            <button
              onClick={() => setStep(1)}
              disabled={!Object.values(imagePreviews).some(Boolean)}
              className="btn btn-primary flex-1"
            >
              Analyze Photos <ArrowRight size={16} />
            </button>
          </div>
        </div>
      )}

      {/* Step 1: Analyzing */}
      {step === 1 && (
        <div className="text-center py-16" style={{ animation: 'slide-up 0.4s ease-out' }}>
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-full gradient-primary mb-6" style={{ animation: 'pulse-glow 2s ease-in-out infinite' }}>
            <Camera size={32} className="text-white" />
          </div>
          <h2 className="text-2xl font-bold mb-3">Analyzing Your Photos</h2>
          <p className="text-[var(--color-text-secondary)] mb-8">
            Using AI to estimate your body metrics...
          </p>
          {!analyzing && (
            <button onClick={analyzeImages} className="btn btn-primary btn-lg">
              <Sparkles size={18} /> Start Analysis
            </button>
          )}
          {analyzing && (
            <div className="flex items-center justify-center gap-3 text-[var(--color-text-secondary)]">
              <Loader2 size={20} className="animate-spin" />
              Processing images with MediaPipe...
            </div>
          )}
        </div>
      )}

      {/* Step 2: Goal Selection */}
      {step === 2 && (
        <div style={{ animation: 'slide-up 0.4s ease-out' }}>
          {metrics && (
            <div className="card mb-8">
              <h3 className="text-sm font-semibold text-[var(--color-text-muted)] uppercase tracking-wide mb-4">Your Body Metrics</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[
                  { label: 'Est. BMI', value: metrics.estimatedBMI },
                  { label: 'Fitness Score', value: `${metrics.fitnessScore}/100` },
                  { label: 'Posture', value: `${metrics.postureScore}/100` },
                  { label: 'Body Type', value: metrics.bodyType },
                ].map((m) => (
                  <div key={m.label} className="text-center p-3 rounded-xl bg-[var(--color-bg-input)]">
                    <p className="text-lg font-bold gradient-text capitalize">{m.value}</p>
                    <p className="text-xs text-[var(--color-text-muted)] mt-1">{m.label}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="text-center mb-6">
            <h2 className="text-2xl font-bold mb-2">What&apos;s Your Goal?</h2>
            <p className="text-[var(--color-text-secondary)]">Choose your primary fitness objective</p>
          </div>

          <div className="grid grid-cols-2 gap-3 mb-8">
            {GOALS.map((g) => (
              <button
                key={g.value}
                onClick={() => setGoal(g.value)}
                className={`p-4 rounded-xl border-2 text-left transition-all cursor-pointer
                  ${goal === g.value
                    ? 'border-[var(--color-accent-primary)] bg-[rgba(218,41,28,0.1)]'
                    : 'border-[var(--color-border-default)] hover:border-[var(--color-border-hover)]'
                  }`}
              >
                <span className="text-2xl">{g.emoji}</span>
                <p className="font-semibold mt-2 text-sm">{g.value}</p>
                <p className="text-xs text-[var(--color-text-muted)]">{g.desc}</p>
              </button>
            ))}
          </div>

          <div className="mb-8">
            <h3 className="text-sm font-semibold mb-3">Any Food Allergies?</h3>
            <div className="flex flex-wrap gap-2">
              {COMMON_ALLERGIES.map((a) => (
                <button
                  key={a}
                  onClick={() => toggleAllergy(a)}
                  className={`badge cursor-pointer transition-all text-sm px-3 py-1.5
                    ${allergies.includes(a)
                      ? 'badge-danger'
                      : 'bg-[var(--color-bg-input)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
                    }`}
                >
                  {allergies.includes(a) && <AlertTriangle size={12} />}
                  {a}
                </button>
              ))}
            </div>
          </div>

          <div className="flex gap-3">
            <button onClick={() => setStep(0)} className="btn btn-secondary">
              <ArrowLeft size={16} /> Back
            </button>
            <button
              onClick={() => setStep(3)}
              disabled={!goal}
              className="btn btn-primary flex-1"
            >
              Continue <ArrowRight size={16} />
            </button>
          </div>
        </div>
      )}

      {/* Step 3: Generating */}
      {step === 3 && (
        <div className="text-center py-16" style={{ animation: 'slide-up 0.4s ease-out' }}>
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-full gradient-primary mb-6" style={{ animation: 'pulse-glow 2s ease-in-out infinite' }}>
            <Sparkles size={32} className="text-white" />
          </div>
          <h2 className="text-2xl font-bold mb-3">Generate Your Plans</h2>
          <p className="text-[var(--color-text-secondary)] mb-2">
            Goal: <span className="font-semibold text-[var(--color-text-primary)]">{goal}</span>
          </p>
          {allergies.length > 0 && (
            <p className="text-sm text-[var(--color-text-muted)] mb-8">
              Allergies: {allergies.join(', ')}
            </p>
          )}
          {!generating ? (
            <button onClick={generatePlans} className="btn btn-primary btn-lg">
              <Sparkles size={18} /> Generate AI Plans
            </button>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center justify-center gap-3 text-[var(--color-text-secondary)]">
                <Loader2 size={20} className="animate-spin" />
                AI is crafting your personalized plans...
              </div>
              <p className="text-xs text-[var(--color-text-muted)]">This may take 15-30 seconds</p>
            </div>
          )}
        </div>
      )}

      {/* Step 4: Plans Ready */}
      {step === 4 && plans && (
        <div style={{ animation: 'slide-up 0.4s ease-out' }}>
          <div className="text-center mb-8">
            <div className="text-4xl mb-3" style={{ animation: 'bounce-in 0.6s ease-out' }}>🎉</div>
            <h2 className="text-2xl font-bold mb-2">Your Plans Are Ready!</h2>
            <p className="text-[var(--color-text-secondary)]">
              Here&apos;s a preview of your AI-generated fitness plans
            </p>
          </div>

          {/* Diet Plan Preview */}
          {plans.diet && (
            <div className="card mb-4">
              <h3 className="font-semibold mb-3 flex items-center gap-2">
                🥗 Diet Plan
                <span className="badge badge-success">AI Generated</span>
              </h3>
              <div className="grid grid-cols-3 gap-3 mb-4">
                {[
                  { label: 'Calories', value: plans.diet.content?.dailyCalories || '~2000' },
                  { label: 'Protein', value: `${plans.diet.content?.macros?.protein || 150}g` },
                  { label: 'Meals', value: plans.diet.content?.meals?.length || 5 },
                ].map((s) => (
                  <div key={s.label} className="text-center p-3 rounded-lg bg-[var(--color-bg-input)]">
                    <p className="text-lg font-bold gradient-text">{s.value}</p>
                    <p className="text-xs text-[var(--color-text-muted)]">{s.label}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Workout Plan Preview */}
          {plans.workout && (
            <div className="card mb-8">
              <h3 className="font-semibold mb-3 flex items-center gap-2">
                💪 Workout Plan
                <span className="badge badge-primary">AI Generated</span>
              </h3>
              <div className="flex flex-wrap gap-2">
                {(plans.workout.content?.weeklySchedule || []).slice(0, 7).map((day, i) => (
                  <div key={i} className="px-3 py-2 rounded-lg bg-[var(--color-bg-input)] text-center">
                    <p className="text-xs text-[var(--color-text-muted)]">{day.day?.slice(0, 3)}</p>
                    <p className="text-xs font-medium mt-1 truncate max-w-[80px]">{day.focus || 'Rest'}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          <button
            onClick={() => router.push('/dashboard')}
            className="btn btn-primary w-full btn-lg"
            id="onboarding-complete"
          >
            Go to Dashboard <ChevronRight size={18} />
          </button>
        </div>
      )}
    </div>
  );
}
