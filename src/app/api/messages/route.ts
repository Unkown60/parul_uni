import { NextRequest, NextResponse } from 'next/server';
import { getRedis, NOTICES_KEY } from '@/lib/store';
import { validateSession } from '@/lib/session';

export const dynamic = 'force-dynamic';

export interface Notice {
  sender: string;
  text: string;
  ts: number;
}

export async function GET(request: NextRequest) {
  const valid = await validateSession(request);
  if (!valid) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const raw = await getRedis().get(NOTICES_KEY);
  const notices: Notice[] = raw ? JSON.parse(raw) : [];
  return NextResponse.json({ data: notices });
}

export async function POST(request: NextRequest) {
  const valid = await validateSession(request);
  if (!valid) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Bad request' }, { status: 400 });
  }

  // Handle beacon wipe (pagehide fallback): POST with { _wipe: true }
  if (body._wipe) {
    await getRedis().del(NOTICES_KEY);
    return NextResponse.json({ ok: true });
  }

  const { sender, text } = body as { sender: string; text: string };
  if (!sender || !text) {
    return NextResponse.json({ error: 'Bad request' }, { status: 400 });
  }

  const redis = getRedis();
  const raw = await redis.get(NOTICES_KEY);
  const notices: Notice[] = raw ? JSON.parse(raw) : [];
  const newNotice: Notice = { sender, text: text as string, ts: Date.now() };
  notices.push(newNotice);
  await redis.set(NOTICES_KEY, JSON.stringify(notices));

  return NextResponse.json({ data: notices });
}

export async function DELETE(request: NextRequest) {
  const valid = await validateSession(request);
  if (!valid) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  await getRedis().del(NOTICES_KEY);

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
