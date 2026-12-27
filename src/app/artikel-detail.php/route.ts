import { NextRequest, NextResponse } from 'next/server';

export function GET(request: NextRequest) {
  const slug = request.nextUrl.searchParams.get('slug');
  if (!slug || !/^[a-z0-9-]{3,255}$/.test(slug)) {
    return new NextResponse(null, { status: 404 });
  }

  return new NextResponse(null, {
    status: 308,
    headers: { Location: `/artikel/${slug}` },
  });
}
