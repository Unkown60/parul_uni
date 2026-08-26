import { NextRequest, NextResponse } from 'next/server';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { validateSession } from '@/lib/session';

export const dynamic = 'force-dynamic';

const s3Client = new S3Client({
  region: process.env.AWS_REGION!,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
  },
  requestChecksumCalculation: 'WHEN_REQUIRED',
  responseChecksumValidation: 'WHEN_REQUIRED',
});

export async function POST(request: NextRequest) {
  // 1. Auth check
  const valid = await validateSession(request);
  if (!valid) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  // 2. Parse body
  const { filename, filetype } = await request.json();
  if (!filename || !filetype) {
    return NextResponse.json({ error: 'filename and filetype required' }, { status: 400 });
  }

  // 3. Build a unique S3 key
  const safe = filename.replace(/[^a-zA-Z0-9.\-_]/g, '_');
  const fileKey = `uploads/${Date.now()}-${safe}`;

  try {
    // 4. Presigned PUT URL — browser uploads the file directly to S3
    const putCommand = new PutObjectCommand({
      Bucket: process.env.AWS_S3_BUCKET_NAME!,
      Key: fileKey,
      ContentType: filetype,
    });
    const uploadUrl = await getSignedUrl(s3Client, putCommand, { expiresIn: 120 });

    // 5. The "view" URL points to our own image proxy, NOT directly to S3.
    //    This avoids all CORS / presigned-GET / bucket-policy issues.
    const fileUrl = `/api/image?key=${encodeURIComponent(fileKey)}`;

    return NextResponse.json({ uploadUrl, fileUrl, fileKey });
  } catch (error) {
    console.error('S3 signing error:', error);
    return NextResponse.json({ error: 'Failed to generate upload URL' }, { status: 500 });
  }
}