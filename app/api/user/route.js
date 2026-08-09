import { NextResponse } from 'next/server';
import dbConnect from '@/lib/db';
import User from '@/models/User';
import { requireAuth } from '@/middleware/checkRole';

export async function GET(request) {
  const { user, errorResponse } = await requireAuth(request);
  if (errorResponse) return errorResponse;

  return NextResponse.json({ user });
}

export async function PUT(request) {
  const { user, errorResponse } = await requireAuth(request);
  if (errorResponse) return errorResponse;

  try {
    await dbConnect();
    const updates = await request.json();

    // Only allow updating profile fields
    const allowedUpdates = {};
    if (updates.name) allowedUpdates.name = updates.name;
    if (updates.profile) {
      allowedUpdates.profile = {
        ...user.profile,
        ...updates.profile,
      };
    }

    const updatedUser = await User.findByIdAndUpdate(
      user._id,
      { $set: allowedUpdates },
      { new: true, runValidators: true }
    ).select('-password').lean();

    return NextResponse.json({ user: updatedUser });
  } catch (error) {
    console.error('Update user error:', error);
    return NextResponse.json({ error: 'Failed to update profile' }, { status: 500 });
  }
}
