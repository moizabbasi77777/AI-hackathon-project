import { NextResponse } from 'next/server';
import dbConnect from '@/lib/db';
import Plan from '@/models/Plan';
import Progress from '@/models/Progress';
import { SystemLog } from '@/models/Log';
import { generateProgressInsights } from '@/lib/gemini';
import { requireAuth } from '@/middleware/checkRole';

export async function POST(request) {
  const { user, errorResponse } = await requireAuth(request);
  if (errorResponse) return errorResponse;

  try {
    await dbConnect();

    const [recentProgress, dietPlan, workoutPlan] = await Promise.all([
      Progress.find({ userId: user._id })
        .sort({ date: -1 })
        .limit(7)
        .lean(),
      Plan.findOne({ userId: user._id, type: 'diet' }).lean(),
      Plan.findOne({ userId: user._id, type: 'workout' }).lean(),
    ]);

    if (recentProgress.length === 0) {
      return NextResponse.json(
        { error: 'Log some progress first so the AI can analyze your data' },
        { status: 400 }
      );
    }

    const progressData = recentProgress.map((p) => ({
      date: p.date,
      water: p.waterIntakeLiters,
      workout: p.workoutCompleted,
      sleep: p.sleepHours,
      calories: p.caloriesConsumed,
      mealsLogged: (p.mealsLogged || []).length,
    }));

    const insights = await generateProgressInsights(progressData, {
      diet: dietPlan?.content || null,
      workout: workoutPlan?.content || null,
    });

    await SystemLog.create({
      type: 'api_call',
      source: 'gemini',
      message: 'Progress insights generated',
      metadata: { userId: user._id, days: recentProgress.length },
    });

    return NextResponse.json({ insights, days: recentProgress.length });
  } catch (error) {
    console.error('AI insights error:', error);
    await SystemLog.create({
      type: 'error',
      source: 'gemini',
      message: error.message,
      metadata: { userId: user._id },
    }).catch(() => {});
    return NextResponse.json({ error: 'Failed to generate insights' }, { status: 500 });
  }
}
