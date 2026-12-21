import type { Component } from '../components/Component';
import { telegramService } from '../services/telegram';
import { appStore } from '../state/store';
import type { RouteState } from '../types/domain.types';
import { loadRuntimeConfig } from './config';
import { router } from './router';

export class App {
  private readonly frameEl: HTMLElement;
  private activeView: Component | null = null;
  private unsubscribeStore: (() => void) | null = null;
  private cleanupBackBtn: (() => void) | null = null;
  private renderToken = 0;

  constructor(private readonly rootEl: HTMLElement) {
    const shell = document.createElement('div');
    shell.className = 'viewport-shell';

    this.frameEl = document.createElement('main');
    this.frameEl.className = 'app-frame';
    shell.appendChild(this.frameEl);
    this.rootEl.replaceChildren(shell);
  }

  async init(): Promise<void> {
    await telegramService.init();
    const config = await loadRuntimeConfig();

    appStore.setState({
      config,
      userFirstName: telegramService.getUserFirstName(),
    });

    this.rootEl.setAttribute('data-api-base', config.apiBaseUrl);
    this.rootEl.setAttribute('data-bootstrapped', 'true');

    const toRouteKey = (route: RouteState): string =>
      `${route.flow}:${route.comparisonRequestId ?? ''}`;

    let currentRouteKey = toRouteKey(appStore.getState().route);
    this.unsubscribeStore = appStore.subscribe((state) => {
      const nextKey = toRouteKey(state.route);
      if (nextKey !== currentRouteKey) {
        currentRouteKey = nextKey;
        void this.mountRoute(state.route);
      }
    });

    const initialRoute = router.start();
    currentRouteKey = toRouteKey(initialRoute);
    await this.mountRoute(initialRoute);
  }

  private async mountRoute(route: RouteState): Promise<void> {
    const token = ++this.renderToken;
    this.activeView?.destroy();
    this.activeView = null;
    this.cleanupBackBtn?.();
    this.cleanupBackBtn = null;

    let nextView: Component;

    if (route.flow === 'home') {
      const { HomeView } = await import('../features/home/HomeView');
      nextView = new HomeView();
    } else if (route.flow === 'quiz') {
      const { AssessmentView } = await import('../features/assessment/AssessmentView');
      nextView = new AssessmentView();
    } else if (route.flow === 'result') {
      const { BasicResultView } = await import('../features/basic-result/BasicResultView');
      nextView = new BasicResultView();
    } else if (route.flow === 'inner_world') {
      const { InnerWorldView } = await import('../features/inner-world/InnerWorldView');
      nextView = new InnerWorldView();
    } else {
      const { ComparisonView } = await import('../features/comparison/ComparisonView');
      nextView = new ComparisonView(route.comparisonRequestId);
    }

    if (token !== this.renderToken) {
      nextView.destroy();
      return;
    }

    if (route.flow !== 'home') {
      this.cleanupBackBtn = telegramService.setBackButton(true, () => {
        router.navigate({ flow: 'home', comparisonRequestId: null });
      });
    } else {
      telegramService.setBackButton(false);
    }

    this.activeView = nextView.mount(this.frameEl);
  }

  destroy(): void {
    this.unsubscribeStore?.();
    this.unsubscribeStore = null;
    this.cleanupBackBtn?.();
    this.cleanupBackBtn = null;
    this.activeView?.destroy();
    this.activeView = null;
    router.destroy();
  }
}
