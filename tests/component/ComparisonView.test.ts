import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetRuntimeConfigForTest } from '../../src/app/config';
import { ComparisonView } from '../../src/features/comparison/ComparisonView';

describe('ComparisonView component', () => {
  let root: HTMLDivElement;

  beforeEach(() => {
    resetRuntimeConfigForTest();
    root = document.createElement('div');
    document.body.replaceChildren(root);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('shows clear guidance overlay when comparisonRequestId is missing without hitting backend', async () => {
    const fetchSpy = vi.fn<typeof fetch>();
    vi.stubGlobal('fetch', fetchSpy);

    const view = new ComparisonView(null).mount(root);
    await new Promise((resolve) => setTimeout(resolve, 20));

    expect(fetchSpy).not.toHaveBeenCalled();
    expect(root.querySelector('.state-overlay-title')?.textContent).toContain('شناسه مقایسه');
    view.destroy();
  });

  it('renders sanitized sections, extracted Inner World CTA, switches lenses, and cancels rAF on destroy', async () => {
    const cancelSpy = vi.spyOn(window, 'cancelAnimationFrame');
    vi.stubGlobal(
      'fetch',
      vi.fn((input: RequestInfo | URL) => {
        const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
        if (url.includes('config.json')) {
          return Promise.resolve(
            new Response(JSON.stringify({ apiBaseUrl: 'https://api.example.com' }), { status: 200 }),
          );
        }
        return Promise.resolve(
          new Response(
            JSON.stringify({
              comparison_result: [
                'شروع‌کننده: <img src=x onerror=1>',
                'شرکت‌کننده: مریم',
                '## هم‌افزایی و نقاط قوت',
                'متن هم‌افزایی دو ذهن.',
                '## تفاوت ریتم',
                'متن تفاوت ریتم.اگر برای کشفِ این بخش‌ها کنجکاو هستید، <b>«جهان درون شما»</b> دقیقاً برای همین ادامه‌ی مسیر طراحی شده است.',
              ].join('\n'),
            }),
            { status: 200 },
          ),
        );
      }),
    );

    const view = new ComparisonView(55).mount(root);
    await new Promise((resolve) => setTimeout(resolve, 40));

    expect(root.querySelector('img[onerror]')).toBeNull();
    expect(root.querySelector('.name-a')?.textContent).toBe('<img src=x onerror=1>');
    expect(root.querySelector('#btn-cmp-open-inner')).not.toBeNull();

    const rhythmTab = root.querySelector<HTMLButtonElement>('[data-lens="rhythm"]');
    rhythmTab?.click();
    expect(root.querySelector('#comparison-lens-article')?.textContent).toContain('متن تفاوت ریتم.');

    view.destroy();
    expect(cancelSpy).toHaveBeenCalled();
  });
});
