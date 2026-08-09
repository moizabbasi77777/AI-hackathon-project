import { NextResponse } from 'next/server';
import dbConnect from '@/lib/db';
import { AdminLog, SystemLog } from '@/models/Log';
import { requireAdmin } from '@/middleware/checkRole';

export async function GET(request) {
  const { user, errorResponse } = await requireAdmin(request);
  if (errorResponse) return errorResponse;

  try {
    await dbConnect();
    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type') || 'all'; // 'admin', 'system', 'all'
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '50');

    let logs = [];
    let total = 0;

    if (type === 'admin' || type === 'all') {
      const adminLogs = await AdminLog.find()
        .populate('adminId', 'name email')
        .populate('targetUserId', 'name email')
        .sort({ createdAt: -1 })
        .skip(type === 'all' ? 0 : (page - 1) * limit)
        .limit(type === 'all' ? Math.floor(limit / 2) : limit)
        .lean();

      logs = logs.concat(adminLogs.map((l) => ({ ...l, logType: 'admin' })));
    }

    if (type === 'system' || type === 'all') {
      const systemLogs = await SystemLog.find()
        .sort({ createdAt: -1 })
        .skip(type === 'all' ? 0 : (page - 1) * limit)
        .limit(type === 'all' ? Math.floor(limit / 2) : limit)
        .lean();

      logs = logs.concat(systemLogs.map((l) => ({ ...l, logType: 'system' })));
    }

    // Sort combined logs by date
    logs.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    if (type === 'admin') {
      total = await AdminLog.countDocuments();
    } else if (type === 'system') {
      total = await SystemLog.countDocuments();
    } else {
      const [adminTotal, systemTotal] = await Promise.all([
        AdminLog.countDocuments(),
        SystemLog.countDocuments(),
      ]);
      total = adminTotal + systemTotal;
    }

    // API usage stats
    const now = new Date();
    const monthAgo = new Date(now - 30 * 24 * 60 * 60 * 1000);
    const apiUsage = await SystemLog.aggregate([
      { $match: { type: 'api_call', createdAt: { $gte: monthAgo } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    return NextResponse.json({
      logs,
      apiUsage,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    console.error('Admin logs error:', error);
    return NextResponse.json({ error: 'Failed to fetch logs' }, { status: 500 });
  }
}
