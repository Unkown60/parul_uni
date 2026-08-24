import { NextRequest, NextResponse } from 'next/server';
import { randomBytes } from 'crypto';
import { getRedis, SESSION_PREFIX, SESSION_TTL } from '@/lib/store';

export const dynamic = 'force-dynamic';

// Login
export async function POST(request: NextRequest) {
  const { password } = await request.json();

  if (!password || password !== process.env.CHAT_PASSWORD) {
    return NextResponse.json(
      { error: 'Invalid enrollment ID or password.' },
      { status: 401 }
    );
  }

  const token = randomBytes(32).toString('hex');
  await getRedis().set(`${SESSION_PREFIX}${token}`, '1', 'EX', SESSION_TTL);

  const response = NextResponse.json({ ok: true });
  response.cookies.set('pu_session', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: SESSION_TTL,
    path: '/',
  });

  return response;
}

// Logout (locks UI and clears session, preserves messages)
export async function DELETE(request: NextRequest) {
  const token = request.cookies.get('pu_session')?.value;
  if (token) {
    await getRedis().del(`${SESSION_PREFIX}${token}`);
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.set('pu_session', '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: 0,
    path: '/',
  });

  return response;
}
