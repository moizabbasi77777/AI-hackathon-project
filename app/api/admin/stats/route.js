import { NextResponse } from 'next/server';
import dbConnect from '@/lib/db';
import User from '@/models/User';
import Plan from '@/models/Plan';
import Progress from '@/models/Progress';
import { ChatLog, SystemLog } from '@/models/Log';
import { requireAdmin } from '@/middleware/checkRole';

export async function GET(request) {
  const { user, errorResponse } = await requireAdmin(request);
  if (errorResponse) return errorResponse;

  try {
    await dbConnect();

    const now = new Date();
    const oneDayAgo = new Date(now - 24 * 60 * 60 * 1000);
    const oneWeekAgo = new Date(now - 7 * 24 * 60 * 60 * 1000);
    const oneMonthAgo = new Date(now - 30 * 24 * 60 * 60 * 1000);

    const [
      totalUsers,
      activeUsersDay,
      activeUsersWeek,
      totalPlans,
      totalProgressEntries,
      chatMessagesToday,
      recentSignups,
      apiCalls,
      errors,
    ] = await Promise.all([
      User.countDocuments({ role: 'user' }),
      User.countDocuments({ role: 'user', lastActive: { $gte: oneDayAgo } }),
      User.countDocuments({ role: 'user', lastActive: { $gte: oneWeekAgo } }),
      Plan.countDocuments(),
      Progress.countDocuments(),
      ChatLog.countDocuments({ createdAt: { $gte: oneDayAgo } }),
      User.countDocuments({ createdAt: { $gte: oneWeekAgo } }),
      SystemLog.countDocuments({ type: 'api_call', createdAt: { $gte: oneMonthAgo } }),
      SystemLog.countDocuments({ type: 'error', createdAt: { $gte: oneWeekAgo } }),
    ]);

    // User growth over last 30 days
    const userGrowth = await User.aggregate([
      { $match: { createdAt: { $gte: oneMonthAgo } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    // Plan type distribution
    const planDistribution = await Plan.aggregate([
      { $group: { _id: '$type', count: { $sum: 1 } } },
    ]);

    // Users with completed onboarding
    const onboardedUsers = await User.countDocuments({ 'profile.onboardingCompleted': true });

    return NextResponse.json({
      overview: {
        totalUsers,
        dailyActiveUsers: activeUsersDay,
        weeklyActiveUsers: activeUsersWeek,
        recentSignups,
        totalPlans,
        totalProgressEntries,
        chatMessagesToday,
        apiCallsThisMonth: apiCalls,
        errorsThisWeek: errors,
        onboardingRate: totalUsers > 0 ? Math.round((onboardedUsers / totalUsers) * 100) : 0,
      },
      userGrowth,
      planDistribution,
    });
  } catch (error) {
    console.error('Admin stats error:', error);
    return NextResponse.json({ error: 'Failed to fetch stats' }, { status: 500 });
  }
}
