import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { verifyTurnstileToken } from '@/lib/turnstile';

const originalSecret = process.env.TURNSTILE_SECRET;
const originalHostnames = process.env.TURNSTILE_HOSTNAMES;

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function successfulFetch(result: Record<string, unknown> = {
  success: true,
  action: 'login',
  hostname: 'pmr.example',
}): ReturnType<typeof vi.fn> {
  return vi.fn().mockResolvedValue(jsonResponse(result));
}

beforeEach(() => {
  process.env.TURNSTILE_SECRET = 'test-secret';
  process.env.TURNSTILE_HOSTNAMES = 'pmr.example, localhost,127.0.0.1';
});

afterEach(() => {
  vi.unstubAllGlobals();
  if (originalSecret === undefined) delete process.env.TURNSTILE_SECRET;
  else process.env.TURNSTILE_SECRET = originalSecret;
  if (originalHostnames === undefined) delete process.env.TURNSTILE_HOSTNAMES;
  else process.env.TURNSTILE_HOSTNAMES = originalHostnames;
});

describe('verifyTurnstileToken', () => {
  it('fails closed when token, secret, action, or allowed hostnames are missing', async () => {
    await expect(verifyTurnstileToken('', '203.0.113.7', 'login')).resolves.toBe(false);
    await expect(verifyTurnstileToken('x'.repeat(2049), '203.0.113.7', 'login')).resolves.toBe(false);
    await expect(verifyTurnstileToken({}, '203.0.113.7', 'login')).resolves.toBe(false);

    delete process.env.TURNSTILE_SECRET;
    await expect(verifyTurnstileToken('token', '203.0.113.7', 'login')).resolves.toBe(false);

    process.env.TURNSTILE_SECRET = 'test-secret';
    process.env.TURNSTILE_HOSTNAMES = '   ';
    await expect(verifyTurnstileToken('token', '203.0.113.7', 'login')).resolves.toBe(false);

    process.env.TURNSTILE_HOSTNAMES = 'pmr.example';
    await expect(verifyTurnstileToken('token', '203.0.113.7', '')).resolves.toBe(false);
  });

  it('accepts only a successful verification for the expected action and an allowed hostname', async () => {
    const fetchMock = successfulFetch({ success: true, action: 'login', hostname: 'PMR.example' });
    vi.stubGlobal('fetch', fetchMock);

    await expect(verifyTurnstileToken('valid-token', '203.0.113.7', 'login')).resolves.toBe(true);
    expect(fetchMock).toHaveBeenCalledOnce();

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('https://challenges.cloudflare.com/turnstile/v0/siteverify');
    expect(init.method).toBe('POST');
    expect(init.headers).toEqual({ 'Content-Type': 'application/x-www-form-urlencoded' });
    const body = new URLSearchParams(init.body as string);
    expect(body.get('secret')).toBe('test-secret');
    expect(body.get('response')).toBe('valid-token');
    expect(body.get('remoteip')).toBe('203.0.113.7');
    expect(init.signal).toBeInstanceOf(AbortSignal);
  });

  it('omits remoteip when the client IP is unknown', async () => {
    const fetchMock = successfulFetch();
    vi.stubGlobal('fetch', fetchMock);

    await expect(verifyTurnstileToken('valid-token', 'unknown', 'login')).resolves.toBe(true);
    const init = fetchMock.mock.calls[0]?.[1] as RequestInit;
    expect(new URLSearchParams(init.body as string).has('remoteip')).toBe(false);
  });

  it('rejects failed, mismatched action, mismatched hostname, and non-OK responses', async () => {
    vi.stubGlobal('fetch', successfulFetch({ success: false, action: 'login', hostname: 'pmr.example' }));
    await expect(verifyTurnstileToken('token', '203.0.113.7', 'login')).resolves.toBe(false);

    vi.stubGlobal('fetch', successfulFetch({ success: true, action: 'signup', hostname: 'pmr.example' }));
    await expect(verifyTurnstileToken('token', '203.0.113.7', 'login')).resolves.toBe(false);

    vi.stubGlobal('fetch', successfulFetch({ success: true, action: 'login', hostname: 'evil.example' }));
    await expect(verifyTurnstileToken('token', '203.0.113.7', 'login')).resolves.toBe(false);

    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse({}, 500)));
    await expect(verifyTurnstileToken('token', '203.0.113.7', 'login')).resolves.toBe(false);
  });

  it('rejects network errors and incomplete responses', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('network')));
    await expect(verifyTurnstileToken('token', '203.0.113.7', 'login')).resolves.toBe(false);

    vi.stubGlobal('fetch', successfulFetch({ success: true }));
    await expect(verifyTurnstileToken('token', '203.0.113.7', 'login')).resolves.toBe(false);
  });
});
