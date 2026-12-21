import { clearChildren, createSvgIcon } from '../utils/dom';
import { formatFraction } from '../utils/numbers';
import { Component } from './Component';

export interface CleanPagerOptions {
  prevLabel?: string;
  nextLabel?: string;
  onPrev: () => void;
  onNext: () => void;
}

export class CleanPager extends Component {
  private prevBtn: HTMLButtonElement;
  private nextBtn: HTMLButtonElement;
  private labelEl: HTMLSpanElement;
  private readonly options: CleanPagerOptions;

  constructor(options: CleanPagerOptions) {
    super('nav', 'clean-pager');
    this.options = options;
    this.element.setAttribute('aria-label', 'صفحه‌بندی');

    this.prevBtn = document.createElement('button');
    this.prevBtn.type = 'button';
    this.prevBtn.className = 'clean-pager-btn';
    this.prevBtn.append(
      createSvgIcon(['M9 18l6-6-6-6']),
      document.createTextNode(options.prevLabel ?? 'قبلی'),
    );

    this.labelEl = document.createElement('span');
    this.labelEl.className = 'clean-pager-label';

    this.nextBtn = document.createElement('button');
    this.nextBtn.type = 'button';
    this.nextBtn.className = 'clean-pager-btn';
    this.nextBtn.append(
      document.createTextNode(options.nextLabel ?? 'بعدی'),
      createSvgIcon(['M15 18l-6-6 6-6']),
    );
  }

  protected render(): void {
    clearChildren(this.element);
    this.on(this.prevBtn, 'click', () => {
      this.options.onPrev();
    });
    this.on(this.nextBtn, 'click', () => {
      this.options.onNext();
    });
    this.element.append(this.prevBtn, this.labelEl, this.nextBtn);
  }

  update(currentOneBased: number, total: number): void {
    this.prevBtn.disabled = currentOneBased <= 1;
    this.nextBtn.disabled = currentOneBased >= total;
    this.labelEl.textContent = formatFraction(Math.max(1, currentOneBased), Math.max(1, total));
  }
}
