import './assessment.css';
import { ApiError } from '../../api/client';
import { submitAssessment } from '../../api/assessment.api';
import { router } from '../../app/router';
import littleImageUrl from '../../assets/images/little.webp';
import { Component } from '../../components/Component';
import { StateOverlay } from '../../components/StateOverlay';
import { quizStorage } from '../../services/storage';
import { telegramService } from '../../services/telegram';
import type { QuestionItem } from '../../types/domain.types';
import { clearChildren, createSvgIcon } from '../../utils/dom';
import { formatFraction, toPersianDigits } from '../../utils/numbers';
import { attachHorizontalSwipe } from '../../utils/swipe';
import { AudioController } from './audioController';
import { loadQuestions } from './questionsLoader';

interface LikertOptionMeta {
  score: number;
  label: string;
  sizeClass: 'likert-node--lg' | 'likert-node--md' | 'likert-node--sm';
}

const LIKERT_OPTIONS: LikertOptionMeta[] = [
  { score: 1, label: 'کاملاً مخالف (۱)', sizeClass: 'likert-node--lg' },
  { score: 2, label: 'مخالف (۲)', sizeClass: 'likert-node--md' },
  { score: 3, label: 'خنثی (۳)', sizeClass: 'likert-node--sm' },
  { score: 4, label: 'موافق (۴)', sizeClass: 'likert-node--md' },
  { score: 5, label: 'کاملاً موافق (۵)', sizeClass: 'likert-node--lg' },
];

export class AssessmentView extends Component {
  private questions: QuestionItem[] = [];
  private answers: Record<string, number> = {};
  private currentIndex = 0;
  private showingComplete = false;
  private isAnimating = false;
  private isSubmitting = false;

  private readonly overlay = new StateOverlay();
  private readonly audio = new AudioController();
  private readonly pendingTimers = new Set<number>();

  private counterEl!: HTMLSpanElement;
  private autosaveEl!: HTMLSpanElement;
  private progressBarEl!: HTMLDivElement;
  private progressFillEl!: HTMLDivElement;
  private audioBtn!: HTMLButtonElement;
  private audioIconOn!: SVGSVGElement;
  private audioIconOff!: SVGSVGElement;
  private questionBoxEl!: HTMLDivElement;
  private questionTextEl!: HTMLHeadingElement;
  private likertBlockEl!: HTMLDivElement;
  private likertRailActiveEl!: HTMLDivElement;
  private likertButtons: HTMLButtonElement[] = [];
  private completeBoxEl!: HTMLDivElement;
  private prevBtn!: HTMLButtonElement;
  private stepNoteEl!: HTMLSpanElement;
  private submitBtn!: HTMLButtonElement;

  constructor() {
    super('section', 'view view--quiz');
    this.element.setAttribute('aria-label', 'آزمون شخصیت');
    this.registerChild(this.overlay);
    this.addCleanup(() => {
      for (const timer of this.pendingTimers) {
        window.clearTimeout(timer);
      }
      this.pendingTimers.clear();
      this.audio.destroy();
      quizStorage.clearDebounceOnly();
    });
  }

  protected render(): void {
    clearChildren(this.element);

    const artwork = document.createElement('div');
    artwork.className = 'quiz-artwork';
    artwork.setAttribute('aria-hidden', 'true');

    const img = document.createElement('img');
    img.src = littleImageUrl;
    img.alt = '';
    img.className = 'quiz-artwork-img';

    const scrim = document.createElement('div');
    scrim.className = 'quiz-artwork-scrim';
    artwork.append(img, scrim);

    const topbar = this.buildTopbar();
    const horizonWindow = document.createElement('div');
    horizonWindow.className = 'quiz-horizon-window';
    horizonWindow.setAttribute('aria-hidden', 'true');

    const stage = this.buildStage();
    this.overlay.mount(this.element);
    this.element.append(artwork, topbar, horizonWindow, stage);

    const detachSwipe = attachHorizontalSwipe(stage, {
      onNext: () => {
        const current = this.questions[this.currentIndex];
        if (!current || this.showingComplete || this.isAnimating) {
          return;
        }
        if (this.answers[current.key] !== undefined) {
          this.advanceFromIndex(this.currentIndex);
        }
      },
      onPrev: () => {
        this.goPrev();
      },
    });
    this.addCleanup(detachSwipe);

    this.on(document, 'keydown', (event) => {
      if (!(event instanceof KeyboardEvent) || this.questions.length === 0 || !this.overlay.element.hidden) {
        return;
      }
      if (event.key >= '1' && event.key <= '5' && !this.showingComplete) {
        this.selectScore(Number(event.key));
      } else if (event.key === 'ArrowRight') {
        this.goPrev();
      }
    });

    void this.bootstrapQuiz();
  }

