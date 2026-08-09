import { NextResponse } from 'next/server';
import dbConnect from '@/lib/db';
import Progress from '@/models/Progress';
import { ChatLog, AdminLog } from '@/models/Log';
import { requireAdmin } from '@/middleware/checkRole';

export async function GET(request) {
  const { user, errorResponse } = await requireAdmin(request);
  if (errorResponse) return errorResponse;

  try {
    await dbConnect();
    const { searchParams } = new URL(request.url);
    const contentType = searchParams.get('type') || 'images'; // 'images' or 'chat'
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');
    const flaggedOnly = searchParams.get('flagged') === 'true';

    if (contentType === 'images') {
      const filter = {};
      if (flaggedOnly) filter.flaggedForReview = true;
      else {
        filter.$or = [
          { 'bodyImages.front': { $ne: '' } },
          { 'bodyImages.back': { $ne: '' } },
          { 'bodyImages.left': { $ne: '' } },
          { 'bodyImages.right': { $ne: '' } },
        ];
      }

      const [entries, total] = await Promise.all([
        Progress.find(filter)
          .populate('userId', 'name email')
          .sort({ createdAt: -1 })
          .skip((page - 1) * limit)
          .limit(limit)
          .lean(),
        Progress.countDocuments(filter),
      ]);

      return NextResponse.json({
        entries,
        pagination: { page, limit, total, pages: Math.ceil(total / limit) },
      });
    }

    // Chat moderation
    const chatFilter = {};
    if (flaggedOnly) chatFilter.flagged = true;

    const [messages, total] = await Promise.all([
      ChatLog.find(chatFilter)
        .populate('userId', 'name email')
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      ChatLog.countDocuments(chatFilter),
    ]);

    return NextResponse.json({
      messages,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    console.error('Admin moderation error:', error);
    return NextResponse.json({ error: 'Failed to fetch moderation data' }, { status: 500 });
  }
}

export async function PATCH(request) {
  const { user: admin, errorResponse } = await requireAdmin(request);
  if (errorResponse) return errorResponse;

  try {
    await dbConnect();
    const { action, targetId, targetType } = await request.json();

    if (targetType === 'image') {
      const progress = await Progress.findById(targetId);
      if (!progress) {
        return NextResponse.json({ error: 'Entry not found' }, { status: 404 });
      }

      if (action === 'flag') {
        progress.flaggedForReview = true;
      } else if (action === 'unflag') {
        progress.flaggedForReview = false;
      } else if (action === 'delete_images') {
        progress.bodyImages = { front: '', back: '', left: '', right: '' };
        progress.flaggedForReview = false;
      }
      await progress.save();

      await AdminLog.create({
        adminId: admin._id,
        action: action === 'delete_images' ? 'delete_image' : action === 'flag' ? 'flag_content' : 'unflag_content',
        targetUserId: progress.userId,
        details: { progressId: targetId, action },
      });
    } else if (targetType === 'chat') {
      const chatMsg = await ChatLog.findById(targetId);
      if (!chatMsg) {
        return NextResponse.json({ error: 'Message not found' }, { status: 404 });
      }

      if (action === 'flag') {
        chatMsg.flagged = true;
        chatMsg.flagReason = 'Flagged by admin';
      } else if (action === 'unflag') {
        chatMsg.flagged = false;
        chatMsg.flagReason = '';
      } else if (action === 'delete') {
        await ChatLog.findByIdAndDelete(targetId);
        await AdminLog.create({
          adminId: admin._id,
          action: 'delete_message',
          targetUserId: chatMsg.userId,
          details: { messageId: targetId },
        });
        return NextResponse.json({ success: true });
      }
      await chatMsg.save();

      await AdminLog.create({
        adminId: admin._id,
        action: action === 'flag' ? 'flag_content' : 'unflag_content',
        targetUserId: chatMsg.userId,
        details: { messageId: targetId, action },
      });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Admin moderation action error:', error);
    return NextResponse.json({ error: 'Moderation action failed' }, { status: 500 });
  }
}
