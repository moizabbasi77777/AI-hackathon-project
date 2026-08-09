import { NextResponse } from 'next/server';
import { requireAuth } from '@/middleware/checkRole';

export async function GET(request) {
  const { user, errorResponse } = await requireAuth(request);
  if (errorResponse) return errorResponse;

  return NextResponse.json({ user });
}
