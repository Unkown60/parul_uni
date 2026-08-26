import { NextRequest, NextResponse } from 'next/server';
import { S3Client, DeleteObjectsCommand } from '@aws-sdk/client-s3';
import { getRedis, NOTICES_KEY } from '@/lib/store';
import { validateSession } from '@/lib/session';

export const dynamic = 'force-dynamic';

const s3Client = new S3Client({
  region: process.env.AWS_REGION!,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
  },
});

export interface Notice {
  sender: string;
  text?: string;
  image?: string;    // Public S3 image URL
  imageKey?: string; // S3 file key (needed to delete it later)
  ts: number;
}

/* ── GET /api/messages ─────────────────────────────────────────────────────── */
export async function GET(request: NextRequest) {
  const valid = await validateSession(request);
  if (!valid) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const redis = getRedis();
  const raw = await redis.get(NOTICES_KEY);
  const notices: Notice[] = raw ? JSON.parse(raw) : [];

  return NextResponse.json({ data: notices });
}

/* ── POST /api/messages ────────────────────────────────────────────────────── */
export async function POST(request: NextRequest) {
  const valid = await validateSession(request);
  if (!valid) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await request.json();
  const { sender, text, image, imageKey } = body;

  if (!sender || (!text && !image)) {
    return NextResponse.json({ error: 'sender and text or image are required' }, { status: 400 });
  }

  const redis = getRedis();
  const raw = await redis.get(NOTICES_KEY);
  const notices: Notice[] = raw ? JSON.parse(raw) : [];

  const newNotice: Notice = {
    sender,
    ...(text ? { text } : {}),
    ...(image ? { image } : {}),
    ...(imageKey ? { imageKey } : {}),
    ts: Date.now(),
  };

  notices.push(newNotice);

  // Keep only the last 100 messages
  const trimmed = notices.slice(-100);
  await redis.set(NOTICES_KEY, JSON.stringify(trimmed));

  return NextResponse.json({ data: trimmed });
}

/* ── DELETE /api/messages ──────────────────────────────────────────────────── */
export async function DELETE(request: NextRequest) {
  const valid = await validateSession(request);
  if (!valid) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const redis = getRedis();
  const raw = await redis.get(NOTICES_KEY);
  const notices: Notice[] = raw ? JSON.parse(raw) : [];

  // Collect all S3 image keys to delete
  const keysToDelete = notices
    .filter((n) => n.imageKey)
    .map((n) => ({ Key: n.imageKey as string }));

  // 1. Delete all images from S3
  if (keysToDelete.length > 0) {
    try {
      await s3Client.send(
        new DeleteObjectsCommand({
          Bucket: process.env.AWS_S3_BUCKET_NAME!,
          Delete: { Objects: keysToDelete },
        })
      );
    } catch (e) {
      console.error('Failed to wipe S3 bucket files:', e);
    }
  }

  // 2. Wipe Redis
  await redis.del(NOTICES_KEY);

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