import { loadRuntimeConfig } from '../app/config';
import type { BackendErrorBody } from '../types/api.types';
import type { AppErrorKind } from '../types/domain.types';
import { isInitDataExpired } from '../utils/authDate';

export class ApiError extends Error {
  readonly kind: AppErrorKind;
  readonly status: number;
  readonly userMessage: string;
  readonly detail?: string;

  constructor(kind: AppErrorKind, status: number, userMessage: string, detail?: string) {
    super(detail || userMessage);
    this.name = 'ApiError';
    this.kind = kind;
    this.status = status;
    this.userMessage = userMessage;
    this.detail = detail;
  }
}

export interface ApiRequestOptions {
  signal?: AbortSignal;
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
}

function mapStatusToError(status: number, detail?: string): ApiError {
  if (status === 401 || status === 403) {
    return new ApiError(
      'auth_expired',
      status,
      'نشست تلگرام شما منقضی یا نامعتبر است. لطفاً مینی‌اپ را ببندید و دوباره از ربات باز کنید.',
      detail,
    );
  }
  if (status === 404) {
    return new ApiError(
      'not_found',
      status,
      'اطلاعاتی برای نمایش پیدا نشد. ممکن است هنوز این بخش برای شما آماده نشده باشد.',
      detail,
    );
  }
  if (status === 409) {
    return new ApiError(
      'already_submitted',
      status,
      'این درخواست قبلاً ثبت شده یا در حال پردازش است.',
      detail,
    );
  }
  if (status === 429) {
    return new ApiError(
      'rate_limited',
      status,
      'شما قبلاً آزمون را ثبت کرده‌اید یا درخواست‌های پیاپی ارسال شده است.',
      detail,
    );
  }
  if (status === 400) {
    return new ApiError(
      'rate_limited',
      status,
      'درخواست ارسال‌شده معتبر نیست یا در حال پردازش است. چند لحظه بعد دوباره تلاش کنید.',
      detail,
    );
  }
  return new ApiError(
    'server_error',
    status,
    'سرور در حال حاضر پاسخ‌گو نیست. لطفاً کمی بعد دوباره تلاش کنید.',
    detail,
  );
}

function extractInitData(body: object): string | undefined {
  if ('init_data' in body && typeof (body as { init_data?: unknown }).init_data === 'string') {
    return (body as { init_data: string }).init_data;
  }
  return undefined;
}

export async function apiPost<TRes>(
  endpoint: string,
  body: object,
  options: ApiRequestOptions = {},
): Promise<TRes> {
  const initData = extractInitData(body);
  if (typeof initData === 'string' && isInitDataExpired(initData)) {
    throw new ApiError(
      'auth_expired',
      401,
      'نشست تلگرام شما منقضی شده است. لطفاً صفحه را ببندید و دوباره از ربات باز کنید.',
    );
  }

  const config = await loadRuntimeConfig(options.fetchImpl);
  const url = `${config.apiBaseUrl}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;

  const controller = new AbortController();
  const timeoutMs = options.timeoutMs ?? 15_000;
  const timeoutState = { triggered: false };

  const timer = globalThis.setTimeout(() => {
    timeoutState.triggered = true;
    controller.abort();
  }, timeoutMs);

  const forwardAbort = (): void => {
    controller.abort();
  };

  if (options.signal) {
    if (options.signal.aborted) {
      globalThis.clearTimeout(timer);
      controller.abort();
    } else {
      options.signal.addEventListener('abort', forwardAbort, { once: true });
    }
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (config.ngrokSkipBrowserWarning) {
    headers['ngrok-skip-browser-warning'] = 'true';
  }

  const fetchImpl = options.fetchImpl ?? fetch;

  try {
    const response = await fetchImpl(url, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    if (!response.ok) {
      let detail: string | undefined;
      try {
        const errorJson = (await response.json()) as BackendErrorBody;
        detail = errorJson.detail || errorJson.message;
      } catch {
        detail = undefined;
      }
      throw mapStatusToError(response.status, detail);
    }

    return (await response.json()) as TRes;
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }
    if (
      typeof error === 'object' &&
      error !== null &&
      'name' in error &&
      error.name === 'AbortError'
    ) {
      if (timeoutState.triggered) {
        throw new ApiError(
          'timeout',
          408,
          'پاسخ سرور بیش از حد معمول طول کشید. لطفاً اتصال اینترنت را بررسی و دوباره تلاش کنید.',
        );
      }
      throw error;
    }
    throw new ApiError(
      'network',
      0,
      'ارتباط با سرور برقرار نشد. لطفاً اتصال اینترنت خود را بررسی کنید.',
      error instanceof Error ? error.message : undefined,
    );
  } finally {
    globalThis.clearTimeout(timer);
    options.signal?.removeEventListener('abort', forwardAbort);
  }
}
