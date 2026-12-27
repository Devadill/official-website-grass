import { describe, expect, it } from 'vitest';
import { articleSchema, gallerySchema, memberSchema } from '@/lib/validation';

const media = '/media/123e4567-e89b-42d3-a456-426614174000.webp';

const article = {
  title: 'Cerita Kegiatan',
  slug: 'cerita-kegiatan',
  excerpt: '',
  content: '',
  category: '',
  tags: '',
  status: 'draft' as const,
  published_at: '',
  featured_image: '',
};

describe('articleSchema status terjadwal', () => {
  it('accepts a scheduled article with a future date', () => {
    const future = new Date(Date.now() + 86_400_000);
    const value = `${future.getFullYear()}-${String(future.getMonth() + 1).padStart(2, '0')}-${String(future.getDate()).padStart(2, '0')}T09:00`;
    expect(articleSchema.safeParse({ ...article, status: 'scheduled', published_at: value }).success).toBe(true);
  });

  it('requires a date when the status is scheduled', () => {
    const result = articleSchema.safeParse({ ...article, status: 'scheduled', published_at: '' });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.path).toEqual(['published_at']);
  });

  it('rejects a schedule in the past', () => {
    const result = articleSchema.safeParse({ ...article, status: 'scheduled', published_at: '2020-01-01T08:00' });
    expect(result.success).toBe(false);
  });

  it('does not require a date for drafts', () => {
    expect(articleSchema.safeParse({ ...article, status: 'draft', published_at: '' }).success).toBe(true);
  });

  it('rejects a published article whose date is still in the future', () => {
    const future = new Date(Date.now() + 86_400_000);
    const value = `${future.getFullYear()}-${String(future.getMonth() + 1).padStart(2, '0')}-${String(future.getDate()).padStart(2, '0')}T09:00`;
    const result = articleSchema.safeParse({ ...article, status: 'published', published_at: value });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.path).toEqual(['published_at']);
  });

  it('accepts a published article with a past date', () => {
    expect(articleSchema.safeParse({ ...article, status: 'published', published_at: '2020-01-01T08:00' }).success).toBe(true);
  });
});

describe('gallerySchema', () => {
  const gallery = {
    title: 'Album Donor Darah',
    slug: 'album-donor-darah',
    cover: '',
    photos: '',
    event_date: '',
    published: '1' as const,
  };

  it('accepts an album with valid media references', () => {
    expect(gallerySchema.safeParse({ ...gallery, cover: media, photos: `${media}\n${media}` }).success).toBe(true);
  });

  it('requires at least one photo', () => {
    const result = gallerySchema.safeParse({ ...gallery, photos: '' });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.path).toEqual(['photos']);
  });

  it('rejects photo lines that are not canonical media paths', () => {
    const result = gallerySchema.safeParse({ ...gallery, photos: 'https://example.com/foto.jpg' });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.path).toEqual(['photos']);
  });

  it('rejects more than 60 photos', () => {
    const photos = Array.from({ length: 61 }, () => media).join('\n');
    expect(gallerySchema.safeParse({ ...gallery, photos }).success).toBe(false);
  });

  it('rejects an invalid event date', () => {
    expect(gallerySchema.safeParse({ ...gallery, event_date: '2025-02-31' }).success).toBe(false);
  });
});

describe('memberSchema masa kepengurusan', () => {
  const member = {
    name: 'Anggota Uji',
    class_name: 'XI',
    position: 'Anggota',
    status: 'active' as const,
    join_date: '',
    tenure_start: '',
    tenure_end: '',
  };

  it('accepts empty tenure fields', () => {
    expect(memberSchema.safeParse(member).success).toBe(true);
  });

  it('accepts a valid tenure range', () => {
    expect(memberSchema.safeParse({ ...member, tenure_start: '2024-07-01', tenure_end: '2025-06-30' }).success).toBe(true);
  });

  it('rejects an end date before the start date', () => {
    const result = memberSchema.safeParse({ ...member, tenure_start: '2025-07-01', tenure_end: '2024-06-30' });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.path).toEqual(['tenure_end']);
  });
});
