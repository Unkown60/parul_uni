import { NextRequest, NextResponse } from 'next/server';
import { randomBytes } from 'crypto';
import { getRedis, SESSION_PREFIX, SESSION_TTL } from '@/lib/store';

export const dynamic = 'force-dynamic';

// Magic link auto-login: /api/magic?token=<MAGIC_TOKEN>
// Set MAGIC_TOKEN in your env vars to a secret string only you know.
export async function GET(request: NextRequest) {
  const provided = request.nextUrl.searchParams.get('token');
  const secret = process.env.MAGIC_TOKEN;

  if (!secret || !provided || provided !== secret) {
    return new NextResponse('Forbidden', { status: 403 });
  }

  // Create a real session token, same as normal login
  const sessionToken = randomBytes(32).toString('hex');
  await getRedis().set(`${SESSION_PREFIX}${sessionToken}`, '1', 'EX', SESSION_TTL);

  // Redirect to the app with the session cookie set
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
