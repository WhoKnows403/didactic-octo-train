import '../../styles/reader.css';
import './comparison.css';
import { ApiError } from '../../api/client';
import { fetchComparisonResult } from '../../api/comparison.api';
import { router } from '../../app/router';
import comparisonBgUrl from '../../assets/images/comparison_analysis.webp';
import { Component } from '../../components/Component';
import { StateOverlay } from '../../components/StateOverlay';
import { telegramService } from '../../services/telegram';
import { clearChildren, createSvgIcon } from '../../utils/dom';
import { formatSafeProse } from '../../utils/sanitize';
import {
  type ComparisonLensId,
  parseComparison,
  type ParsedComparison,
} from './parseComparison';

interface WaveParams {
  freqB: number;
  phase: number;
  ampA: number;
  ampB: number;
}

const WAVE_PARAMS: Record<ComparisonLensId, WaveParams> = {
  synergy: { freqB: 0.022, phase: 0.5, ampA: 24, ampB: 22 },
  rhythm: { freqB: 0.04, phase: 1.8, ampA: 25, ampB: 15 },
  friction: { freqB: 0.026, phase: 3.1, ampA: 24, ampB: 24 },
};

const LENS_TABS: Array<{ id: ComparisonLensId; label: string }> = [
  { id: 'synergy', label: 'هم‌افزایی' },
  { id: 'rhythm', label: 'تفاوت ریتم' },
  { id: 'friction', label: 'نقاط مراقبت' },
];

export class ComparisonView extends Component {
  private readonly comparisonRequestId: number | null;
  private parsed: ParsedComparison | null = null;
  private activeLens: ComparisonLensId = 'synergy';

  private readonly overlay = new StateOverlay();
  private namesEl!: HTMLSpanElement;
  private waveCanvas!: HTMLCanvasElement;
  private tabsWrapper!: HTMLDivElement;
  private tabButtons: HTMLButtonElement[] = [];
  private articleEl!: HTMLElement;

  private rafId: number | null = null;
  private animTime = 0;

  constructor(comparisonRequestId: number | null) {
    super('section', 'view view--reader');
    this.comparisonRequestId = comparisonRequestId;
    this.element.setAttribute('aria-label', 'مقایسه دو ذهن');
    this.registerChild(this.overlay);

    this.addCleanup(() => {
      if (this.rafId !== null) {
        window.cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
    });
  }

  protected render(): void {
    clearChildren(this.element);

    const horizon = document.createElement('div');
    horizon.className = 'reader-horizon reader-horizon--comparison';
    horizon.setAttribute('aria-hidden', 'true');

    const img = document.createElement('img');
    img.src = comparisonBgUrl;
    img.alt = '';
    img.className = 'reader-horizon-img reader-horizon-img--cmp';

    const scrim = document.createElement('div');
    scrim.className = 'reader-horizon-scrim reader-horizon-scrim--cmp';
    horizon.append(img, scrim);

    const header = document.createElement('header');
    header.className = 'clean-header clean-header--floating';

    const backBtn = document.createElement('button');
    backBtn.type = 'button';
    backBtn.className = 'back-link';
    backBtn.id = 'btn-comparison-home';
    const backSpan = document.createElement('span');
    backSpan.textContent = 'خانه';
    backBtn.append(createSvgIcon(['M9 18l6-6-6-6']), backSpan);
    this.on(backBtn, 'click', () => {
      router.navigate({ flow: 'home', comparisonRequestId: null });
    });

    this.namesEl = document.createElement('span');
    this.namesEl.className = 'header-names';
    header.append(backBtn, this.namesEl);

    const scroll = document.createElement('main');
    scroll.className = 'reader-scroll reader-scroll--cmp';

    const waveStage = document.createElement('div');
    waveStage.className = 'borderless-wave-stage';
    this.waveCanvas = document.createElement('canvas');
    this.waveCanvas.className = 'comparison-wave-canvas';
    this.waveCanvas.setAttribute('aria-hidden', 'true');
    waveStage.appendChild(this.waveCanvas);

    this.tabsWrapper = document.createElement('div');
    this.tabsWrapper.className = 'underline-tabs underline-tabs--full';
    this.tabsWrapper.setAttribute('role', 'tablist');
    this.tabsWrapper.setAttribute('aria-label', 'زاویه تعامل');

    this.tabButtons = LENS_TABS.map((tab) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `underline-tab ${tab.id === this.activeLens ? 'is-active' : ''}`;
      btn.dataset.lens = tab.id;
      btn.setAttribute('role', 'tab');
      btn.setAttribute('aria-selected', String(tab.id === this.activeLens));
      btn.textContent = tab.label;
      this.on(btn, 'click', () => {
        this.activeLens = tab.id;
        this.renderContent();
      });
      this.tabsWrapper.appendChild(btn);
      return btn;
    });

    this.articleEl = document.createElement('article');
    this.articleEl.className = 'prose-page';
    this.articleEl.id = 'comparison-lens-article';

    scroll.append(waveStage, this.tabsWrapper, this.articleEl);
    this.overlay.mount(this.element);
    this.element.append(horizon, header, scroll);

    void this.loadComparison();
  }

