import '../../styles/reader.css';
import './basic-result.css';
import { fetchBasicResult } from '../../api/assessment.api';
import { ApiError } from '../../api/client';
import { createTelegramOrder } from '../../api/order.api';
import { router } from '../../app/router';
import analysisImageUrl from '../../assets/images/analysis_image.webp';
import { CleanPager } from '../../components/CleanPager';
import { Component } from '../../components/Component';
import { extractCognitiveNodes, RadarChart } from '../../components/RadarChart';
import { StateOverlay } from '../../components/StateOverlay';
import { readLocalJson, STORAGE_KEYS, writeLocalJson } from '../../services/storage';
import { telegramService } from '../../services/telegram';
import type { ReceiveResultResponse } from '../../types/api.types';
import type { CachedReport } from '../../types/domain.types';
import { clearChildren, createSvgIcon } from '../../utils/dom';
import { formatSafeProse } from '../../utils/sanitize';
import { attachHorizontalSwipe } from '../../utils/swipe';
import { parseBasicReport, type ReportChapter } from './parseBasicReport';

function isValidCachedReport(raw: unknown): raw is CachedReport {
  if (!raw || typeof raw !== 'object') {
    return false;
  }
  const obj = raw as Record<string, unknown>;
  return 'report_text' in obj && (typeof obj.report_text === 'string' || obj.report_text === null);
}

export class BasicResultView extends Component {
  private chapters: ReportChapter[] = [];
  private activeTab: 'story' | 'map' = 'story';
  private slideIndex = 0;
  private isOrdering = false;

  private readonly overlay = new StateOverlay();
  private radarChart: RadarChart | null = null;
  private pager!: CleanPager;

  private horizonEl!: HTMLDivElement;
  private horizonImgEl!: HTMLImageElement;
  private tabButtons: HTMLButtonElement[] = [];
  private storyPaneEl!: HTMLElement;
  private mapPaneEl!: HTMLElement;
  private orderBtn: HTMLButtonElement | null = null;

  constructor() {
    super('section', 'view view--reader');
    this.element.setAttribute('aria-label', 'تحلیل پایه');
    this.registerChild(this.overlay);
  }

  protected render(): void {
    clearChildren(this.element);

    this.horizonEl = document.createElement('div');
    this.horizonEl.className = 'reader-horizon';
    this.horizonEl.setAttribute('aria-hidden', 'true');

    this.horizonImgEl = document.createElement('img');
    this.horizonImgEl.src = analysisImageUrl;
    this.horizonImgEl.alt = '';
    this.horizonImgEl.className = 'reader-horizon-img';

    const scrim = document.createElement('div');
    scrim.className = 'reader-horizon-scrim';
    this.horizonEl.append(this.horizonImgEl, scrim);

    const header = document.createElement('header');
    header.className = 'clean-header clean-header--floating';

    const backBtn = document.createElement('button');
    backBtn.type = 'button';
    backBtn.className = 'back-link';
    backBtn.id = 'btn-result-home';
    const backSpan = document.createElement('span');
    backSpan.textContent = 'خانه';
    backBtn.append(createSvgIcon(['M9 18l6-6-6-6']), backSpan);
    this.on(backBtn, 'click', () => {
      router.navigate({ flow: 'home', comparisonRequestId: null });
    });

    const tabs = document.createElement('div');
    tabs.className = 'underline-tabs';
    tabs.setAttribute('role', 'tablist');
    tabs.setAttribute('aria-label', 'نمای تحلیل');

    const storyTab = this.createTabButton('story', 'روایت');
    const mapTab = this.createTabButton('map', 'نقشه ذهن');
    this.tabButtons = [storyTab, mapTab];
    tabs.append(storyTab, mapTab);

    header.append(backBtn, tabs);

    this.storyPaneEl = document.createElement('main');
    this.storyPaneEl.className = 'reader-scroll reader-scroll--masked';
    this.storyPaneEl.id = 'result-story-pane';
    this.storyPaneEl.tabIndex = 0;

    this.mapPaneEl = document.createElement('main');
    this.mapPaneEl.className = 'reader-scroll reader-scroll--compact';
    this.mapPaneEl.id = 'result-map-pane';
    this.mapPaneEl.hidden = true;

    this.pager = new CleanPager({
      onPrev: () => {
        if (this.slideIndex > 0) {
          this.slideIndex -= 1;
          this.renderActiveView();
        }
      },
      onNext: () => {
        if (this.slideIndex < this.chapters.length - 1) {
          this.slideIndex += 1;
          this.renderActiveView();
        }
      },
    });
    this.registerChild(this.pager);

    this.overlay.mount(this.element);
    this.element.append(this.horizonEl, header, this.storyPaneEl, this.mapPaneEl);
    this.pager.mount(this.element);

    const detachSwipe = attachHorizontalSwipe(this.storyPaneEl, {
      onNext: () => {
        if (this.activeTab === 'story' && this.slideIndex < this.chapters.length - 1) {
          this.slideIndex += 1;
          this.renderActiveView();
        }
      },
      onPrev: () => {
        if (this.activeTab === 'story' && this.slideIndex > 0) {
          this.slideIndex -= 1;
          this.renderActiveView();
        }
      },
    });
    this.addCleanup(detachSwipe);

    void this.loadResult();
  }