  private buildTopbar(): HTMLElement {
    const header = document.createElement('header');
    header.className = 'quiz-topbar';

    const exitBtn = document.createElement('button');
    exitBtn.type = 'button';
    exitBtn.className = 'circle-icon-btn';
    exitBtn.id = 'btn-quiz-exit';
    exitBtn.setAttribute('aria-label', 'بازگشت به خانه');
    exitBtn.appendChild(createSvgIcon(['M9 18l6-6-6-6']));
    this.on(exitBtn, 'click', () => {
      void quizStorage.flushCloudSync();
      router.navigate({ flow: 'home', comparisonRequestId: null });
    });

    const meta = document.createElement('div');
    meta.className = 'quiz-progress-meta';

    const labels = document.createElement('div');
    labels.className = 'quiz-progress-labels';

    this.counterEl = document.createElement('span');
    this.counterEl.className = 'quiz-counter';
    this.counterEl.id = 'quiz-counter';

    this.autosaveEl = document.createElement('span');
    this.autosaveEl.className = 'quiz-autosave';
    this.autosaveEl.textContent = 'ذخیره خودکار';

    labels.append(this.counterEl, this.autosaveEl);

    this.progressBarEl = document.createElement('div');
    this.progressBarEl.className = 'hairline-track';
    this.progressBarEl.setAttribute('role', 'progressbar');
    this.progressBarEl.setAttribute('aria-valuemin', '1');

    this.progressFillEl = document.createElement('div');
    this.progressFillEl.className = 'hairline-fill quiz-progress-fill';
    this.progressBarEl.appendChild(this.progressFillEl);

    meta.append(labels, this.progressBarEl);

    this.audioBtn = document.createElement('button');
    this.audioBtn.type = 'button';
    this.audioBtn.className = 'circle-icon-btn';
    this.audioBtn.id = 'btn-audio-toggle';
    this.audioBtn.setAttribute('aria-label', 'موسیقی پس‌زمینه');
    this.audioBtn.setAttribute('aria-pressed', 'false');

    this.audioIconOn = createSvgIcon(['M11 5L6 9H2v6h4l5 4V5z', 'M15.5 8.5a5 5 0 0 1 0 7']);
    this.audioIconOff = createSvgIcon([
      'M11 5L6 9H2v6h4l5 4V5z',
      'M22 9l-6 6',
      'M16 9l6 6',
    ]);
    this.audioIconOn.style.display = 'none';
    this.audioBtn.append(this.audioIconOn, this.audioIconOff);

    this.on(this.audioBtn, 'click', () => {
      void this.toggleAudio();
    });

    header.append(exitBtn, meta, this.audioBtn);
    return header;
  }