  private async loadComparison(): Promise<void> {
    if (this.comparisonRequestId === null) {
      this.overlay.showMessage({
        title: 'شناسه مقایسه مشخص نیست',
        description:
          'برای مشاهده تحلیل مقایسه دو ذهن، لطفاً از طریق دکمه «مشاهده مقایسه» در ربات تلگرام وارد شوید.',
        primaryAction: {
          label: 'بازگشت به خانه',
          onClick: () => {
            router.navigate({ flow: 'home', comparisonRequestId: null });
          },
        },
      });
      return;
    }

    const controller = this.createController();
    this.overlay.showLoading('در حال دریافت تحلیل مقایسه دو ذهن...');

    try {
      const res = await fetchComparisonResult(
        {
          init_data: telegramService.getInitData(),
          comparison_request_id: this.comparisonRequestId,
        },
        { signal: controller.signal },
      );

      if (this.isDestroyed) {
        return;
      }

      const parsed = parseComparison(res.comparison_result);
      if (parsed.sections.length === 0) {
        this.showNotFoundState();
        return;
      }

      this.parsed = parsed;
      const firstSection = parsed.sections[0];
      if (firstSection) {
        this.activeLens = firstSection.lens;
      }
      this.overlay.hide();
      this.renderNames(parsed.initiatorName, parsed.partnerName);
      this.renderContent();
      this.startWaveLoop();
    } catch (error) {
      if (this.isDestroyed) {
        return;
      }
      const apiErr = error instanceof ApiError ? error : null;
      if (apiErr?.kind === 'not_found') {
        this.showNotFoundState();
        return;
      }
      this.overlay.showMessage({
        title: 'خطا در دریافت مقایسه',
        description: apiErr?.userMessage ?? 'دریافت تحلیل مقایسه با مشکل مواجه شد.',
        primaryAction: {
          label: 'تلاش مجدد',
          onClick: () => {
            void this.loadComparison();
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

  private showNotFoundState(): void {
    this.overlay.showMessage({
      title: 'مقایسه‌ای یافت نشد',
      description: 'ممکن است این مقایسه هنوز کامل نشده باشد یا لینک معتبر نباشد.',
      primaryAction: {
        label: 'بازگشت به خانه',
        onClick: () => {
          router.navigate({ flow: 'home', comparisonRequestId: null });
        },
      },
    });
  }

  private renderNames(nameA: string, nameB: string): void {
    clearChildren(this.namesEl);
    const spanA = document.createElement('span');
    spanA.className = 'name-a';
    spanA.textContent = nameA;

    const sep = document.createElement('span');
    sep.className = 'name-sep';
    sep.textContent = '×';

    const spanB = document.createElement('span');
    spanB.className = 'name-b';
    spanB.textContent = nameB;

    this.namesEl.append(spanA, sep, spanB);
  }

  private renderContent(): void {
    if (!this.parsed) {
      return;
    }

    const availableLenses = new Set(this.parsed.sections.map((s) => s.lens));
    const hasMultipleLenses = availableLenses.size > 1;
    this.tabsWrapper.hidden = !hasMultipleLenses;

    if (hasMultipleLenses && !availableLenses.has(this.activeLens)) {
      const fallback = this.parsed.sections[0]?.lens;
      if (fallback) {
        this.activeLens = fallback;
      }
    }

    for (const btn of this.tabButtons) {
      const lens = btn.dataset.lens as ComparisonLensId;
      btn.hidden = hasMultipleLenses && !availableLenses.has(lens);
      const selected = lens === this.activeLens;
      btn.classList.toggle('is-active', selected);
      btn.setAttribute('aria-selected', String(selected));
    }

    const visibleSections = hasMultipleLenses
      ? this.parsed.sections.filter((s) => s.lens === this.activeLens)
      : this.parsed.sections;

    clearChildren(this.articleEl);

    for (const section of visibleSections) {
      const block = document.createElement('div');
      block.className = 'comparison-section-block';

      const heading = document.createElement('h2');
      heading.className = 'display-title';
      heading.textContent = section.title;
      block.appendChild(heading);

      section.paragraphs.forEach((para, idx) => {
        const p = document.createElement('p');
        p.className = idx === 0 ? 'prose-lead' : 'prose-p';
        p.innerHTML = formatSafeProse(para);
        block.appendChild(p);
      });

      this.articleEl.appendChild(block);
    }

    if (this.parsed.hasDeepDiveFooter) {
      const ctaBox = document.createElement('div');
      ctaBox.className = 'comparison-cta-box';

      const ctaNote = document.createElement('p');
      ctaNote.className = 'comparison-cta-note';
      ctaNote.textContent =
        'اگر برای کشف عمیق‌تر لایه‌های پنهان خود کنجکاو هستید، «جهان درون شما» دقیقاً برای ادامه همین مسیر طراحی شده است.';

      const ctaBtn = document.createElement('button');
      ctaBtn.type = 'button';
      ctaBtn.className = 'primary-btn primary-btn--center';
      ctaBtn.id = 'btn-cmp-open-inner';
      ctaBtn.textContent = 'ورود به جهان درون شما';
      this.on(ctaBtn, 'click', () => {
        router.navigate({ flow: 'inner_world', comparisonRequestId: null });
      });

      ctaBox.append(ctaNote, ctaBtn);
      this.articleEl.appendChild(ctaBox);
    }
  }

  private startWaveLoop(): void {
    const prefersReducedMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const tick = (): void => {
      if (this.isDestroyed) {
        return;
      }
      this.animTime += 0.016;
      this.drawWaves();
      if (!prefersReducedMotion) {
        this.rafId = window.requestAnimationFrame(tick);
      }
    };

    tick();
  }

  private drawWaves(): void {
    const parent = this.waveCanvas.parentElement;
    if (!parent) {
      return;
    }
    const rect = parent.getBoundingClientRect();
    if (!rect.width || !rect.height) {
      return;
    }

    const ctx = this.waveCanvas.getContext('2d');
    if (!ctx) {
      return;
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const targetWidth = Math.round(rect.width * dpr);
    const targetHeight = Math.round(rect.height * dpr);
    if (this.waveCanvas.width !== targetWidth || this.waveCanvas.height !== targetHeight) {
      this.waveCanvas.width = targetWidth;
      this.waveCanvas.height = targetHeight;
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const w = rect.width;
    const h = rect.height;
    const cy = h * 0.55;
    ctx.clearRect(0, 0, w, h);

    const params = WAVE_PARAMS[this.activeLens];

    ctx.beginPath();
    for (let x = 0; x <= w; x += 3) {
      const env = Math.sin((x / w) * Math.PI);
      const yA = cy + Math.sin(x * 0.022 + this.animTime * 1.1) * params.ampA * env;
      if (x === 0) {
        ctx.moveTo(x, yA);
      } else {
        ctx.lineTo(x, yA);
      }
    }
    ctx.strokeStyle = '#D8AF7B';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    ctx.beginPath();
    for (let x = 0; x <= w; x += 3) {
      const env = Math.sin((x / w) * Math.PI);
      const yB =
        cy + Math.sin(x * params.freqB + this.animTime * 1.1 + params.phase) * params.ampB * env;
      if (x === 0) {
        ctx.moveTo(x, yB);
      } else {
        ctx.lineTo(x, yB);
      }
    }
    ctx.strokeStyle = '#8DA88B';
    ctx.lineWidth = 1.8;
    ctx.stroke();
  }
}
