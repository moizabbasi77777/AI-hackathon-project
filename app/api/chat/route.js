import { NextResponse } from 'next/server';
import dbConnect from '@/lib/db';
import Plan from '@/models/Plan';
import Progress from '@/models/Progress';
import { ChatLog } from '@/models/Log';
import { chatWithContext } from '@/lib/gemini';
import { requireAuth } from '@/middleware/checkRole';

export async function POST(request) {
  const { user, errorResponse } = await requireAuth(request);
  if (errorResponse) return errorResponse;

  try {
    await dbConnect();
    const { message } = await request.json();

    if (!message || !message.trim()) {
      return NextResponse.json({ error: 'Message is required' }, { status: 400 });
    }

    // Gather RAG context
    const [dietPlan, workoutPlan, recentProgress] = await Promise.all([
      Plan.findOne({ userId: user._id, type: 'diet' }).lean(),
      Plan.findOne({ userId: user._id, type: 'workout' }).lean(),
      Progress.find({ userId: user._id })
        .sort({ date: -1 })
        .limit(7)
        .lean(),
    ]);

    const context = {
      userName: user.name,
      profile: user.profile,
      currentDietPlan: dietPlan?.content || null,
      currentWorkoutPlan: workoutPlan?.content || null,
      recentProgress: recentProgress.map((p) => ({
        date: p.date,
        water: p.waterIntakeLiters,
        workout: p.workoutCompleted,
        sleep: p.sleepHours,
        calories: p.caloriesConsumed,
      })),
    };

    // Log user message
    await ChatLog.create({
      userId: user._id,
      role: 'user',
      message,
      contextUsed: null,
    });

    // Call AI
    const aiResponse = await chatWithContext(message, context);

    // Log AI response
    await ChatLog.create({
      userId: user._id,
      role: 'assistant',
      message: aiResponse,
      contextUsed: { hadDietPlan: !!dietPlan, hadWorkoutPlan: !!workoutPlan, progressDays: recentProgress.length },
    });

    return NextResponse.json({
      response: aiResponse,
      contextSummary: {
        hasDietPlan: !!dietPlan,
        hasWorkoutPlan: !!workoutPlan,
        progressDays: recentProgress.length,
      },
    });
  } catch (error) {
    console.error('Chat error:', error);
    return NextResponse.json({ error: 'Chat failed' }, { status: 500 });
  }
}

// Get chat history
export async function GET(request) {
  const { user, errorResponse } = await requireAuth(request);
  if (errorResponse) return errorResponse;

  try {
    await dbConnect();
    const { searchParams } = new URL(request.url);
    const limit = parseInt(searchParams.get('limit') || '50');

    const messages = await ChatLog.find({ userId: user._id })
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();

    return NextResponse.json({ messages: messages.reverse() });
  } catch (error) {
    console.error('Get chat history error:', error);
    return NextResponse.json({ error: 'Failed to fetch chat history' }, { status: 500 });
  }
}
