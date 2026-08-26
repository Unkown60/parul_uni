import { NextRequest, NextResponse } from 'next/server';
import { S3Client, GetObjectCommand } from '@aws-sdk/client-s3';
import { validateSession } from '@/lib/session';

export const dynamic = 'force-dynamic';

const s3Client = new S3Client({
  region: process.env.AWS_REGION!,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
  },
});

// GET /api/image?key=uploads/1234-photo.png
// Proxies the image from S3 through the server so the browser
// never needs direct access to the bucket.
export async function GET(request: NextRequest) {
  const valid = await validateSession(request);
  if (!valid) {
    return new NextResponse('Unauthorized', { status: 401 });
  }

  const key = request.nextUrl.searchParams.get('key');
  if (!key || !key.startsWith('uploads/')) {
    return new NextResponse('Bad request', { status: 400 });
  }

  try {
    const command = new GetObjectCommand({
      Bucket: process.env.AWS_S3_BUCKET_NAME!,
      Key: key,
    });

    const response = await s3Client.send(command);
    const body = response.Body;

    if (!body) {
      return new NextResponse('Not found', { status: 404 });
    }

    // Stream the S3 response body directly to the browser
    const bytes = await body.transformToByteArray();

    return new NextResponse(bytes, {
      status: 200,
      headers: {
        'Content-Type': response.ContentType || 'image/png',
        'Content-Length': String(response.ContentLength || bytes.length),
        'Cache-Control': 'private, max-age=3600',
      },
    });
  } catch (error: unknown) {
    console.error('Image proxy error:', error);
    const msg = error instanceof Error ? error.message : 'Unknown error';
    return new NextResponse(msg, { status: 500 });
  }
}
