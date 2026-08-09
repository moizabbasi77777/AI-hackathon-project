import dbConnect from '@/lib/db';
import User from '@/models/User';
import { verifyJWT } from './verifyJWT';

/**
 * Middleware to check user role and status
 * Verifies JWT, checks role permission, and ensures user is not banned
 * 
 * @param {Request} request
 * @param {string} requiredRole - Required role ('admin' or 'user')
 * @returns {{ user: Object|null, errorResponse: Response|null }}
 */
export async function checkRole(request, requiredRole = 'user') {
  try {
    // Verify JWT first
    const decoded = verifyJWT(request);

    // Connect to DB and fetch fresh user data
    await dbConnect();
    const user = await User.findById(decoded.id).select('-password').lean();

    if (!user) {
      return {
        user: null,
        errorResponse: new Response(
          JSON.stringify({ error: 'User not found' }),
          { status: 404, headers: { 'Content-Type': 'application/json' } }
        ),
      };
    }

    // Check if user is banned
    if (user.status === 'banned') {
      return {
        user: null,
        errorResponse: new Response(
          JSON.stringify({ error: 'Account has been suspended. Contact support for assistance.' }),
          { status: 403, headers: { 'Content-Type': 'application/json' } }
        ),
      };
    }

    // Check role permission
    if (requiredRole === 'admin' && user.role !== 'admin') {
      return {
        user: null,
        errorResponse: new Response(
          JSON.stringify({ error: 'Admin access required' }),
          { status: 403, headers: { 'Content-Type': 'application/json' } }
        ),
      };
    }

    // Update last active timestamp
    User.updateOne({ _id: user._id }, { lastActive: new Date() }).catch(() => {});

    return { user, errorResponse: null };
  } catch (error) {
    return {
      user: null,
      errorResponse: new Response(
        JSON.stringify({ error: error.message || 'Authentication failed' }),
        { status: 401, headers: { 'Content-Type': 'application/json' } }
      ),
    };
  }
}

/**
 * Shorthand for requiring admin access
 */
export async function requireAdmin(request) {
  return checkRole(request, 'admin');
}

/**
 * Shorthand for requiring any authenticated user
 */
export async function requireAuth(request) {
  return checkRole(request, 'user');
}
