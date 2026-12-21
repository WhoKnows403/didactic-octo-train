import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { QuizStorageService, STORAGE_KEYS } from '../../src/services/storage';
import { telegramService } from '../../src/services/telegram';

describe('QuizStorageService', () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('persists answers and index immediately in localStorage and debounces CloudStorage', async () => {
    const setItem = vi.fn((_k: string, _v: string, cb?: (err: string | null, ok: boolean) => void) => {
      cb?.(null, true);
    });
    vi.spyOn(telegramService, 'webApp', 'get').mockReturnValue({
      initData: '',
      ready: () => undefined,
      expand: () => undefined,
      close: () => undefined,
      showAlert: () => undefined,
      CloudStorage: {
        getItem: (_k, cb) => {
          cb(null, null);
        },
        setItem,
      },
    });

    const storage = new QuizStorageService();
    storage.saveProgress({ answers: { q1: 4 }, currentIndex: 1 });

    expect(window.localStorage.getItem(STORAGE_KEYS.ANSWERS)).toBe('{"q1":4}');
    expect(window.localStorage.getItem(STORAGE_KEYS.CURRENT_INDEX)).toBe('1');
    expect(setItem).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(1600);
    expect(setItem).toHaveBeenCalledTimes(2);
  });

  it('falls back gracefully if CloudStorage times out beyond 2000ms', async () => {
    vi.spyOn(telegramService, 'webApp', 'get').mockReturnValue({
      initData: '',
      ready: () => undefined,
      expand: () => undefined,
      close: () => undefined,
      showAlert: () => undefined,
      CloudStorage: {
        getItem: () => {
          // Intentionally never invoke callback to simulate stalled Telegram CloudStorage
        },
        setItem: () => undefined,
      },
    });

    window.localStorage.setItem(STORAGE_KEYS.ANSWERS, '{"q1":5}');
    window.localStorage.setItem(STORAGE_KEYS.CURRENT_INDEX, '3');

    const storage = new QuizStorageService();
    const promise = storage.loadProgress();
    await vi.advanceTimersByTimeAsync(2100);
    const loaded = await promise;

    expect(loaded).toEqual({ answers: { q1: 5 }, currentIndex: 3 });
  });
});
