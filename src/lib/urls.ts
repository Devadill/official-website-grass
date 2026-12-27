const MEDIA_RE = /^\/media\/[a-f0-9-]{36}\.webp$/;

export function appOrigin(configuredOrigin: string | undefined, host: string | null, forwardedProto: string | null, production: boolean): string {
  if (configuredOrigin) {
    const url = new URL(configuredOrigin);
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) {
      throw new Error('APP_URL harus berupa origin HTTP(S) tanpa kredensial.');
    }
    return url.origin;
  }

  if (!host || /[,\s]/.test(host)) return '';
  const protocol = forwardedProto === 'http' || forwardedProto === 'https'
    ? forwardedProto
    : production ? 'https' : 'http';
  try {
    const url = new URL(`${protocol}://${host}`);
    if (
      !['http:', 'https:'].includes(url.protocol)
      || url.username
      || url.password
      || url.pathname !== '/'
      || url.search
      || url.hash
      || url.host.toLowerCase() !== host.trim().toLowerCase()
    ) return '';
    return url.origin;
  } catch {
    return '';
  }
}

export function safeImageSrc(src: string | null | undefined): string | null {
  if (!src) return null;
  if (MEDIA_RE.test(src)) return src;
  try {
    const url = new URL(src);
    if (url.protocol === 'https:') return url.href;
  } catch {
    return null;
  }
  return null;
}

export function safeLink(href: string | null | undefined): string | null {
  if (!href) return null;
  try {
    const url = new URL(href);
    if (['http:', 'https:', 'mailto:'].includes(url.protocol)) return url.href;
  } catch {
    return null;
  }
  return null;
}

