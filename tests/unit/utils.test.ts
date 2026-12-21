import { describe, expect, it } from 'vitest';
import { isInitDataExpired, parseAuthDateFromInitData } from '../../src/utils/authDate';
import { formatFraction, toPersianDigits } from '../../src/utils/numbers';
import { escapeHTML, formatSafeProse } from '../../src/utils/sanitize';

describe('sanitize utilities', () => {
  it('escapes dangerous HTML injection payloads', () => {
    const raw = '<script>alert(1)</script><img src=x onerror="alert(2)"> & "test"';
    const escaped = escapeHTML(raw);
    expect(escaped).not.toContain('<script>');
    expect(escaped).not.toContain('<img');
    expect(escaped).toContain('&lt;script&gt;');
    expect(escaped).toContain('&quot;test&quot;');
  });

  it('allows safe bold markers without executing injected scripts', () => {
    const raw = 'سلام <b>کاربر</b> و **نکته** <script>evil()</script>';
    const html = formatSafeProse(raw);
    expect(html).toContain('<strong>کاربر</strong>');
    expect(html).toContain('<strong>نکته</strong>');
    expect(html).toContain('&lt;script&gt;evil()&lt;/script&gt;');
    expect(html).not.toContain('<script>');
  });
});

describe('Persian number utilities', () => {
  it('converts ASCII digits to Persian numerals', () => {
    expect(toPersianDigits(96)).toBe('۹۶');
    expect(formatFraction(1, 96)).toBe('۱ از ۹۶');
  });
});

describe('Telegram init_data authDate verification', () => {
  it('extracts auth_date and detects expired sessions over 86000s', () => {
    const now = 1_700_100_000;
    const validInit = `user=%7B%22id%22%3A1%7D&auth_date=${now - 3600}&hash=abc`;
    const expiredInit = `user=%7B%22id%22%3A1%7D&auth_date=${now - 90_000}&hash=abc`;

    expect(parseAuthDateFromInitData(validInit)).toBe(now - 3600);
    expect(isInitDataExpired(validInit, now)).toBe(false);
    expect(isInitDataExpired(expiredInit, now)).toBe(true);
    expect(isInitDataExpired('', now)).toBe(false);
  });
});
