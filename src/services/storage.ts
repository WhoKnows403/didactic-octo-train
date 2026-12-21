import { telegramService } from './telegram';

export const STORAGE_KEYS = {
  ANSWERS: 'user_answers_v1',
  CURRENT_INDEX: 'current_index_v1',
  MENTAL_ANALYSIS: 'user_mental_analysis_v1',
  INNER_WORLD: 'user_inner_world_v1',
  INNER_WORLD_TESTS: 'user_inner_world_tests_v1',
} as const;

export interface QuizProgress {
  answers: Record<string, number>;
  currentIndex: number;
}

const CLOUD_TIMEOUT_MS = 2_000;
const DEBOUNCE_MS = 1_500;

export function readLocalJson(key: string): unknown {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) {
      return null;
    }
    return JSON.parse(raw) as unknown;
  } catch {
    return null;
  }
}

export function writeLocalJson(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or private-mode restriction
  }
}

function readLocalString(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeLocalString(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Ignore storage errors
  }
}

function cloudGetItemWithTimeout(key: string, timeoutMs = CLOUD_TIMEOUT_MS): Promise<string | null> {
  const cloud = telegramService.webApp?.CloudStorage;
  if (!cloud) {
    return Promise.resolve(null);
  }

  return new Promise((resolve) => {
    let settled = false;
    const finish = (value: string | null): void => {
      if (settled) {
        return;
      }
      settled = true;
      window.clearTimeout(timer);
      resolve(value);
    };

    const timer = window.setTimeout(() => {
      finish(null);
    }, timeoutMs);

    try {
      cloud.getItem(key, (error, value) => {
        if (error || !value) {
          finish(null);
          return;
        }
        finish(value);
      });
    } catch {
      finish(null);
    }
  });
}

function cloudSetItemWithTimeout(
  key: string,
  value: string,
  timeoutMs = CLOUD_TIMEOUT_MS,
): Promise<boolean> {
  const cloud = telegramService.webApp?.CloudStorage;
  if (!cloud) {
    return Promise.resolve(false);
  }

  return new Promise((resolve) => {
    let settled = false;
    const finish = (ok: boolean): void => {
      if (settled) {
        return;
      }
      settled = true;
      window.clearTimeout(timer);
      resolve(ok);
    };

    const timer = window.setTimeout(() => {
      finish(false);
    }, timeoutMs);

    try {
      cloud.setItem(key, value, (error, stored) => {
        finish(!error && stored);
      });
    } catch {
      finish(false);
    }
  });
}

function sanitizeAnswersMap(raw: unknown): Record<string, number> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return {};
  }
  const clean: Record<string, number> = {};
  for (const [k, v] of Object.entries(raw)) {
    if (typeof v === 'number' && Number.isInteger(v) && v >= 1 && v <= 5) {
      clean[k] = v;
    }
  }
  return clean;
}

function parseIndexString(raw: string | null): number {
  if (!raw) {
    return 0;
  }
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
}

export class QuizStorageService {
  private debounceTimer: number | null = null;
  private pendingProgress: QuizProgress | null = null;

  readLocalProgress(): QuizProgress {
    const rawAnswers = readLocalJson(STORAGE_KEYS.ANSWERS);
    const rawIndex = readLocalString(STORAGE_KEYS.CURRENT_INDEX);
    return {
      answers: sanitizeAnswersMap(rawAnswers),
      currentIndex: parseIndexString(rawIndex),
    };
  }

  async loadProgress(): Promise<QuizProgress> {
    const local = this.readLocalProgress();
    const [cloudAnswersRaw, cloudIndexRaw] = await Promise.all([
      cloudGetItemWithTimeout(STORAGE_KEYS.ANSWERS),
      cloudGetItemWithTimeout(STORAGE_KEYS.CURRENT_INDEX),
    ]);

    let cloudAnswers: Record<string, number> = {};
    if (cloudAnswersRaw) {
      try {
        cloudAnswers = sanitizeAnswersMap(JSON.parse(cloudAnswersRaw));
      } catch {
        cloudAnswers = {};
      }
    }
    const cloudIndex = parseIndexString(cloudIndexRaw);

    const localCount = Object.keys(local.answers).length;
    const cloudCount = Object.keys(cloudAnswers).length;

    if (cloudCount > localCount) {
      const merged: QuizProgress = {
        answers: { ...local.answers, ...cloudAnswers },
        currentIndex: Math.max(local.currentIndex, cloudIndex),
      };
      writeLocalJson(STORAGE_KEYS.ANSWERS, merged.answers);
      writeLocalString(STORAGE_KEYS.CURRENT_INDEX, String(merged.currentIndex));
      return merged;
    }

    return local;
  }

  saveProgress(progress: QuizProgress): void {
    writeLocalJson(STORAGE_KEYS.ANSWERS, progress.answers);
    writeLocalString(STORAGE_KEYS.CURRENT_INDEX, String(progress.currentIndex));
    this.pendingProgress = {
      answers: { ...progress.answers },
      currentIndex: progress.currentIndex,
    };

    if (this.debounceTimer !== null) {
      window.clearTimeout(this.debounceTimer);
    }

    this.debounceTimer = window.setTimeout(() => {
      this.debounceTimer = null;
      void this.flushCloudSync();
    }, DEBOUNCE_MS);
  }

  async flushCloudSync(): Promise<void> {
    if (this.debounceTimer !== null) {
      window.clearTimeout(this.debounceTimer);
      this.debounceTimer = null;
    }
    if (!this.pendingProgress) {
      return;
    }
    const snapshot = this.pendingProgress;
    this.pendingProgress = null;

    await Promise.all([
      cloudSetItemWithTimeout(STORAGE_KEYS.ANSWERS, JSON.stringify(snapshot.answers)),
      cloudSetItemWithTimeout(STORAGE_KEYS.CURRENT_INDEX, String(snapshot.currentIndex)),
    ]);
  }

  clearDebounceOnly(): void {
    if (this.debounceTimer !== null) {
      window.clearTimeout(this.debounceTimer);
      this.debounceTimer = null;
    }
  }
}

export const quizStorage = new QuizStorageService();
