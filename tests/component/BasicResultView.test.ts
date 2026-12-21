import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetRuntimeConfigForTest } from '../../src/app/config';
import { extractCognitiveNodes } from '../../src/components/RadarChart';
import { BasicResultView } from '../../src/features/basic-result/BasicResultView';
import { STORAGE_KEYS } from '../../src/services/storage';
import { telegramService } from '../../src/services/telegram';

const SAMPLE_SAKINORVA = {
  grant_type: 'INTJ',
  cognitive_functions: {
    Ni: 41.2,
    Ne: 28.0,
    Ti: 36.4,
    Te: 33.1,
    Fi: 25.0,
    Fe: 18.2,
    Si: 22.1,
    Se: 16.5,
  },
};

describe('extractCognitiveNodes', () => {
  it('extracts and ranks all 8 functions when present, or returns empty safely', () => {
    const nodes = extractCognitiveNodes(SAMPLE_SAKINORVA);
    expect(nodes).toHaveLength(8);
    expect(nodes.find((n) => n.code === 'Ni')?.rank).toBe(1);
    expect(extractCognitiveNodes(null)).toEqual([]);
  });
});

describe('BasicResultView component', () => {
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

  it('fetches report, neutralizes XSS payloads, toggles Radar tab, and triggers order alert', async () => {
    const showAlertSpy = vi.spyOn(telegramService, 'showAlert').mockResolvedValue();

    vi.stubGlobal(
      'fetch',
      vi.fn((input: RequestInfo | URL) => {
        const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
        if (url.includes('config.json')) {
          return Promise.resolve(
            new Response(JSON.stringify({ apiBaseUrl: 'https://api.example.com' }), { status: 200 }),
          );
        }
        if (url.includes('/assessment/receive-result')) {
          return Promise.resolve(
            new Response(
              JSON.stringify({
                report_text: '🌱 شروع <script>evil()</script>\nمتن <b>تحلیل</b> شخصی شما.',
                sakinorva_result: SAMPLE_SAKINORVA,
              }),
              { status: 200 },
            ),
          );
        }
        return Promise.resolve(
          new Response(JSON.stringify({ success: true, message: 'invoice_sent' }), { status: 200 }),
        );
      }),
    );

    const view = new BasicResultView().mount(root);
    await new Promise((resolve) => setTimeout(resolve, 40));

    expect(root.querySelector('script')).toBeNull();
    expect(root.querySelector('.prose-lead strong')?.textContent).toBe('تحلیل');

    const mapTab = root.querySelector<HTMLButtonElement>('[data-result-tab="map"]');
    mapTab?.click();
    expect(root.querySelector('#result-map-pane')?.hasAttribute('hidden')).toBe(false);
    expect(root.querySelector('.readout-title')?.textContent).toBe('الگویابی');

    const storyTab = root.querySelector<HTMLButtonElement>('[data-result-tab="story"]');
    storyTab?.click();

    const orderBtn = root.querySelector<HTMLButtonElement>('#btn-order-inner-world');
    expect(orderBtn).not.toBeNull();
    orderBtn?.click();
    await new Promise((resolve) => setTimeout(resolve, 30));
    expect(showAlertSpy).toHaveBeenCalledTimes(1);

    view.destroy();
    expect(root.children.length).toBe(0);
  });

  it('falls back to cached user_mental_analysis_v1 when offline', async () => {
    window.localStorage.setItem(
      STORAGE_KEYS.MENTAL_ANALYSIS,
      JSON.stringify({
        report_text: '## 0. نسخه آفلاین\nپاراگراف ذخیره شده برای مطالعه آفلاین.',
        sakinorva_result: null,
      }),
    );

    vi.stubGlobal(
      'fetch',
      vi.fn((input: RequestInfo | URL) => {
        const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
        if (url.includes('config.json')) {
          return Promise.resolve(
            new Response(JSON.stringify({ apiBaseUrl: 'https://api.example.com' }), { status: 200 }),
          );
        }
        return Promise.reject(new Error('offline'));
      }),
    );

    const view = new BasicResultView().mount(root);
    await new Promise((resolve) => setTimeout(resolve, 40));

    expect(root.querySelector('.display-title')?.textContent).toBe('نسخه آفلاین');
    // Map tab should be hidden safely when sakinorva_result is null
    expect(root.querySelector<HTMLButtonElement>('[data-result-tab="map"]')?.hidden).toBe(true);
    view.destroy();
  });
});
