import { clearChildren } from '../utils/dom';
import { Component } from './Component';

export interface OverlayAction {
  label: string;
  onClick: () => void;
  variant?: 'primary' | 'ghost';
}

export interface OverlayStateConfig {
  title: string;
  description?: string;
  primaryAction?: OverlayAction;
  secondaryAction?: OverlayAction;
}

export class StateOverlay extends Component {
  private titleEl: HTMLHeadingElement;
  private descEl: HTMLParagraphElement;
  private pulseEl: HTMLDivElement;
  private actionsEl: HTMLDivElement;

  constructor() {
    super('div', 'state-overlay');
    this.element.setAttribute('role', 'status');
    this.element.setAttribute('aria-live', 'polite');
    this.element.hidden = true;

    this.pulseEl = document.createElement('div');
    this.pulseEl.className = 'state-pulse';
    this.pulseEl.setAttribute('aria-hidden', 'true');

    this.titleEl = document.createElement('h2');
    this.titleEl.className = 'state-overlay-title';

    this.descEl = document.createElement('p');
    this.descEl.className = 'state-overlay-desc';

    this.actionsEl = document.createElement('div');
    this.actionsEl.className = 'state-overlay-actions';
  }

  protected render(): void {
    clearChildren(this.element);
    this.element.append(this.pulseEl, this.titleEl, this.descEl, this.actionsEl);
  }

  showLoading(title: string, description?: string): void {
    this.element.hidden = false;
    this.pulseEl.hidden = false;
    this.titleEl.textContent = title;
    this.descEl.textContent = description ?? '';
    this.descEl.hidden = !description;
    clearChildren(this.actionsEl);
    this.actionsEl.hidden = true;
  }

  showMessage(config: OverlayStateConfig): void {
    this.element.hidden = false;
    this.pulseEl.hidden = true;
    this.titleEl.textContent = config.title;
    this.descEl.textContent = config.description ?? '';
    this.descEl.hidden = !config.description;
    clearChildren(this.actionsEl);

    const actions = [config.primaryAction, config.secondaryAction].filter(
      (action): action is OverlayAction => Boolean(action),
    );

    if (actions.length === 0) {
      this.actionsEl.hidden = true;
      return;
    }

    this.actionsEl.hidden = false;
    for (const action of actions) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = action.variant === 'ghost' ? 'ghost-btn' : 'primary-btn primary-btn--center';
      btn.textContent = action.label;
      btn.addEventListener('click', action.onClick);
      this.actionsEl.appendChild(btn);
    }
  }

  hide(): void {
    this.element.hidden = true;
  }
}
