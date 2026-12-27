import { describe, expect, it } from 'vitest';
import { renderContent, sanitizeArticleHtml } from '@/lib/sanitize';

describe('article content sanitization', () => {
  it('keeps allowed formatting and removes executable markup', () => {
    const result = sanitizeArticleHtml(
      '<p><strong>Aman</strong></p><script>alert(1)</script><a href="javascript:alert(1)">tautan</a>',
    );

    expect(result).toContain('<p><strong>Aman</strong></p>');
    expect(result).toContain('<a');
    expect(result).not.toContain('<script');
    expect(result).not.toContain('javascript:');
  });

  it('escapes plain-text content before rendering paragraphs', () => {
    expect(renderContent('1 < 2\n\nTeks')).toBe('<p>1 &lt; 2</p><p>Teks</p>');
  });
});
