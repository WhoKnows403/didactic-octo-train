import './home.css';
import analysisImageUrl from '../../assets/images/analysis_image.webp';
import { router } from '../../app/router';
import { Component } from '../../components/Component';
import { telegramService } from '../../services/telegram';
import { appStore } from '../../state/store';
import type { RouteId } from '../../types/domain.types';
import { clearChildren, createSvgIcon } from '../../utils/dom';
import { toPersianDigits } from '../../utils/numbers';

interface HomeRouteLink {
  flow: RouteId;
  label: string;
}

const SECONDARY_LINKS: HomeRouteLink[] = [
  { flow: 'result', label: 'تحلیل پایه و نقشه ذهن' },
  { flow: 'inner_world', label: 'جهان درون شما' },
  { flow: 'comparison', label: 'مقایسه دو ذهن' },
];

export class HomeView extends Component {
  constructor() {
    super('section', 'view view--home');
    this.element.setAttribute('aria-label', 'خانه');
  }

  protected render(): void {
    clearChildren(this.element);

    const artwork = document.createElement('div');
    artwork.className = 'home-artwork';
    artwork.setAttribute('aria-hidden', 'true');

    const img = document.createElement('img');
    img.src = analysisImageUrl;
    img.alt = '';
    img.className = 'home-artwork-img';

    const scrim = document.createElement('div');
    scrim.className = 'home-artwork-scrim';
    artwork.append(img, scrim);

    const content = document.createElement('div');
    content.className = 'home-content';

    const identity = document.createElement('div');
    identity.className = 'home-identity';

    const firstName = appStore.getState().userFirstName;
    if (firstName) {
      const greeting = document.createElement('p');
      greeting.className = 'home-greeting';
      greeting.textContent = `${firstName}، خوش آمدید`;
      identity.appendChild(greeting);
    }

    const title = document.createElement('h1');
    title.className = 'home-title';
    title.textContent = 'اینسایت';

    const desc = document.createElement('p');
    desc.className = 'home-desc';
    desc.textContent = 'سفری کوتاه برای دیدن الگوهای تصمیم‌گیری و درکِ شیوهٔ کار ذهن.';
    identity.append(title, desc);

    const controls = document.createElement('div');
    controls.className = 'home-controls';

    const startBtn = document.createElement('button');
    startBtn.type = 'button';
    startBtn.className = 'primary-btn';
    startBtn.id = 'btn-go-quiz';

    const startLabel = document.createElement('span');
    startLabel.textContent = 'شروع آزمون';
    const startMeta = document.createElement('span');
    startMeta.className = 'primary-btn-meta';
    startMeta.textContent = `${toPersianDigits(96)} پرسش`;
    startBtn.append(startLabel, startMeta);

    this.on(startBtn, 'click', () => {
      telegramService.haptic('light');
      router.navigate({ flow: 'quiz', comparisonRequestId: null });
    });

    const linksNav = document.createElement('nav');
    linksNav.className = 'home-links';
    linksNav.setAttribute('aria-label', 'بخش‌های تحلیل');

    for (const item of SECONDARY_LINKS) {
      const row = document.createElement('button');
      row.type = 'button';
      row.className = 'home-link-row';
      row.dataset.flow = item.flow;

      const labelSpan = document.createElement('span');
      labelSpan.textContent = item.label;
      row.append(labelSpan, createSvgIcon(['M15 18l-6-6 6-6']));

      this.on(row, 'click', () => {
        telegramService.haptic('selection');
        router.navigate({ flow: item.flow, comparisonRequestId: null });
      });

      linksNav.appendChild(row);
    }

    controls.append(startBtn, linksNav);
    content.append(identity, controls);
    this.element.append(artwork, content);
  }
}
