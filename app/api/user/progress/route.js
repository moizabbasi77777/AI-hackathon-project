import { NextResponse } from 'next/server';
import dbConnect from '@/lib/db';
import Progress from '@/models/Progress';
import { requireAuth } from '@/middleware/checkRole';

export async function GET(request) {
  const { user, errorResponse } = await requireAuth(request);
  if (errorResponse) return errorResponse;

  try {
    await dbConnect();
    const { searchParams } = new URL(request.url);
    const days = parseInt(searchParams.get('days') || '30');
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);
    const startDateStr = startDate.toISOString().split('T')[0];

    const progress = await Progress.find({
      userId: user._id,
      date: { $gte: startDateStr },
    }).sort({ date: -1 }).lean();

    // Calculate streaks
    let currentStreak = 0;
    const today = new Date().toISOString().split('T')[0];
    const sortedDates = progress.map((p) => p.date).sort().reverse();

    for (let i = 0; i < sortedDates.length; i++) {
      const expectedDate = new Date();
      expectedDate.setDate(expectedDate.getDate() - i);
      const expected = expectedDate.toISOString().split('T')[0];
      if (sortedDates[i] === expected) {
        currentStreak++;
      } else {
        break;
      }
    }

    return NextResponse.json({ progress, currentStreak });
  } catch (error) {
    console.error('Get progress error:', error);
    return NextResponse.json({ error: 'Failed to fetch progress' }, { status: 500 });
  }
}

export async function POST(request) {
  const { user, errorResponse } = await requireAuth(request);
  if (errorResponse) return errorResponse;

  try {
    await dbConnect();
    const data = await request.json();
    const date = data.date || new Date().toISOString().split('T')[0];

    // Upsert: update if exists for this date, otherwise create
    const progress = await Progress.findOneAndUpdate(
      { userId: user._id, date },
      {
        $set: {
          waterIntakeLiters: data.waterIntakeLiters,
          workoutCompleted: data.workoutCompleted,
          sleepHours: data.sleepHours,
          caloriesConsumed: data.caloriesConsumed,
          mealsLogged: data.mealsLogged || [],
          bodyImages: data.bodyImages || {},
          notes: data.notes || '',
        },
      },
      { upsert: true, new: true, runValidators: true }
    );

    return NextResponse.json({ progress }, { status: 201 });
  } catch (error) {
    console.error('Log progress error:', error);
    return NextResponse.json({ error: 'Failed to log progress' }, { status: 500 });
  }
}
