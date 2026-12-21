import type { RuntimeConfig } from '../app/config';
import type { RouteState } from '../types/domain.types';

export interface AppState {
  route: RouteState;
  config: RuntimeConfig | null;
  userFirstName: string | null;
}

type Listener = (state: AppState) => void;

class Store {
  private state: AppState = {
    route: { flow: 'home', comparisonRequestId: null },
    config: null,
    userFirstName: null,
  };

  private listeners = new Set<Listener>();

  getState(): AppState {
    return this.state;
  }

  setState(patch: Partial<AppState>): void {
    this.state = {
      ...this.state,
      ...patch,
    };
    for (const listener of this.listeners) {
      listener(this.state);
    }
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }
}

export const appStore = new Store();
