import { NextResponse } from 'next/server';
import dbConnect from '@/lib/db';
import Plan from '@/models/Plan';
import User from '@/models/User';
import { generateDietPlan, generateWorkoutPlan } from '@/lib/gemini';
import { requireAuth } from '@/middleware/checkRole';
import { SystemLog } from '@/models/Log';

export async function POST(request) {
  const { user, errorResponse } = await requireAuth(request);
  if (errorResponse) return errorResponse;

  try {
    await dbConnect();
    const { type } = await request.json(); // 'diet', 'workout', or 'both'

    const freshUser = await User.findById(user._id).select('-password').lean();
    const profile = freshUser.profile || {};

    if (!profile.goal) {
      return NextResponse.json({ error: 'Please complete onboarding first' }, { status: 400 });
    }

    const results = {};

    if (type === 'diet' || type === 'both') {
      try {
        const dietContent = await generateDietPlan(profile);

        const dietPlan = await Plan.findOneAndUpdate(
          { userId: user._id, type: 'diet' },
          {
            $set: { content: dietContent, isOverriddenByAdmin: false, adminNotes: '' },
            $inc: { version: 1 },
          },
          { upsert: true, new: true }
        );

        results.diet = dietPlan;

        // Log API usage
        await SystemLog.create({
          type: 'api_call',
          source: 'gemini',
          message: 'Diet plan generated',
          metadata: { userId: user._id, goal: profile.goal },
        });
      } catch (err) {
        console.error('Diet generation error:', err);
        results.dietError = err.message;
      }
    }

    if (type === 'workout' || type === 'both') {
      try {
        const workoutContent = await generateWorkoutPlan(profile);

        const workoutPlan = await Plan.findOneAndUpdate(
          { userId: user._id, type: 'workout' },
          {
            $set: { content: workoutContent, isOverriddenByAdmin: false, adminNotes: '' },
            $inc: { version: 1 },
          },
          { upsert: true, new: true }
        );

        results.workout = workoutPlan;

        await SystemLog.create({
          type: 'api_call',
          source: 'gemini',
          message: 'Workout plan generated',
          metadata: { userId: user._id, goal: profile.goal },
        });
      } catch (err) {
        console.error('Workout generation error:', err);
        results.workoutError = err.message;
      }
    }

    return NextResponse.json(results, { status: 201 });
  } catch (error) {
    console.error('AI generate error:', error);
    await SystemLog.create({
      type: 'error',
      source: 'gemini',
      message: error.message,
      metadata: { userId: user._id },
    }).catch(() => {});
    return NextResponse.json({ error: 'Plan generation failed' }, { status: 500 });
  }
}
