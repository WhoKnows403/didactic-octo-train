import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetRuntimeConfigForTest } from '../../src/app/config';
import { InnerWorldView } from '../../src/features/inner-world/InnerWorldView';
import { STORAGE_KEYS } from '../../src/services/storage';

const SAMPLE_SECTIONS = [
  { id: 's1', type: 'discover', title: 'لایه اول', content: 'متن <b>اول</b> فصل کشف.' },
  { id: 's2', type: 'mirror', title: 'آینه', content: 'متن آینه بیرونی.' },
  { id: 's3', type: 'test', title: 'آزمایش ۹۰ ثانیه', content: 'امروز فقط مشاهده کن.' },
];

describe('InnerWorldView component', () => {
  let root: HTMLDivElement;

  beforeEach(() => {
    window.localStorage.clear();
    resetRuntimeConfigForTest();
    root = document.createElement('div');
    document.body.replaceChildren(root);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('adapts to optional dynamic section lengths, opens TOC BottomSheet, renders mirror figure, and persists test checkoff', async () => {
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
            JSON.stringify({ inner_world_analysis: { version: 2, sections: SAMPLE_SECTIONS } }),
            { status: 200 },
          ),
        );
      }),
    );

    const view = new InnerWorldView().mount(root);
    await new Promise((resolve) => setTimeout(resolve, 40));

    // Must show "فصل ۱ از ۳" (never hardcode 12)
    expect(root.querySelector('#inner-toc-label')?.textContent).toBe('فصل ۱ از ۳');

    // Open BottomSheet TOC and jump to chapter 2 (mirror)
    root.querySelector<HTMLButtonElement>('#btn-open-toc')?.click();
    const tocItems = root.querySelectorAll<HTMLButtonElement>('.toc-item');
    expect(tocItems).toHaveLength(3);
    tocItems[1]?.click();

    expect(root.querySelector('.article-figure-img')).not.toBeNull();

    // Jump to chapter 3 (test) and toggle completion
    tocItems[2]?.click();
    const expBtn = root.querySelector<HTMLButtonElement>('#btn-exp-check');
    expect(expBtn?.getAttribute('aria-pressed')).toBe('false');
    expBtn?.click();

    expect(root.querySelector<HTMLButtonElement>('#btn-exp-check')?.getAttribute('aria-pressed')).toBe(
      'true',
    );
    expect(window.localStorage.getItem(STORAGE_KEYS.INNER_WORLD_TESTS)).toContain('"s3":true');

    view.destroy();
    expect(root.children.length).toBe(0);
  });
});
