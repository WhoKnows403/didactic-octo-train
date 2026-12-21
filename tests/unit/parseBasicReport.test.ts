import { describe, expect, it } from 'vitest';
import { parseBasicReport } from '../../src/features/basic-result/parseBasicReport';

describe('parseBasicReport dual parser', () => {
  it('parses legacy Markdown ## headings with HTML bold tags', () => {
    const sample = [
      '## 0. نقطه‌ی شروع',
      'پاراگراف اول با <b>تأکید</b> روی معنا.',
      '',
      'پاراگراف دوم توضیح می‌دهد.',
      '',
      '## 1. هسته‌ی اصلی',
      'اینجا توضیح دیگری است.',
      '',
      '«نقل‌قول کوتاه درباره الگو»',
    ].join('\n');

    const chapters = parseBasicReport(sample);
    expect(chapters).toHaveLength(2);
    expect(chapters[0]?.title).toBe('نقطه‌ی شروع');
    expect(chapters[0]?.lead).toContain('پاراگراف اول');
    expect(chapters[0]?.paragraphs).toEqual(['پاراگراف دوم توضیح می‌دهد.']);
    expect(chapters[1]?.quote).toBe('«نقل‌قول کوتاه درباره الگو»');
  });

  it('parses newer emoji-led headings without Markdown # prefix', () => {
    const sample = [
      '🌱 نقطه‌ی شروع',
      'ذهن شما پیش از تصمیم کل نقشه را می‌بیند.',
      '',
      '💡 جایی که این ترکیب خودش را نشان می‌دهد',
      'در گفت‌وگوهای پیچیده دنبال ساختار پنهان می‌گردید.',
    ].join('\n');

    const chapters = parseBasicReport(sample);
    expect(chapters).toHaveLength(2);
    expect(chapters[0]?.title).toBe('نقطه‌ی شروع');
    expect(chapters[1]?.title).toBe('جایی که این ترکیب خودش را نشان می‌دهد');
  });

  it('falls back to a single chapter when headings are absent and handles empty input', () => {
    expect(parseBasicReport('')).toEqual([]);
    const single = parseBasicReport('فقط یک متن ساده بدون سرتیتر برای آزمون.');
    expect(single).toHaveLength(1);
    expect(single[0]?.title).toBe('نمای کلی ذهن شما');
    expect(single[0]?.lead).toContain('فقط یک متن ساده');
  });
});
