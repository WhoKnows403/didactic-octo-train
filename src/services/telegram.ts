import type { TelegramWebApp } from '../types/telegram.types';

let initialized = false;
let activeBackHandler: (() => void) | null = null;
let activeMainHandler: (() => void) | null = null;

function waitForTelegramScript(timeoutMs = 350): Promise<void> {
  if (typeof window === 'undefined' || window.Telegram?.WebApp) {
    return Promise.resolve();
  }

  return new Promise((resolve) => {
    const script = document.querySelector<HTMLScriptElement>('script[src*="telegram-web-app.js"]');
    if (!script) {
      resolve();
      return;
    }

    let settled = false;
    const finish = (): void => {
      if (settled) {
        return;
      }
      settled = true;
      window.clearTimeout(timer);
      script.removeEventListener('load', finish);
      script.removeEventListener('error', finish);
      resolve();
    };

    const timer = window.setTimeout(finish, timeoutMs);
    script.addEventListener('load', finish, { once: true });
    script.addEventListener('error', finish, { once: true });
  });
}

export class TelegramService {
  get webApp(): TelegramWebApp | null {
    if (typeof window === 'undefined') {
      return null;
    }
    return window.Telegram?.WebApp ?? null;
  }

  async init(): Promise<void> {
    await waitForTelegramScript();
    if (initialized) {
      return;
    }
    initialized = true;
    const tg = this.webApp;
    if (!tg) {
      return;
    }
    try {
      tg.ready();
      tg.expand();
    } catch {
      // Ignore host SDK errors outside Telegram WebView
    }
  }

  getInitData(): string {
    return this.webApp?.initData ?? '';
  }

  getUserFirstName(): string | null {
    const name = this.webApp?.initDataUnsafe?.user?.first_name;
    return typeof name === 'string' && name.trim().length > 0 ? name.trim() : null;
  }

  haptic(kind: 'light' | 'selection' | 'success' | 'error'): void {
    const feedback = this.webApp?.HapticFeedback;
    if (!feedback) {
      return;
    }
    try {
      if (kind === 'selection') {
        feedback.selectionChanged();
      } else if (kind === 'light') {
        feedback.impactOccurred('light');
      } else {
        feedback.notificationOccurred(kind);
      }
    } catch {
      // Haptics are optional
    }
  }

  showAlert(message: string): Promise<void> {
    const tg = this.webApp;
    if (tg && typeof tg.showAlert === 'function') {
      return new Promise((resolve) => {
        try {
          tg.showAlert(message, () => {
            resolve();
          });
        } catch {
          resolve();
        }
      });
    }
    return Promise.resolve();
  }

  setBackButton(visible: boolean, onClick?: () => void): () => void {
    const backBtn = this.webApp?.BackButton;
    if (!backBtn) {
      return () => undefined;
    }

    if (activeBackHandler) {
      backBtn.offClick(activeBackHandler);
      activeBackHandler = null;
    }

    if (!visible || !onClick) {
      backBtn.hide();
      return () => undefined;
    }

    activeBackHandler = onClick;
    backBtn.onClick(onClick);
    backBtn.show();

    return () => {
      if (activeBackHandler === onClick) {
        backBtn.offClick(onClick);
        activeBackHandler = null;
        backBtn.hide();
      }
    };
  }

  setMainButton(options: { text: string; onClick: () => void; loading?: boolean } | null): () => void {
    const mainBtn = this.webApp?.MainButton;
    if (!mainBtn) {
      return () => undefined;
    }

    if (activeMainHandler) {
      mainBtn.offClick(activeMainHandler);
      activeMainHandler = null;
    }

    if (!options) {
      mainBtn.hideProgress();
      mainBtn.hide();
      return () => undefined;
    }

    activeMainHandler = options.onClick;
    mainBtn.setText(options.text);
    mainBtn.onClick(options.onClick);
    mainBtn.enable();
    mainBtn.show();

    if (options.loading) {
      mainBtn.showProgress(false);
      mainBtn.disable();
    } else {
      mainBtn.hideProgress();
    }

    return () => {
      if (activeMainHandler === options.onClick) {
        mainBtn.offClick(options.onClick);
        activeMainHandler = null;
        mainBtn.hideProgress();
        mainBtn.hide();
      }
    };
  }
}

export const telegramService = new TelegramService();