  private buildStage(): HTMLElement {
    const main = document.createElement('main');
    main.className = 'quiz-stage';

    this.questionBoxEl = document.createElement('div');
    this.questionBoxEl.className = 'quiz-question-box';
    this.questionBoxEl.id = 'quiz-question-box';

    this.questionTextEl = document.createElement('h2');
    this.questionTextEl.className = 'quiz-question-text';
    this.questionTextEl.id = 'quiz-question-text';
    this.questionBoxEl.appendChild(this.questionTextEl);

    this.likertBlockEl = document.createElement('div');
    this.likertBlockEl.className = 'likert-block';
    this.likertBlockEl.id = 'likert-block';

    const scale = document.createElement('div');
    scale.className = 'likert-scale';
    scale.setAttribute('role', 'radiogroup');
    scale.setAttribute('aria-label', 'میزان موافقت');

    const rail = document.createElement('div');
    rail.className = 'likert-rail';
    rail.setAttribute('aria-hidden', 'true');

    this.likertRailActiveEl = document.createElement('div');
    this.likertRailActiveEl.className = 'likert-rail-active';
    rail.appendChild(this.likertRailActiveEl);
    scale.appendChild(rail);

    this.likertButtons = LIKERT_OPTIONS.map((opt) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'likert-option';
      btn.dataset.score = String(opt.score);
      btn.setAttribute('role', 'radio');
      btn.setAttribute('aria-checked', 'false');
      btn.setAttribute('aria-label', opt.label);

      const node = document.createElement('span');
      node.className = `likert-node ${opt.sizeClass}`;
      node.textContent = toPersianDigits(opt.score);
      btn.appendChild(node);

      this.on(btn, 'click', () => {
        this.selectScore(opt.score);
      });

      scale.appendChild(btn);
      return btn;
    });

    const anchors = document.createElement('div');
    anchors.className = 'likert-anchors';
    for (const label of ['کاملاً مخالف', 'خنثی', 'کاملاً موافق']) {
      const span = document.createElement('span');
      span.textContent = label;
      anchors.appendChild(span);
    }

    this.likertBlockEl.append(scale, anchors);

    this.completeBoxEl = document.createElement('div');
    this.completeBoxEl.className = 'quiz-complete-box';
    this.completeBoxEl.id = 'quiz-complete-box';
    this.completeBoxEl.hidden = true;

    const completeTitle = document.createElement('h2');
    completeTitle.className = 'quiz-complete-title';
    completeTitle.textContent = 'تمام پرسش‌ها پاسخ داده شدند';

    const completeDesc = document.createElement('p');
    completeDesc.className = 'quiz-complete-desc';
    completeDesc.textContent =
      'پس از ثبت نهایی، تحلیل شخصیت شما آماده و در ربات تلگرام ارسال می‌شود.';

    this.submitBtn = document.createElement('button');
    this.submitBtn.type = 'button';
    this.submitBtn.className = 'primary-btn primary-btn--center';
    this.submitBtn.id = 'btn-submit-quiz';
    this.submitBtn.textContent = 'ثبت و ارسال پاسخ‌ها';
    this.on(this.submitBtn, 'click', () => {
      void this.handleSubmit();
    });

    const reviewBtn = document.createElement('button');
    reviewBtn.type = 'button';
    reviewBtn.className = 'ghost-btn';
    reviewBtn.id = 'btn-review-quiz';
    reviewBtn.textContent = 'مرور پاسخ آخرین پرسش';
    this.on(reviewBtn, 'click', () => {
      this.showingComplete = false;
      this.renderQuestionState();
    });

    this.completeBoxEl.append(completeTitle, completeDesc, this.submitBtn, reviewBtn);

    const footer = document.createElement('footer');
    footer.className = 'quiz-footer';

    this.prevBtn = document.createElement('button');
    this.prevBtn.type = 'button';
    this.prevBtn.className = 'text-action-btn';
    this.prevBtn.id = 'btn-quiz-prev';
    this.prevBtn.disabled = true;

    const prevText = document.createElement('span');
    prevText.textContent = 'قبلی';
    this.prevBtn.append(createSvgIcon(['M9 18l6-6-6-6']), prevText);
    this.on(this.prevBtn, 'click', () => {
      this.goPrev();
    });

    this.stepNoteEl = document.createElement('span');
    this.stepNoteEl.className = 'quiz-step-note';
    this.stepNoteEl.id = 'quiz-step-note';

    footer.append(this.prevBtn, this.stepNoteEl);

