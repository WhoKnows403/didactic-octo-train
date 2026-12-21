import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { loadRuntimeConfig, resetRuntimeConfigForTest } from '../../src/app/config';

describe('loadRuntimeConfig', () => {
  beforeEach(() => {
    resetRuntimeConfigForTest();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('loads apiBaseUrl from runtime config.json and trims trailing slashes', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(JSON.stringify({ apiBaseUrl: 'https://api.example.com///', ngrokSkipBrowserWarning: true }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    const config = await loadRuntimeConfig(fetchMock);

    expect(config.apiBaseUrl).toBe('https://api.example.com');
    expect(config.ngrokSkipBrowserWarning).toBe(true);
  });

  it('falls back gracefully when config.json fetch fails', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockRejectedValue(new Error('network error'));

    const config = await loadRuntimeConfig(fetchMock);

    expect(typeof config.apiBaseUrl).toBe('string');
    expect(config.apiBaseUrl.endsWith('/')).toBe(false);
  });
});
