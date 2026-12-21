const MAX_INIT_DATA_AGE_SECONDS = 86_000;

export function parseAuthDateFromInitData(initData: string): number | null {
  if (!initData.trim()) {
    return null;
  }

  const params = new URLSearchParams(initData);
  const rawAuthDate = params.get('auth_date');
  if (!rawAuthDate) {
    return null;
  }

  const parsed = Number(rawAuthDate);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return null;
  }
  return parsed;
}

/**
 * Backend verifies Telegram HMAC and rejects auth_date older than 86400s.
 * Returning true slightly earlier (~86000s) lets the UI ask the user cleanly.
 */
export function isInitDataExpired(
  initData: string,
  nowSeconds: number = Math.floor(Date.now() / 1000),
  maxAgeSeconds: number = MAX_INIT_DATA_AGE_SECONDS,
): boolean {
  const authDate = parseAuthDateFromInitData(initData);
  if (authDate === null) {
    return false;
  }
  return nowSeconds - authDate > maxAgeSeconds;
}
