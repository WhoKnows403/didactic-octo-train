export interface RuntimeConfig {
  apiBaseUrl: string;
  ngrokSkipBrowserWarning: boolean;
}

function readBuildApiBaseUrl(): string {
  const raw: unknown = import.meta.env.VITE_API_BASE_URL;
  return typeof raw === 'string' && raw.trim().length > 0 ? raw.trim() : '';
}

const DEFAULT_API_BASE_URL = readBuildApiBaseUrl() || 'http://127.0.0.1:8000';

let cachedConfig: RuntimeConfig | null = null;

function normalizeBaseUrl(url: string): string {
  return url.trim().replace(/\/+$/, '');
}

/**
 * Loads runtime config from public/config.json (allowing instant URL updates
 * on static hosting without rebuilding), falling back to VITE_API_BASE_URL.
 */
export async function loadRuntimeConfig(fetchImpl: typeof fetch = fetch): Promise<RuntimeConfig> {
  if (cachedConfig) {
    return cachedConfig;
  }

  let resolvedUrl = normalizeBaseUrl(DEFAULT_API_BASE_URL);
  let ngrokSkip = resolvedUrl.includes('ngrok');

  try {
    const baseUrl = import.meta.env.BASE_URL || '/';
    const configEndpoint = `${baseUrl.replace(/\/?$/, '/')}config.json`;
    const response = await fetchImpl(configEndpoint, { cache: 'no-store' });

    if (response.ok) {
      const json = (await response.json()) as Partial<RuntimeConfig>;
      if (typeof json.apiBaseUrl === 'string' && json.apiBaseUrl.trim().length > 0) {
        const candidate = normalizeBaseUrl(json.apiBaseUrl);
        // Ignore unconfigured placeholder if build-time env already provides a real URL
        const hasBuildEnv = readBuildApiBaseUrl().length > 0;
        if (!(candidate.includes('api.example.com') && hasBuildEnv)) {
          resolvedUrl = candidate;
        }
      }
      if (typeof json.ngrokSkipBrowserWarning === 'boolean') {
        ngrokSkip = json.ngrokSkipBrowserWarning || resolvedUrl.includes('ngrok');
      } else {
        ngrokSkip = resolvedUrl.includes('ngrok');
      }
    }
  } catch {
    // Silent fallback to build-time / default config when runtime config is unreachable
  }

  cachedConfig = {
    apiBaseUrl: resolvedUrl,
    ngrokSkipBrowserWarning: ngrokSkip,
  };
  return cachedConfig;
}

export function resetRuntimeConfigForTest(): void {
  cachedConfig = null;
}