  private createTabButton(tabId: 'story' | 'map', label: string): HTMLButtonElement {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `underline-tab ${tabId === 'story' ? 'is-active' : ''}`;
    btn.dataset.resultTab = tabId;
    btn.setAttribute('role', 'tab');
    btn.setAttribute('aria-selected', String(tabId === 'story'));
    btn.textContent = label;

    this.on(btn, 'click', () => {
      this.activeTab = tabId;
      this.renderActiveView();
    });
    return btn;
  }

  private async loadResult(): Promise<void> {
    const controller = this.createController();
    this.overlay.showLoading('در حال دریافت تحلیل شخصیت...');

    try {
      const data = await fetchBasicResult(
        { init_data: telegramService.getInitData() },
        { signal: controller.signal },
      );
      if (this.isDestroyed) {
        return;
      }

      writeLocalJson(STORAGE_KEYS.MENTAL_ANALYSIS, data);
      this.hydrateResult(data);
    } catch (error) {
      if (this.isDestroyed) {
        return;
      }

      const apiErr = error instanceof ApiError ? error : null;
      const shouldTryCache =
        apiErr?.kind === 'network' || apiErr?.kind === 'timeout' || apiErr?.kind === 'server_error';

      if (shouldTryCache) {
        const cached = readLocalJson(STORAGE_KEYS.MENTAL_ANALYSIS);
        if (isValidCachedReport(cached) && cached.report_text) {
          this.hydrateResult(cached);
          return;
        }
      }

      if (apiErr?.kind === 'not_found') {
        this.overlay.showMessage({
          title: 'تحلیلی برای نمایش یافت نشد',
          description: 'اگر هنوز آزمون شخصیت را تکمیل نکرده‌اید، می‌توانید همین حالا آزمون را شروع کنید.',
          primaryAction: {
            label: 'شروع آزمون',
            onClick: () => {
              router.navigate({ flow: 'quiz', comparisonRequestId: null });
            },
          },
          secondaryAction: {
            label: 'بازگشت به خانه',
            variant: 'ghost',
            onClick: () => {
              router.navigate({ flow: 'home', comparisonRequestId: null });
            },
          },
        });
        return;
      }

      this.overlay.showMessage({
        title: 'خطا در دریافت تحلیل پایه',
        description: apiErr?.userMessage ?? 'دریافت اطلاعات با مشکل مواجه شد.',
        primaryAction: {
          label: 'تلاش مجدد',
          onClick: () => {
            void this.loadResult();
          },
        },
        secondaryAction: {
          label: 'بازگشت به خانه',
          variant: 'ghost',
          onClick: () => {
            router.navigate({ flow: 'home', comparisonRequestId: null });
          },
        },
      });
    }
  }

  private hydrateResult(data: ReceiveResultResponse | CachedReport): void {
    const rawReport = data.report_text?.trim() ?? '';
    this.chapters = parseBasicReport(rawReport);

    if (this.chapters.length === 0) {
      this.overlay.showMessage({
        title: 'تحلیل در حال تکمیل است',
        description: 'متن تحلیل شما هنوز نهایی نشده است. لطفاً کمی بعد دوباره بررسی کنید.',
        primaryAction: {
          label: 'تلاش مجدد',
          onClick: () => {
            void this.loadResult();
          },
        },
        secondaryAction: {
          label: 'بازگشت به خانه',
          variant: 'ghost',
          onClick: () => {
            router.navigate({ flow: 'home', comparisonRequestId: null });
          },
        },
      });
      return;
    }

    const nodes = extractCognitiveNodes(data.sakinorva_result);
    const mapTab = this.tabButtons.find((b) => b.dataset.resultTab === 'map');

    if (this.radarChart) {
      this.radarChart.destroy();
      this.radarChart = null;
    }
    clearChildren(this.mapPaneEl);

    if (nodes.length === 8) {
      if (mapTab) {
        mapTab.hidden = false;
      }
      this.radarChart = new RadarChart(nodes);
      this.registerChild(this.radarChart);
      this.radarChart.mount(this.mapPaneEl);
    } else {
      if (mapTab) {
        mapTab.hidden = true;
      }
      this.activeTab = 'story';
    }

    this.slideIndex = 0;
    this.overlay.hide();
    this.renderActiveView();
  }

