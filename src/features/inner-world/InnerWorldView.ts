import '../../styles/reader.css';
import './inner-world.css';
import { ApiError } from '../../api/client';
import { fetchInnerWorldAnalysis } from '../../api/subscription.api';
import { router } from '../../app/router';
import fantasticImageUrl from '../../assets/images/fantastic.webp';
import innerWorldBgUrl from '../../assets/images/inner_world.webp';
import { BottomSheet } from '../../components/BottomSheet';
import { CleanPager } from '../../components/CleanPager';
import { Component } from '../../components/Component';
import { StateOverlay } from '../../components/StateOverlay';
import { readLocalJson, STORAGE_KEYS, writeLocalJson } from '../../services/storage';
import { telegramService } from '../../services/telegram';
import type { InnerWorldAnalysis, InnerWorldSection } from '../../types/api.types';
import { clearChildren, createSvgIcon } from '../../utils/dom';
import { formatFraction, toPersianDigits } from '../../utils/numbers';
import { formatSafeProse } from '../../utils/sanitize';
import { attachHorizontalSwipe } from '../../utils/swipe';
import { resolveSectionRole } from './sectionRegistry';

function isValidInnerWorldCache(raw: unknown): raw is InnerWorldAnalysis {
  if (!raw || typeof raw !== 'object') {
    return false;
  }
  const candidate = raw as Partial<InnerWorldAnalysis>;
  return Array.isArray(candidate.sections) && candidate.sections.length > 0;
}

function splitContentBlocks(content: string): {
  paragraphs: string[];
  bullets: string[];
} {
  const lines = content.replace(/\r\n?/g, '\n').split('\n');
  const paragraphs: string[] = [];
  const bullets: string[] = [];
  let buffer: string[] = [];

  const flushBuffer = (): void => {
    const text = buffer.join(' ').trim();
    if (text) {
      paragraphs.push(text);
    }
    buffer = [];
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      flushBuffer();
      continue;
    }

    if (/^[-•*]\s+/.test(line)) {
      flushBuffer();
      bullets.push(line.replace(/^[-•*]\s+/, '').trim());
    } else {
      buffer.push(line);
    }
  }
  flushBuffer();

  return { paragraphs, bullets };
}

export class InnerWorldView extends Component {
  private sections: InnerWorldSection[] = [];
  private activeIndex = 0;
  private completedTests: Record<string, boolean> = {};

  private readonly overlay = new StateOverlay();
  private tocBtn!: HTMLButtonElement;
  private tocLabelEl!: HTMLSpanElement;
  private scrollEl!: HTMLElement;
  private articleEl!: HTMLElement;
  private pager!: CleanPager;
  private tocSheet!: BottomSheet;

  constructor() {
    super('section', 'view view--reader');
    this.element.setAttribute('aria-label', 'جهان درون شما');
    this.registerChild(this.overlay);
    this.completedTests = this.loadCompletedTests();
  }

