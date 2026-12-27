import { describe, expect, it } from 'vitest';
import { activitySchema, parseLocalDateTime } from '@/lib/validation';
import { formatDateTimeRange, toJakartaInput } from '@/lib/format';

describe('parseLocalDateTime', () => {
  it('reads datetime-local values as Asia/Jakarta (UTC+7)', () => {
    expect(parseLocalDateTime('2025-12-20T08:00')?.toISOString()).toBe('2025-12-20T01:00:00.000Z');
    expect(parseLocalDateTime('2025-12-20T23:30')?.toISOString()).toBe('2025-12-20T16:30:00.000Z');
  });

  it('rejects malformed and impossible dates', () => {
    expect(parseLocalDateTime('')).toBeNull();
    expect(parseLocalDateTime('2025-12-20')).toBeNull();
    expect(parseLocalDateTime('2025-02-31T08:00')).toBeNull();
    expect(parseLocalDateTime('2025-13-01T08:00')).toBeNull();
    expect(parseLocalDateTime('2025-12-20T24:00')).toBeNull();
  });
});

describe('activitySchema', () => {
  const base = {
    title: 'Donor Darah',
    summary: '',
    location: 'Aula',
    starts_at: '2025-12-20T08:00',
    ends_at: '',
    published: '1' as const,
    gallery_id: '',
  };

  it('accepts a valid agenda without an end time', () => {
    expect(activitySchema.safeParse(base).success).toBe(true);
  });

  it('rejects an end time before the start time', () => {
    const result = activitySchema.safeParse({ ...base, ends_at: '2025-12-20T07:00' });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.path).toEqual(['ends_at']);
  });

  it('rejects a title shorter than three characters', () => {
    expect(activitySchema.safeParse({ ...base, title: 'ab' }).success).toBe(false);
  });

  it('accepts a valid optional linked gallery ID', () => {
    expect(activitySchema.safeParse({ ...base, gallery_id: '12' }).success).toBe(true);
    expect(activitySchema.safeParse({ ...base, gallery_id: '0x' }).success).toBe(false);
  });
});

describe('formatDateTimeRange', () => {
  it('renders a same-day range in Jakarta time', () => {
    const label = formatDateTimeRange('2025-12-20T01:00:00.000Z', '2025-12-20T04:00:00.000Z');
    expect(label).toContain('20 Desember 2025');
    expect(label).toContain('08.00');
    expect(label).toContain('11.00');
    expect(label).toContain('WIB');
  });

  it('includes the end date when the range crosses days', () => {
    const label = formatDateTimeRange('2025-12-20T01:00:00.000Z', '2025-12-21T04:00:00.000Z');
    expect(label).toContain('21 Desember 2025');
  });

  it('omits the range when there is no end time', () => {
    expect(formatDateTimeRange('2025-12-20T01:00:00.000Z')).toBe('Sabtu, 20 Desember 2025 · 08.00 WIB');
  });
});

describe('toJakartaInput', () => {
  it('round-trips a stored instant back into a datetime-local value', () => {
    expect(toJakartaInput('2025-12-20T01:00:00.000Z')).toBe('2025-12-20T08:00');
    expect(toJakartaInput(null)).toBe('');
  });

  it('round-trips parseLocalDateTime without shifting the wall clock', () => {
    const parsed = parseLocalDateTime('2026-12-20T08:00');
    expect(parsed).not.toBeNull();
    expect(toJakartaInput(parsed)).toBe('2026-12-20T08:00');
    expect(toJakartaInput(parseLocalDateTime('2026-12-20T23:45'))).toBe('2026-12-20T23:45');
  });
});
