import { describe, expect, it } from 'vitest';
import { resolveSectionRole } from '../../src/features/inner-world/sectionRegistry';
import type { InnerWorldSectionType } from '../../src/types/api.types';

const ALL_TYPES: InnerWorldSectionType[] = [
  'discover',
  'recognize',
  'scene',
  'respond',
  'test',
  'reflect',
  'contextualize',
  'translate',
  'mirror',
  'remember',
  'question',
  'integrate',
];

describe('sectionRegistry', () => {
  it('resolves distinct editorial metadata for all 12 backend section types', () => {
    for (const type of ALL_TYPES) {
      const meta = resolveSectionRole({
        id: `id-${type}`,
        type,
        title: 'عنوان',
        content: 'محتوا',
      });
      expect(meta.eyebrow.length).toBeGreaterThan(0);
    }

    expect(resolveSectionRole({ id: '1', type: 'mirror', title: '', content: '' }).mode).toBe('mirror');
    expect(resolveSectionRole({ id: '2', type: 'test', title: '', content: '' }).mode).toBe('experiment');
  });

  it('falls back safely when backend emits an unknown section type', () => {
    const meta = resolveSectionRole({
      id: 'future',
      type: 'brand_new_future_type',
      title: 'فصل تازه',
      content: 'متن',
    });
    expect(meta.mode).toBe('prose');
    expect(meta.eyebrow).toBe('فصل تحلیل');
  });
});
