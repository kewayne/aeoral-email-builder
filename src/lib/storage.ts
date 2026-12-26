import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import type { ValidatedImage } from './security';

const ASSETS_DIR = path.join(process.cwd(), 'public', 'assets');

let r2Client: S3Client | null = null;

function getR2Client(): S3Client | null {
  const accountId = process.env.R2_ACCOUNT_ID;
  const accessKeyId = process.env.R2_ACCESS_KEY_ID;
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;
  if (!accountId || !accessKeyId || !secretAccessKey) return null;

  if (!r2Client) {
    r2Client = new S3Client({
      region: 'auto',
      endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
      credentials: { accessKeyId, secretAccessKey },
    });
  }
  return r2Client;
}

export async function storeImageAsset(
  buf: Buffer,
  img: ValidatedImage,
  fallbackOrigin: string
): Promise<{ url: string; storage: 'r2' | 'local' }> {
  const hash = crypto.createHash('sha256').update(buf).digest('hex').slice(0, 24);
  const key = `email-assets/${hash}${img.ext}`;

  const client = getR2Client();
  const bucket = process.env.R2_BUCKET || 'aeoral-email-cdn';
  const publicUrl = (process.env.R2_PUBLIC_URL || 'https://cdn.editor.aeoral.com').replace(
    /\/$/,
    ''
  );

  if (client) {
    await client.send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: key,
        Body: buf,
        ContentType: img.mime,
        CacheControl: 'public, max-age=31536000, immutable',
      })
    );
    return { url: `${publicUrl}/${key}`, storage: 'r2' };
  }

  const filename = `${hash}${img.ext}`;
  await fs.mkdir(ASSETS_DIR, { recursive: true });
  await fs.writeFile(path.join(ASSETS_DIR, filename), buf);
  return { url: `${fallbackOrigin}/assets/${filename}`, storage: 'local' };
}
