import { NextResponse } from 'next/server';
import { z } from 'zod';
import { recordPageView } from '@/lib/tracking';

const requestSchema = z.object({
  path: z.string().max(255).regex(/^\/(?!\/)[^?#]*$/),
});

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Permintaan tidak valid.' }, { status: 400 });
  }
  const parsed = requestSchema.safeParse(body);
  if (!parsed.success || parsed.data.path.startsWith('/admin') || parsed.data.path.startsWith('/media')) {
    return NextResponse.json({ error: 'Path halaman tidak valid.' }, { status: 400 });
  }

  await recordPageView(parsed.data.path);
  return new Response(null, { status: 204 });
}
