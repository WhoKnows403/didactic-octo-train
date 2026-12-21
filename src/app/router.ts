import { appStore } from '../state/store';
import type { RouteId, RouteState } from '../types/domain.types';

const VALID_FLOWS = new Set<RouteId>(['home', 'quiz', 'result', 'inner_world', 'comparison']);

export function parseRouteFromSearch(search: string): RouteState {
  const params = new URLSearchParams(search);
  const rawFlow = params.get('flow');
  const flow: RouteId =
    rawFlow && VALID_FLOWS.has(rawFlow as RouteId) ? (rawFlow as RouteId) : 'home';

  const rawComparisonId = params.get('comparison_request_id');
  let comparisonRequestId: number | null = null;
  if (rawComparisonId && /^\d+$/.test(rawComparisonId.trim())) {
    const parsed = Number(rawComparisonId.trim());
    if (Number.isSafeInteger(parsed) && parsed > 0) {
      comparisonRequestId = parsed;
    }
  }

  return { flow, comparisonRequestId };
}

export function buildSearchForRoute(route: RouteState): string {
  const params = new URLSearchParams();
  if (route.flow !== 'home') {
    params.set('flow', route.flow);
  }
  if (route.flow === 'comparison' && route.comparisonRequestId !== null) {
    params.set('comparison_request_id', String(route.comparisonRequestId));
  }
  const encoded = params.toString();
  return encoded ? `?${encoded}` : '';
}

export class Router {
  private onPopStateBound: () => void;

  constructor() {
    this.onPopStateBound = () => {
      const nextRoute = parseRouteFromSearch(window.location.search);
      appStore.setState({ route: nextRoute });
    };
  }

  start(): RouteState {
    const initial = parseRouteFromSearch(window.location.search);
    appStore.setState({ route: initial });
    window.addEventListener('popstate', this.onPopStateBound);
    return initial;
  }

  navigate(route: RouteState, replace = false): void {
    const nextSearch = buildSearchForRoute(route);
    const nextUrl = `${window.location.pathname}${nextSearch}`;
    if (replace) {
      window.history.replaceState(null, '', nextUrl);
    } else {
      window.history.pushState(null, '', nextUrl);
    }
    appStore.setState({ route });
  }

  destroy(): void {
    window.removeEventListener('popstate', this.onPopStateBound);
  }
}

export const router = new Router();
