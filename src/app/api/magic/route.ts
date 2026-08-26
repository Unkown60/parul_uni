import { NextRequest, NextResponse } from 'next/server';
import { randomBytes } from 'crypto';
import { getRedis, SESSION_PREFIX, SESSION_TTL } from '@/lib/store';

export const dynamic = 'force-dynamic';

// Auto-login: visiting /api/magic instantly logs you in and redirects to app
export async function GET(request: NextRequest) {
  const sessionToken = randomBytes(32).toString('hex');
  await getRedis().set(`${SESSION_PREFIX}${sessionToken}`, '1', 'EX', SESSION_TTL);

  const response = NextResponse.redirect(new URL('/', request.url));
  response.cookies.set('pu_session', sessionToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: SESSION_TTL,
    path: '/',
  });

  return response;
}
