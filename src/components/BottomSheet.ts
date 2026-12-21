import { clearChildren } from '../utils/dom';
import { Component } from './Component';

export interface BottomSheetOptions {
  title: string;
  onClose?: () => void;
}

export class BottomSheet extends Component {
  private readonly titleText: string;
  private readonly onCloseCallback?: () => void;
  private backdropEl!: HTMLDivElement;
  private sheetEl!: HTMLDivElement;
  private listEl!: HTMLDivElement;
  private openState = false;

  constructor(options: BottomSheetOptions) {
    super('div', 'bottom-sheet-root');
    this.titleText = options.title;
    this.onCloseCallback = options.onClose;
  }

  protected render(): void {
    clearChildren(this.element);

    this.backdropEl = document.createElement('div');
    this.backdropEl.className = 'toc-backdrop';
    this.backdropEl.hidden = true;

    this.sheetEl = document.createElement('div');
    this.sheetEl.className = 'toc-sheet';
    this.sheetEl.hidden = true;
    this.sheetEl.setAttribute('role', 'dialog');
    this.sheetEl.setAttribute('aria-modal', 'true');
    this.sheetEl.setAttribute('aria-label', this.titleText);

    const handle = document.createElement('div');
    handle.className = 'toc-handle';
    handle.setAttribute('aria-hidden', 'true');

    const head = document.createElement('div');
    head.className = 'toc-head';

    const title = document.createElement('span');
    title.textContent = this.titleText;

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'subtle-link-btn';
    closeBtn.textContent = 'بستن';
    this.on(closeBtn, 'click', () => {
      this.close();
    });

    head.append(title, closeBtn);

    this.listEl = document.createElement('div');
    this.listEl.className = 'toc-list';

    this.sheetEl.append(handle, head, this.listEl);
    this.element.append(this.backdropEl, this.sheetEl);

    this.on(this.backdropEl, 'click', () => {
      this.close();
    });

    this.on(document, 'keydown', (event) => {
      if (this.openState && event instanceof KeyboardEvent && event.key === 'Escape') {
        this.close();
      }
    });
  }

  get contentContainer(): HTMLDivElement {
    return this.listEl;
  }

  get isOpen(): boolean {
    return this.openState;
  }

  open(): void {
    this.openState = true;
    this.backdropEl.hidden = false;
    this.sheetEl.hidden = false;
  }

  close(): void {
    if (!this.openState) {
      return;
    }
    this.openState = false;
    this.backdropEl.hidden = true;
    this.sheetEl.hidden = true;
    this.onCloseCallback?.();
  }
}
