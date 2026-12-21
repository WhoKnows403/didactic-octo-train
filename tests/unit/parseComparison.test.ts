import { describe, expect, it } from 'vitest';
import { parseComparison } from '../../src/features/comparison/parseComparison';

describe('parseComparison parser', () => {
  it('strips inline concatenated DEEP_DIVE_FOOTER without dropping preceding prose', () => {
    const raw = [
      'شروع‌کننده: سارا',
      'شرکت‌کننده: امیر',
      '',
      '## هم‌افزایی و نقاط قوت',
      'این دو ذهن کنار هم تصویر کامل‌تری می‌سازند.اگر برای کشفِ این بخش‌ها کنجکاو هستید، <b>«جهان درون شما»</b> دقیقاً برای همین ادامه‌ی مسیر طراحی شده است.',
    ].join('\n');

    const parsed = parseComparison(raw);
    expect(parsed.hasDeepDiveFooter).toBe(true);
    expect(parsed.initiatorName).toBe('سارا');
    expect(parsed.partnerName).toBe('امیر');
    expect(parsed.sections).toHaveLength(1);
    expect(parsed.sections[0]?.paragraphs.join(' ')).toContain('تصویر کامل‌تری می‌سازند.');
    expect(parsed.sections[0]?.paragraphs.join(' ')).not.toContain('کنجکاو هستید');
  });

  it('classifies synergy, rhythm, and friction headings accurately', () => {
    const raw = [
      '## هم‌افزایی ذهنی',
      'متن اول.',
      '## تفاوت ریتم تصمیم‌گیری',
      'متن دوم.',
      '## نقاط تنش و سوءتفاهم',
      'متن سوم.',
    ].join('\n');

    const parsed = parseComparison(raw);
    expect(parsed.sections.map((s) => s.lens)).toEqual(['synergy', 'rhythm', 'friction']);
  });
});
