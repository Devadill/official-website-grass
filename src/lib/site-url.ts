export function getSiteBaseUrl(value = process.env.NEXT_PUBLIC_SITE_URL, production = process.env.NODE_ENV === 'production'): string {
  const configured = value?.trim();
  if (!configured) {
    if (production) throw new Error('NEXT_PUBLIC_SITE_URL wajib diatur di production.');
    return 'http://localhost:3000';
  }

  let url: URL;
  try {
    url = new URL(configured);
  } catch {
    throw new Error('NEXT_PUBLIC_SITE_URL harus berupa URL absolut yang valid.');
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') {
    throw new Error('NEXT_PUBLIC_SITE_URL hanya boleh menggunakan HTTP atau HTTPS.');
  }
  return url.origin;
}