  private loadCompletedTests(): Record<string, boolean> {
    const raw = readLocalJson(STORAGE_KEYS.INNER_WORLD_TESTS);
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      return {};
    }
    const clean: Record<string, boolean> = {};
    for (const [k, v] of Object.entries(raw)) {
      if (typeof v === 'boolean') {
        clean[k] = v;
      }
    }
    return clean;
  }

  protected render(): void {
    clearChildren(this.element);

    const horizon = document.createElement('div');
    horizon.className = 'reader-horizon';
    horizon.setAttribute('aria-hidden', 'true');

    const img = document.createElement('img');
    img.src = innerWorldBgUrl;
    img.alt = '';
    img.className = 'reader-horizon-img reader-horizon-img--valley';

    const scrim = document.createElement('div');
    scrim.className = 'reader-horizon-scrim';
    horizon.append(img, scrim);

    const header = document.createElement('header');
    header.className = 'clean-header clean-header--floating';

    const backBtn = document.createElement('button');
    backBtn.type = 'button';
    backBtn.className = 'back-link';
    backBtn.id = 'btn-inner-home';
    const backSpan = document.createElement('span');
    backSpan.textContent = 'خانه';
    backBtn.append(createSvgIcon(['M9 18l6-6-6-6']), backSpan);
    this.on(backBtn, 'click', () => {
      router.navigate({ flow: 'home', comparisonRequestId: null });
    });

    this.tocBtn = document.createElement('button');
    this.tocBtn.type = 'button';
    this.tocBtn.className = 'toc-trigger';
    this.tocBtn.id = 'btn-open-toc';
    this.tocBtn.setAttribute('aria-expanded', 'false');

    this.tocLabelEl = document.createElement('span');
    this.tocLabelEl.id = 'inner-toc-label';
    this.tocBtn.append(this.tocLabelEl, createSvgIcon(['M6 9l6 6 6-6']));
    this.on(this.tocBtn, 'click', () => {
      this.openToc();
    });

    header.append(backBtn, this.tocBtn);

    this.scrollEl = document.createElement('main');
    this.scrollEl.className = 'reader-scroll reader-scroll--masked';
    this.scrollEl.id = 'inner-scroll';

    this.articleEl = document.createElement('article');
    this.articleEl.className = 'prose-page';
    this.articleEl.id = 'inner-chapter-body';
    this.scrollEl.appendChild(this.articleEl);

    this.pager = new CleanPager({
      onPrev: () => {
        if (this.activeIndex > 0) {
          this.activeIndex -= 1;
          this.renderChapter();
        }
      },
      onNext: () => {
        if (this.activeIndex < this.sections.length - 1) {
          this.activeIndex += 1;
          this.renderChapter();
        }
      },
    });
    this.registerChild(this.pager);

    this.tocSheet = new BottomSheet({
      title: 'فهرست جهان درون',
      onClose: () => {
        this.tocBtn.setAttribute('aria-expanded', 'false');
      },
    });
    this.registerChild(this.tocSheet);

    this.overlay.mount(this.element);
    this.element.append(horizon, header, this.scrollEl);
    this.pager.mount(this.element);
    this.tocSheet.mount(this.element);

    const detachSwipe = attachHorizontalSwipe(this.scrollEl, {
      onNext: () => {
        if (this.activeIndex < this.sections.length - 1) {
          this.activeIndex += 1;
          this.renderChapter();
        }
      },
      onPrev: () => {
        if (this.activeIndex > 0) {
          this.activeIndex -= 1;
          this.renderChapter();
        }
      },
    });
    this.addCleanup(detachSwipe);

    void this.loadSections();
  }

  private async loadSections(): Promise<void> {
    const controller = this.createController();
    this.overlay.showLoading('در حال آماده‌سازی فصل‌های جهان درون...');

    try {
      const res = await fetchInnerWorldAnalysis(
        { init_data: telegramService.getInitData() },
        { signal: controller.signal },
      );
      if (this.isDestroyed) {
        return;
      }

      const analysis = res.inner_world_analysis;
      if (analysis.sections.length === 0) {
        this.showEmptyState();
        return;
      }

      writeLocalJson(STORAGE_KEYS.INNER_WORLD, analysis);
      this.sections = analysis.sections;
      this.activeIndex = 0;
      this.overlay.hide();
      this.renderChapter();
    } catch (error) {
      if (this.isDestroyed) {
        return;
      }

      const apiErr = error instanceof ApiError ? error : null;
      const shouldTryCache =
        apiErr?.kind === 'network' || apiErr?.kind === 'timeout' || apiErr?.kind === 'server_error';

      if (shouldTryCache) {
        const cached = readLocalJson(STORAGE_KEYS.INNER_WORLD);
        if (isValidInnerWorldCache(cached)) {
          this.sections = cached.sections;
          this.activeIndex = 0;
          this.overlay.hide();
          this.renderChapter();
          return;
        }
      }

      if (apiErr?.kind === 'not_found') {
        this.showEmptyState();
        return;
      }

      this.overlay.showMessage({
        title: 'خطا در دریافت جهان درون',
        description: apiErr?.userMessage ?? 'دریافت فصل‌های تحلیل با مشکل مواجه شد.',
        primaryAction: {
          label: 'تلاش مجدد',
          onClick: () => {
            void this.loadSections();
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

  private showEmptyState(): void {
    this.overlay.showMessage({
      title: 'جهان درون شما هنوز فعال نشده است',
      description:
        'این بخش پس از ثبت سفارش تحلیل کامل در صفحه تحلیل پایه، آماده و در دسترس قرار می‌گیرد.',
      primaryAction: {
        label: 'مشاهده تحلیل پایه',
        onClick: () => {
          router.navigate({ flow: 'result', comparisonRequestId: null });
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

  private renderChapter(): void {
    const total = this.sections.length;
    const section = this.sections[this.activeIndex];
    if (!section || total === 0) {
      return;
    }

    this.scrollEl.scrollTop = 0;
    this.tocLabelEl.textContent = `فصل ${formatFraction(this.activeIndex + 1, total)}`;
    this.pager.update(this.activeIndex + 1, total);

    clearChildren(this.articleEl);
    const role = resolveSectionRole(section);

    const eyebrow = document.createElement('p');
    eyebrow.className = 'chapter-eyebrow';
    eyebrow.textContent = role.eyebrow;

    const title = document.createElement('h2');
    title.className = 'display-title';
    title.textContent = section.title;

    this.articleEl.append(eyebrow, title);

    if (role.mode === 'mirror') {
      const fig = document.createElement('figure');
      fig.className = 'article-figure';
      const figImg = document.createElement('img');
      figImg.src = fantasticImageUrl;
      figImg.alt = '';
      figImg.className = 'article-figure-img';
      const caption = document.createElement('figcaption');
      caption.textContent = 'بازتابی از نحوهٔ دیده شدن این الگو از بیرون';
      fig.append(figImg, caption);
      this.articleEl.appendChild(fig);
    }

    const { paragraphs, bullets } = splitContentBlocks(section.content);
    const firstPara = paragraphs[0];
    const restParas = paragraphs.slice(1);

    if (role.mode === 'scene' && firstPara) {
      const sceneCard = document.createElement('div');
      sceneCard.className = 'scene-card';
      const p = document.createElement('p');
      p.className = 'prose-lead';
      p.innerHTML = formatSafeProse(firstPara);
      sceneCard.appendChild(p);
      this.articleEl.appendChild(sceneCard);
    } else if (role.mode === 'quote' && firstPara && restParas.length === 0) {
      const quote = document.createElement('blockquote');
      quote.className = 'editorial-pause';
      quote.innerHTML = formatSafeProse(firstPara);
      this.articleEl.appendChild(quote);
    } else if (role.mode === 'question' && firstPara && restParas.length === 0) {
      const qBox = document.createElement('div');
      qBox.className = 'question-prompt-box';
      qBox.innerHTML = formatSafeProse(firstPara);
      this.articleEl.appendChild(qBox);
    } else if (firstPara) {
      const lead = document.createElement('p');
      lead.className = 'prose-lead';
      lead.innerHTML = formatSafeProse(firstPara);
      this.articleEl.appendChild(lead);
    }

    restParas.forEach((para, idx) => {
      const isLast = idx === restParas.length - 1;
      if (isLast && role.mode === 'quote') {
        const quote = document.createElement('blockquote');
        quote.className = 'editorial-pause';
        quote.innerHTML = formatSafeProse(para);
        this.articleEl.appendChild(quote);
      } else if (isLast && role.mode === 'question') {
        const qBox = document.createElement('div');
        qBox.className = 'question-prompt-box';
        qBox.innerHTML = formatSafeProse(para);
        this.articleEl.appendChild(qBox);
      } else {
        const p = document.createElement('p');
        p.className = 'prose-p';
        p.innerHTML = formatSafeProse(para);
        this.articleEl.appendChild(p);
      }
    });

    if (bullets.length > 0) {
      const list = document.createElement('ul');
      list.className = 'prose-list';
      for (const item of bullets) {
        const li = document.createElement('li');
        li.innerHTML = formatSafeProse(item);
        list.appendChild(li);
      }
      this.articleEl.appendChild(list);
    }

    if (role.mode === 'experiment') {
      const testKey = section.id || `sec_${this.activeIndex}`;
      const done = Boolean(this.completedTests[testKey]);
      const expBtn = document.createElement('button');
      expBtn.type = 'button';
      expBtn.className = 'experiment-row';
      expBtn.id = 'btn-exp-check';
      expBtn.setAttribute('aria-pressed', String(done));

      const circle = document.createElement('span');
      circle.className = 'exp-circle';
      circle.textContent = done ? '✓' : '';

      const textSpan = document.createElement('span');
      textSpan.className = 'exp-text';
      textSpan.textContent = done ? 'این آزمایش را انجام دادم' : 'پس از امتحان کردن، این بخش را علامت بزن';

      expBtn.append(circle, textSpan);
      expBtn.addEventListener('click', () => {
        const nextDone = !this.completedTests[testKey];
        this.completedTests[testKey] = nextDone;
        writeLocalJson(STORAGE_KEYS.INNER_WORLD_TESTS, this.completedTests);
        telegramService.haptic('selection');
        this.renderChapter();
      });

      this.articleEl.appendChild(expBtn);
    }
  }

  private openToc(): void {
    const list = this.tocSheet.contentContainer;
    clearChildren(list);

    this.sections.forEach((sec, idx) => {
      const item = document.createElement('button');
      item.type = 'button';
      item.className = `toc-item ${idx === this.activeIndex ? 'is-active' : ''}`;

      const num = document.createElement('span');
      num.className = 'toc-item-num';
      num.textContent = toPersianDigits(String(idx + 1).padStart(2, '0'));

      const label = document.createElement('span');
      label.textContent = sec.title;

      item.append(num, label);
      item.addEventListener('click', () => {
        this.activeIndex = idx;
        this.tocSheet.close();
        this.renderChapter();
      });

      list.appendChild(item);
    });

    this.tocBtn.setAttribute('aria-expanded', 'true');
    this.tocSheet.open();
  }
}
