import { AwsV4Signer } from 'aws4fetch';

// Coach videos live in a private Cloudflare R2 bucket (any S3 address works; the tests use the local Supabase one).
// The browser sends and plays the file itself through short-lived signed links, so no video passes through our server.
// Server only: it reads the bucket's secret key.
function config() {
  const { VIDEO_BUCKET_URL: url, VIDEO_KEY_ID: accessKeyId, VIDEO_KEY_SECRET: secretAccessKey, VIDEO_REGION: region = 'auto' } = process.env;
  return url && accessKeyId && secretAccessKey ? { url: url.replace(/\/$/, ''), accessKeyId, secretAccessKey, region } : null;
}

/** False until the owner adds the bucket's keys: coaches then see only the YouTube link. */
export const uploadsOn = () => config() !== null;

async function signed(method: 'GET' | 'PUT' | 'DELETE', id: string, seconds: number, headers: Record<string, string> = {}): Promise<string> {
  const c = config();
  if (!c) throw new Error('Video storage is not set up');
  // allHeaders: the type and size are part of the signature, so the link takes only the file it was made for.
  const { url } = await new AwsV4Signer({
    ...c,
    url: `${c.url}/${id}.mp4?X-Amz-Expires=${seconds}`,
    method,
    headers,
    service: 's3',
    signQuery: true,
    allHeaders: true,
  }).sign();
  return url.toString();
}

export const uploadLink = (id: string, bytes: number) => signed('PUT', id, 900, { 'content-type': 'video/mp4', 'content-length': String(bytes) });
/** An hour, so a person who pauses and comes back can still play it. */
export const watchLink = (id: string) => signed('GET', id, 3600);

export async function deleteVideo(id: string): Promise<void> {
  const res = await fetch(await signed('DELETE', id, 60), { method: 'DELETE' });
  // Already gone counts as deleted.
  if (!res.ok && res.status !== 404) throw new Error(`Deleting a video failed: ${res.status}`);
}
