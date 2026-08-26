import { NextRequest, NextResponse } from 'next/server';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { validateSession } from '@/lib/session';

export const dynamic = 'force-dynamic';

// Initialize the S3 client using environment variables
const s3Client = new S3Client({
  region: process.env.AWS_REGION!,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
  },
});

export async function POST(request: NextRequest) {
  // 1. Authorize the user (only logged-in chat users can upload)
  const valid = await validateSession(request);
  if (!valid) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  // 2. Parse request details
  const { filename, filetype } = await request.json();
  if (!filename || !filetype) {
    return NextResponse.json({ error: 'Filename and filetype are required' }, { status: 400 });
  }

  // 3. Generate a unique key for the file in S3 to prevent naming conflicts
  const fileKey = `uploads/${Date.now()}-${filename}`;

  // 4. Create the command to write the object
  const command = new PutObjectCommand({
    Bucket: process.env.AWS_S3_BUCKET_NAME!,
    Key: fileKey,
    ContentType: filetype,
  });

  try {
    // 5. Generate the temporary upload URL (expires in 60 seconds)
    const uploadUrl = await getSignedUrl(s3Client, command, { expiresIn: 60 });
    
    // The public URL where the image can be read after uploading
    const fileUrl = `https://${process.env.AWS_S3_BUCKET_NAME}.s3.${process.env.AWS_REGION}.amazonaws.com/${fileKey}`;

    return NextResponse.json({ uploadUrl, fileUrl, fileKey });
  } catch (error) {
    console.error('S3 signing error:', error);
    return NextResponse.json({ error: 'Failed to generate upload URL' }, { status: 500 });
  }
}