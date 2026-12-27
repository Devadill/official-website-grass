import { makeUploadThumbnail, readUpload } from '@/lib/uploads';

const FILE_RE = /^[a-f0-9-]{36}\.webp$/;

export async function GET(request: Request, { params }: { params: Promise<{ filename: string }> }) {
  const { filename } = await params;
  if (!FILE_RE.test(filename)) return new Response('Not found', { status: 404 });
  try {
    const original = await readUpload(filename);
    const data = new URL(request.url).searchParams.get('size') === 'thumb'
      ? await makeUploadThumbnail(original)
      : original;
    return new Response(new Uint8Array(data), {
      headers: {
        'Content-Type': 'image/webp',
        'Cache-Control': 'public, max-age=31536000, immutable',
        'X-Content-Type-Options': 'nosniff',
        'Content-Security-Policy': "default-src 'none'; sandbox",
      },
    });
  } catch {
    return new Response('Not found', { status: 404 });
  }
}
