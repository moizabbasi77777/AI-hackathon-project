import { NextResponse } from 'next/server';
import dbConnect from '@/lib/db';
import Plan from '@/models/Plan';
import User from '@/models/User';
import { AdminLog } from '@/models/Log';
import { requireAdmin } from '@/middleware/checkRole';

export async function GET(request) {
  const { user, errorResponse } = await requireAdmin(request);
  if (errorResponse) return errorResponse;

  try {
    await dbConnect();
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');
    const type = searchParams.get('type');
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');

    const filter = {};
    if (userId) filter.userId = userId;
    if (type) filter.type = type;

    const [plans, total] = await Promise.all([
      Plan.find(filter)
        .populate('userId', 'name email')
        .sort({ updatedAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Plan.countDocuments(filter),
    ]);

    return NextResponse.json({
      plans,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    console.error('Admin plans error:', error);
    return NextResponse.json({ error: 'Failed to fetch plans' }, { status: 500 });
  }
}

export async function PUT(request) {
  const { user: admin, errorResponse } = await requireAdmin(request);
  if (errorResponse) return errorResponse;

  try {
    await dbConnect();
    const { planId, content, adminNotes } = await request.json();

    if (!planId) {
      return NextResponse.json({ error: 'Plan ID required' }, { status: 400 });
    }

    const plan = await Plan.findById(planId);
    if (!plan) {
      return NextResponse.json({ error: 'Plan not found' }, { status: 404 });
    }

    if (content) plan.content = content;
    if (adminNotes !== undefined) plan.adminNotes = adminNotes;
    plan.isOverriddenByAdmin = true;
    plan.updatedAt = new Date();
    await plan.save();

    // Log admin action
    await AdminLog.create({
      adminId: admin._id,
      action: 'override_plan',
      targetUserId: plan.userId,
      details: { planId, planType: plan.type },
    });

    return NextResponse.json({ plan });
  } catch (error) {
    console.error('Admin plan override error:', error);
    return NextResponse.json({ error: 'Plan override failed' }, { status: 500 });
  }
}
