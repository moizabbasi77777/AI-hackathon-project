import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET;

/**
 * Verify JWT token from request headers
 * @param {Request} request - Next.js request object
 * @returns {Object} Decoded user payload { id, email, role }
 * @throws {Error} If token is missing or invalid
 */
export function verifyJWT(request) {
  const authHeader = request.headers.get('authorization');

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new Error('No token provided');
  }

  const token = authHeader.split(' ')[1];

  if (!JWT_SECRET) {
    throw new Error('JWT_SECRET not configured');
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    return decoded;
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      throw new Error('Token expired');
    }
    throw new Error('Invalid token');
  }
}

/**
 * Generate a JWT token for a user
 * @param {Object} user - User object with _id, email, role
 * @returns {string} JWT token
 */
export function generateToken(user) {
  if (!JWT_SECRET) {
    throw new Error('JWT_SECRET not configured');
  }

  return jwt.sign(
    {
      id: user._id.toString(),
      email: user.email,
      role: user.role,
    },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
}

/**
 * Helper to authenticate a request and return user or error response
 * @param {Request} request
 * @returns {{ user: Object|null, errorResponse: Response|null }}
 */
export function authenticateRequest(request) {
  try {
    const user = verifyJWT(request);
    return { user, errorResponse: null };
  } catch (error) {
    const status = error.message === 'Token expired' ? 401 : 403;
    return {
      user: null,
      errorResponse: new Response(
        JSON.stringify({ error: error.message }),
        { status, headers: { 'Content-Type': 'application/json' } }
      ),
    };
  }
}