    main.append(this.questionBoxEl, this.likertBlockEl, this.completeBoxEl, footer);
    return main;
  }

  private async bootstrapQuiz(): Promise<void> {
    const controller = this.createController();
    this.overlay.showLoading('در حال آماده‌سازی پرسش‌ها...');

    try {
      const [questions, progress] = await Promise.all([
        loadQuestions(controller.signal),
        quizStorage.loadProgress(),
      ]);
      if (this.isDestroyed) {
        return;
      }

      this.questions = questions;
      this.answers = progress.answers;
      this.currentIndex = Math.min(Math.max(progress.currentIndex, 0), questions.length - 1);
      this.showingComplete =
        Object.keys(this.answers).length >= questions.length &&
        this.currentIndex === questions.length - 1;

      this.overlay.hide();
      this.renderQuestionState();
    } catch (error) {
      if (this.isDestroyed) {
        return;
      }
      const message =
        error instanceof Error ? error.message : 'در بارگذاری پرسش‌ها خطایی رخ داد.';
      this.overlay.showMessage({
        title: 'خطا در دریافت پرسش‌ها',
        description: message,
        primaryAction: {
          label: 'تلاش مجدد',
          onClick: () => {
            void this.bootstrapQuiz();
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

  private renderQuestionState(): void {
    const total = this.questions.length;
    if (total === 0) {
      return;
    }

    const active = this.questions[this.currentIndex];
    if (!active) {
      return;
    }

    const oneBased = this.currentIndex + 1;
    const answeredCount = Object.keys(this.answers).length;
    const pct = this.showingComplete
      ? 100
      : Math.max(2, Math.round((oneBased / total) * 100));

    this.counterEl.textContent = formatFraction(oneBased, total);
    this.stepNoteEl.textContent = `${toPersianDigits(answeredCount)} پاسخ ثبت‌شده`;
    this.progressBarEl.setAttribute('aria-valuemax', String(total));
    this.progressBarEl.setAttribute('aria-valuenow', String(oneBased));
    this.progressFillEl.style.width = `${pct}%`;

    this.questionBoxEl.hidden = this.showingComplete;
    this.likertBlockEl.hidden = this.showingComplete;
    this.completeBoxEl.hidden = !this.showingComplete;
    this.prevBtn.disabled = this.showingComplete ? false : this.currentIndex <= 0;

    if (!this.showingComplete) {
      this.questionTextEl.textContent = active.text;
      const selected = this.answers[active.key] ?? null;
      this.updateLikertVisuals(selected);
    }
  }

  private updateLikertVisuals(score: number | null): void {
    for (const btn of this.likertButtons) {
      const btnScore = Number(btn.dataset.score);
      btn.setAttribute('aria-checked', String(selectedEquals(btnScore, score)));
    }
    if (score === null) {
      this.likertRailActiveEl.style.width = '0%';
    } else {
      const railPct = ((score - 1) / (LIKERT_OPTIONS.length - 1)) * 100;
      this.likertRailActiveEl.style.width = `${railPct}%`;
    }
  }

  private scheduleTimer(fn: () => void, ms: number): void {
    const id = window.setTimeout(() => {
      this.pendingTimers.delete(id);
      if (!this.isDestroyed) {
        fn();
      }
    }, ms);
    this.pendingTimers.add(id);
  }

  private selectScore(score: number): void {
    if (this.isAnimating || this.isSubmitting || this.showingComplete) {
      return;
    }
    const question = this.questions[this.currentIndex];
    if (!question) {
      return;
    }

    this.isAnimating = true;
    this.answers[question.key] = score;
    this.updateLikertVisuals(score);
    telegramService.haptic('selection');

    const isLast = this.currentIndex >= this.questions.length - 1;
    const nextIndex = isLast ? this.currentIndex : this.currentIndex + 1;

    quizStorage.saveProgress({
      answers: this.answers,
      currentIndex: nextIndex,
    });
    this.autosaveEl.textContent = 'ذخیره شد';

    this.scheduleTimer(() => {
      this.advanceFromIndex(this.currentIndex);
    }, 210);
  }

  private advanceFromIndex(fromIndex: number): void {
    const isLast = fromIndex >= this.questions.length - 1;
    this.questionBoxEl.classList.add('is-switching');

    this.scheduleTimer(() => {
      if (isLast) {
        this.showingComplete = true;
      } else {
        this.currentIndex = fromIndex + 1;
      }
      this.questionBoxEl.classList.remove('is-switching');
      this.renderQuestionState();
      this.isAnimating = false;
    }, 150);
  }

  private goPrev(): void {
    if (this.isAnimating || this.isSubmitting) {
      return;
    }
    if (this.showingComplete) {
      this.showingComplete = false;
      this.renderQuestionState();
      return;
    }
    if (this.currentIndex <= 0) {
      return;
    }
    this.currentIndex -= 1;
    quizStorage.saveProgress({
      answers: this.answers,
      currentIndex: this.currentIndex,
    });
    this.renderQuestionState();
  }

  private async toggleAudio(): Promise<void> {
    const nowPlaying = await this.audio.toggle();
    if (this.isDestroyed) {
      return;
    }
    this.audioBtn.setAttribute('aria-pressed', String(nowPlaying));
    this.audioIconOn.style.display = nowPlaying ? 'block' : 'none';
    this.audioIconOff.style.display = nowPlaying ? 'none' : 'block';
  }

  private async handleSubmit(): Promise<void> {
    if (this.isSubmitting) {
      return;
    }
    const unansweredIndex = this.questions.findIndex((q) => this.answers[q.key] === undefined);
    if (unansweredIndex !== -1) {
      this.showingComplete = false;
      this.currentIndex = unansweredIndex;
      this.renderQuestionState();
      void telegramService.showAlert('لطفاً پیش از ارسال نهایی، به تمام پرسش‌ها پاسخ دهید.');
      return;
    }

    this.isSubmitting = true;
    this.submitBtn.disabled = true;
    this.overlay.showLoading(
      'در حال ثبت پاسخ‌ها...',
      'لطفاً چند لحظه صبر کنید تا اطلاعات به سرور ارسال شود.',
    );

    const controller = this.createController();

    try {
      await quizStorage.flushCloudSync();
      await submitAssessment(
        {
          init_data: telegramService.getInitData(),
          answers: this.answers,
          timestamp: new Date().toISOString(),
        },
        { signal: controller.signal },
      );

      if (this.isDestroyed) {
        return;
      }

      telegramService.haptic('success');
      this.overlay.showMessage({
        title: 'پاسخ‌های شما با موفقیت ثبت شد',
        description:
          'پردازش و نگارش تحلیل شخصیت آغاز شده است و نتیجه به‌زودی از طریق ربات تلگرام برای شما ارسال می‌شود.',
        primaryAction: {
          label: 'بازگشت به خانه',
          onClick: () => {
            router.navigate({ flow: 'home', comparisonRequestId: null });
          },
        },
      });
    } catch (error) {
      if (this.isDestroyed) {
        return;
      }
      this.submitBtn.disabled = false;
      const apiErr = error instanceof ApiError ? error : null;

      if (apiErr?.kind === 'rate_limited' || apiErr?.kind === 'already_submitted') {
        this.overlay.showMessage({
          title: 'آزمون قبلاً ثبت شده است',
          description: apiErr.userMessage,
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
        return;
      }

      telegramService.haptic('error');
      this.overlay.showMessage({
        title: 'ارسال پاسخ‌ها ناموفق بود',
        description:
          apiErr?.userMessage ?? 'خطایی در ارسال رخ داد. پاسخ‌های شما محفوظ است و می‌توانید دوباره تلاش کنید.',
        primaryAction: {
          label: 'تلاش مجدد',
          onClick: () => {
            this.overlay.hide();
            void this.handleSubmit();
          },
        },
        secondaryAction: {
          label: 'بازگشت به پرسش‌ها',
          variant: 'ghost',
          onClick: () => {
            this.overlay.hide();
          },
        },
      });
    } finally {
      this.isSubmitting = false;
    }
  }
}

function selectedEquals(candidate: number, current: number | null): boolean {
  return current !== null && candidate === current;
}
