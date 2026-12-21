import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, apiPost } from '../../src/api/client';
import { resetRuntimeConfigForTest } from '../../src/app/config';

function resolveInputUrl(input: RequestInfo | URL): string {
  if (typeof input === 'string') {
    return input;
  }
  if (input instanceof URL) {
    return input.href;
  }
  return input.url;
}

describe('apiPost client', () => {
  beforeEach(() => {
    resetRuntimeConfigForTest();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('rejects expired init_data before issuing network requests', async () => {
    const oldTs = Math.floor(Date.now() / 1000) - 90_000;
    const fetchMock = vi.fn<typeof fetch>();

    await expect(
      apiPost(
        '/assessment/receive-result',
        { init_data: `auth_date=${oldTs}&hash=deadbeef` },
        { fetchImpl: fetchMock },
      ),
    ).rejects.toMatchObject({
      kind: 'auth_expired',
      status: 401,
    });

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('adds ngrok-skip-browser-warning header when runtime URL uses ngrok and maps 404/429 errors', async () => {
    const fetchMock = vi.fn<typeof fetch>((input) => {
      const url = resolveInputUrl(input);
      if (url.endsWith('config.json')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({ apiBaseUrl: 'https://demo.ngrok-free.app', ngrokSkipBrowserWarning: true }),
            { status: 200 },
          ),
        );
      }
      return Promise.resolve(new Response(JSON.stringify({ detail: 'Already submitted' }), { status: 429 }));
    });

    await expect(
      apiPost('/assessment/receive-data', { init_data: '' }, { fetchImpl: fetchMock }),
    ).rejects.toBeInstanceOf(ApiError);

    const apiCallInit = fetchMock.mock.calls[1]?.[1];
    const headers = apiCallInit?.headers as Record<string, string>;
    expect(headers['ngrok-skip-browser-warning']).toBe('true');
  });

  it('maps aborted timeout requests to timeout ApiError', async () => {
    const fetchMock = vi.fn<typeof fetch>((input, init) => {
      const url = resolveInputUrl(input);
      if (url.endsWith('config.json')) {
        return Promise.resolve(
          new Response(JSON.stringify({ apiBaseUrl: 'https://api.example.com' }), { status: 200 }),
        );
      }
      return new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => {
          reject(new DOMException('The operation was aborted.', 'AbortError'));
        });
      });
    });

    await expect(
      apiPost('/assessment/receive-result', { init_data: '' }, { fetchImpl: fetchMock, timeoutMs: 15 }),
    ).rejects.toMatchObject({
      kind: 'timeout',
      status: 408,
    });
  });
});
