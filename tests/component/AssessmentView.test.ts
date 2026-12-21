import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetRuntimeConfigForTest } from '../../src/app/config';
import { AssessmentView } from '../../src/features/assessment/AssessmentView';
import { STORAGE_KEYS } from '../../src/services/storage';
import { telegramService } from '../../src/services/telegram';

const MOCK_QUESTIONS = [
  { key: 'q1', text: 'پرسش اول نمونه برای تست' },
  { key: 'q2', text: 'پرسش دوم نمونه برای تست' },
];

describe('AssessmentView component', () => {
  let root: HTMLDivElement;

  beforeEach(() => {
    window.localStorage.clear();
    resetRuntimeConfigForTest();
    root = document.createElement('div');
    document.body.replaceChildren(root);
    vi.useFakeTimers();

    vi.stubGlobal(
      'fetch',
      vi.fn((input: RequestInfo | URL) => {
        const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
        if (url.includes('questions.json')) {
          return Promise.resolve(new Response(JSON.stringify(MOCK_QUESTIONS), { status: 200 }));
        }
        if (url.includes('config.json')) {
          return Promise.resolve(
            new Response(JSON.stringify({ apiBaseUrl: 'https://api.example.com' }), { status: 200 }),
          );
        }
        return Promise.resolve(new Response(JSON.stringify({ detail: 'Already submitted' }), { status: 429 }));
      }),
    );
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('loads questions dynamically, guards rapid double-taps, supports prev navigation, and cleans up on destroy', async () => {
    vi.spyOn(telegramService, 'getInitData').mockReturnValue('');
    const view = new AssessmentView().mount(root);

    await vi.advanceTimersByTimeAsync(20);

    const img = root.querySelector<HTMLImageElement>('.quiz-artwork-img');
    expect(img).not.toBeNull();
    expect(root.querySelector('#quiz-counter')?.textContent).toBe('۱ از ۲');
    expect(root.querySelector('#quiz-question-text')?.textContent).toBe('پرسش اول نمونه برای تست');

    const opt4 = root.querySelector<HTMLButtonElement>('.likert-option[data-score="4"]');
    const opt2 = root.querySelector<HTMLButtonElement>('.likert-option[data-score="2"]');
    opt4?.click();
    // Second rapid click during transition animation must be ignored
    opt2?.click();

    await vi.advanceTimersByTimeAsync(400);

    expect(root.querySelector('#quiz-counter')?.textContent).toBe('۲ از ۲');
    expect(window.localStorage.getItem(STORAGE_KEYS.ANSWERS)).toBe('{"q1":4}');

    const prevBtn = root.querySelector<HTMLButtonElement>('#btn-quiz-prev');
    prevBtn?.click();
    expect(root.querySelector('#quiz-counter')?.textContent).toBe('۱ از ۲');

    view.destroy();
    expect(root.children.length).toBe(0);
  });

  it('handles 429 already-submitted response without losing saved answers', async () => {
    window.localStorage.setItem(STORAGE_KEYS.ANSWERS, JSON.stringify({ q1: 4, q2: 5 }));
    window.localStorage.setItem(STORAGE_KEYS.CURRENT_INDEX, '1');

    const view = new AssessmentView().mount(root);
    await vi.advanceTimersByTimeAsync(20);

    const submitBtn = root.querySelector<HTMLButtonElement>('#btn-submit-quiz');
    expect(submitBtn).not.toBeNull();
    submitBtn?.click();

    await vi.advanceTimersByTimeAsync(50);

    expect(root.querySelector('.state-overlay-title')?.textContent).toContain('قبلاً ثبت شده');
    expect(window.localStorage.getItem(STORAGE_KEYS.ANSWERS)).toBe('{"q1":4,"q2":5}');
    view.destroy();
  });
});
