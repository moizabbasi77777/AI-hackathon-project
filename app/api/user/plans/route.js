import { NextResponse } from 'next/server';
import dbConnect from '@/lib/db';
import Plan from '@/models/Plan';
import { requireAuth } from '@/middleware/checkRole';

export async function GET(request) {
  const { user, errorResponse } = await requireAuth(request);
  if (errorResponse) return errorResponse;

  try {
    await dbConnect();
    const [dietPlan, workoutPlan] = await Promise.all([
      Plan.findOne({ userId: user._id, type: 'diet' }).lean(),
      Plan.findOne({ userId: user._id, type: 'workout' }).lean(),
    ]);

    return NextResponse.json({ dietPlan, workoutPlan });
  } catch (error) {
    console.error('Get user plans error:', error);
    return NextResponse.json({ error: 'Failed to fetch plans' }, { status: 500 });
  }
}