  private renderActiveView(): void {
    const isMap = this.activeTab === 'map' && this.radarChart !== null;

    this.storyPaneEl.hidden = isMap;
    this.mapPaneEl.hidden = !isMap;
    this.pager.element.hidden = isMap;
    this.horizonEl.classList.toggle('is-dimmed', isMap);

    for (const btn of this.tabButtons) {
      const selected = btn.dataset.resultTab === (isMap ? 'map' : 'story');
      btn.classList.toggle('is-active', selected);
      btn.setAttribute('aria-selected', String(selected));
    }

    if (isMap) {
      this.radarChart?.scheduleDraw();
      return;
    }

    this.horizonImgEl.style.objectPosition = `center ${44 + Math.min(20, this.slideIndex * 4)}%`;
    this.storyPaneEl.scrollTop = 0;
    clearChildren(this.storyPaneEl);

    const chapter = this.chapters[this.slideIndex];
    if (chapter) {
      const article = document.createElement('article');
      article.className = 'prose-page';

      const heading = document.createElement('h2');
      heading.className = 'display-title';
      heading.textContent = chapter.title;
      article.appendChild(heading);

      if (chapter.lead) {
        const leadEl = document.createElement('p');
        leadEl.className = 'prose-lead';
        leadEl.innerHTML = formatSafeProse(chapter.lead);
        article.appendChild(leadEl);
      }

      for (const para of chapter.paragraphs) {
        const p = document.createElement('p');
        p.className = 'prose-p';
        p.innerHTML = formatSafeProse(para);
        article.appendChild(p);
      }

      if (chapter.quote) {
        const quote = document.createElement('blockquote');
        quote.className = 'editorial-pause';
        quote.innerHTML = formatSafeProse(chapter.quote);
        article.appendChild(quote);
      }

      this.storyPaneEl.appendChild(article);
    }

    if (this.slideIndex === this.chapters.length - 1) {
      const ctaBox = document.createElement('div');
      ctaBox.className = 'result-cta-box';

      const ctaNote = document.createElement('p');
      ctaNote.className = 'result-cta-note';
      ctaNote.textContent =
        'برای دریافت تحلیل عمیق ۱۲بخشی «جهان درون شما»، فاکتور پرداخت به گفت‌وگوی ربات ارسال می‌شود.';

      const orderBtn = document.createElement('button');
      orderBtn.type = 'button';
      orderBtn.className = 'primary-btn primary-btn--center';
      orderBtn.id = 'btn-order-inner-world';
      orderBtn.textContent = 'دریافت تحلیل کامل جهان درون';
      orderBtn.addEventListener('click', () => {
        void this.handleCreateOrder();
      });
      this.orderBtn = orderBtn;

      ctaBox.append(ctaNote, this.orderBtn);
      this.storyPaneEl.appendChild(ctaBox);
    }

    this.pager.update(this.slideIndex + 1, this.chapters.length);
  }

  private async handleCreateOrder(): Promise<void> {
    const orderButton = this.orderBtn;
    if (this.isOrdering || !orderButton) {
      return;
    }

    this.isOrdering = true;
    orderButton.disabled = true;
    orderButton.textContent = 'در حال ارسال فاکتور به ربات...';
    const controller = this.createController();

    try {
      const result = await createTelegramOrder(
        { init_data: telegramService.getInitData() },
        { signal: controller.signal },
      );

      if (this.isDestroyed) {
        return;
      }

      telegramService.haptic('success');
      if (result.success) {
        await telegramService.showAlert(
          'فاکتور پرداخت به چت ربات تلگرام شما ارسال شد. پس از تکمیل پرداخت، نسخه کامل «جهان درون شما» فعال می‌شود.',
        );
      } else {
        await telegramService.showAlert(result.message || 'ثبت سفارش با مشکل مواجه شد.');
      }
    } catch (error) {
      if (this.isDestroyed) {
        return;
      }
      telegramService.haptic('error');
      const message =
        error instanceof ApiError
          ? error.userMessage
          : 'ارسال فاکتور پرداخت انجام نشد. لطفاً دوباره تلاش کنید.';
      await telegramService.showAlert(message);
    } finally {
      this.isOrdering = false;
      if (!this.isDestroyed) {
        orderButton.disabled = false;
        orderButton.textContent = 'دریافت تحلیل کامل جهان درون';
      }
    }
  }
}
