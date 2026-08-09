import { NextResponse } from 'next/server';
import dbConnect from '@/lib/db';
import User from '@/models/User';
import { AdminLog } from '@/models/Log';
import { requireAdmin } from '@/middleware/checkRole';

export async function GET(request) {
  const { user, errorResponse } = await requireAdmin(request);
  if (errorResponse) return errorResponse;

  try {
    await dbConnect();
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');
    const search = searchParams.get('search') || '';
    const status = searchParams.get('status') || '';
    const role = searchParams.get('role') || '';

    const filter = {};
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
      ];
    }
    if (status) filter.status = status;
    if (role) filter.role = role;

    const [users, total] = await Promise.all([
      User.find(filter)
        .select('-password')
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      User.countDocuments(filter),
    ]);

    return NextResponse.json({
      users,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error('Admin users error:', error);
    return NextResponse.json({ error: 'Failed to fetch users' }, { status: 500 });
  }
}

export async function PATCH(request) {
  const { user: admin, errorResponse } = await requireAdmin(request);
  if (errorResponse) return errorResponse;

  try {
    await dbConnect();
    const { userId, action } = await request.json();

    if (!userId || !['ban', 'unban'].includes(action)) {
      return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
    }

    const targetUser = await User.findById(userId);
    if (!targetUser) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    if (targetUser.role === 'admin') {
      return NextResponse.json({ error: 'Cannot modify admin accounts' }, { status: 403 });
    }

    targetUser.status = action === 'ban' ? 'banned' : 'active';
    await targetUser.save();

    // Log admin action
    await AdminLog.create({
      adminId: admin._id,
      action: action === 'ban' ? 'ban_user' : 'unban_user',
      targetUserId: userId,
      details: { userName: targetUser.name, userEmail: targetUser.email },
    });

    return NextResponse.json({
      user: {
        id: targetUser._id,
        name: targetUser.name,
        email: targetUser.email,
        status: targetUser.status,
      },
    });
  } catch (error) {
    console.error('Admin user action error:', error);
    return NextResponse.json({ error: 'Action failed' }, { status: 500 });
  }
}
