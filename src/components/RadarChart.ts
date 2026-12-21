import type { CognitiveFunctionKey, SakinorvaResult } from '../types/api.types';
import { clearChildren } from '../utils/dom';
import { toPersianDigits } from '../utils/numbers';
import { Component } from './Component';

export interface CognitiveNode {
  code: CognitiveFunctionKey;
  fa: string;
  score: number;
  rank: number;
  desc: string;
}

interface FunctionCatalogEntry {
  code: CognitiveFunctionKey;
  fa: string;
  desc: string;
}

const FUNCTION_CATALOG: FunctionCatalogEntry[] = [
  {
    code: 'Ni',
    fa: 'الگویابی',
    desc: 'مسیر همگرا؛ داده‌های پراکنده را به یک تصویر یکپارچه تبدیل می‌کند و پیامدهای پنهان را پیش‌بینی می‌نماید.',
  },
  {
    code: 'Ne',
    fa: 'امکان‌سنجی',
    desc: 'نگاه واگرا؛ راه‌های جایگزین، ارتباط‌های تازه و سناریوهای ممکن را در ذهن باز نگه می‌دارد.',
  },
  {
    code: 'Fi',
    fa: 'ارزش درونی',
    desc: 'قطب‌نمای شخصی؛ می‌سنجد که آیا انتخاب‌های بیرونی با اصالت و معیار درونی شما سازگارند یا نه.',
  },
  {
    code: 'Fe',
    fa: 'هم‌نوایی',
    desc: 'درک پویایی جمع؛ فضای احساسی اطراف را می‌خواند و برای تعادل و پیوند میان افراد تلاش می‌کند.',
  },
  {
    code: 'Ti',
    fa: 'منطق درونی',
    desc: 'ساختار تحلیلی؛ موضوع را تا رسیدن به انسجام منطقی و فهم ریشه‌ای در ذهن بازسازی می‌کند.',
  },
  {
    code: 'Te',
    fa: 'ساختار اجرا',
    desc: 'ساماندهی بیرونی؛ ایده را به معیار ملموس، اولویت و گام‌های قابل اجرا تبدیل می‌کند.',
  },
  {
    code: 'Si',
    fa: 'تجربه زیسته',
    desc: 'حافظه الگویی؛ جزئیات ملموس و تجربه‌های گذشته را برای ثبات و مقایسه در دسترس نگه می‌دارد.',
  },
  {
    code: 'Se',
    fa: 'حضور حسی',
    desc: 'ادراک لحظه‌ای؛ محرک‌های واقعی و فرصت‌های عینیِ همین لحظه را با سرعت و وضوح دریافت می‌کند.',
  },
];

function extractNumericScore(source: Record<string, unknown>, code: CognitiveFunctionKey): number | null {
  const lower = code.toLowerCase();
  const raw = source[code] ?? source[lower];
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    return raw;
  }
  if (typeof raw === 'string') {
    const parsed = Number(raw);
    if (Number.isFinite(parsed)) {
      return parsed;
    }
  }
  return null;
}

export function extractCognitiveNodes(sakinorva: SakinorvaResult | null | undefined): CognitiveNode[] {
  if (!sakinorva || typeof sakinorva !== 'object') {
    return [];
  }

  const rawSource: unknown = sakinorva.cognitive_functions ?? sakinorva.scores ?? sakinorva;
  if (typeof rawSource !== 'object' || rawSource === null) {
    return [];
  }
  const candidateMap = rawSource as Record<string, unknown>;

  const extracted = FUNCTION_CATALOG.map((entry) => {
    const score = extractNumericScore(candidateMap, entry.code);
    return score === null ? null : { ...entry, score };
  });

  if (extracted.some((item) => item === null)) {
    return [];
  }

  const valid = extracted.filter((item): item is FunctionCatalogEntry & { score: number } => item !== null);
  const sorted = [...valid].sort((a, b) => b.score - a.score);

  return valid.map((item) => ({
    ...item,
    rank: sorted.findIndex((candidate) => candidate.code === item.code) + 1,
  }));
}

interface HitPoint {
  x: number;
  y: number;
  outerX: number;
  outerY: number;
  labelX: number;
  labelY: number;
  node: CognitiveNode;
}

export class RadarChart extends Component {
  private readonly nodes: CognitiveNode[];
  private selectedIndex = 0;
  private showCodes = false;
  private hitPoints: HitPoint[] = [];

  private canvasEl!: HTMLCanvasElement;
  private toggleCodesBtn!: HTMLButtonElement;
  private readoutTitleEl!: HTMLHeadingElement;
  private readoutStatEl!: HTMLSpanElement;
  private readoutFillEl!: HTMLDivElement;
  private readoutDescEl!: HTMLParagraphElement;
  private rafId: number | null = null;

  constructor(nodes: CognitiveNode[]) {
    super('div', 'radar-widget');
    this.nodes = nodes;
    const topRankedIndex = nodes.findIndex((node) => node.rank === 1);
    this.selectedIndex = topRankedIndex >= 0 ? topRankedIndex : 0;

    this.addCleanup(() => {
      if (this.rafId !== null) {
        window.cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
    });
  }

  protected render(): void {
    clearChildren(this.element);

    const topRow = document.createElement('div');
    topRow.className = 'map-top-row';

    const caption = document.createElement('p');
    caption.className = 'map-caption';
    caption.textContent = 'برای خواندن توضیح هر محور، روی نام یا نقطه آن بزنید.';

    this.toggleCodesBtn = document.createElement('button');
    this.toggleCodesBtn.type = 'button';
    this.toggleCodesBtn.className = 'subtle-link-btn';
    this.toggleCodesBtn.textContent = 'نمایش کدها';
    this.on(this.toggleCodesBtn, 'click', () => {
      this.showCodes = !this.showCodes;
      this.toggleCodesBtn.textContent = this.showCodes ? 'مخفی‌کردن کدها' : 'نمایش کدها';
      this.updateReadout();
      this.scheduleDraw();
    });

    topRow.append(caption, this.toggleCodesBtn);

    const canvasBox = document.createElement('div');
    canvasBox.className = 'radar-canvas-box';

    this.canvasEl = document.createElement('canvas');
    this.canvasEl.className = 'radar-canvas';
    this.canvasEl.setAttribute('aria-label', 'نمودار هشت کارکرد ذهن');
    canvasBox.appendChild(this.canvasEl);

    this.on(this.canvasEl, 'click', (event) => {
      if (!(event instanceof MouseEvent)) {
        return;
      }
      this.handleCanvasTap(event.clientX, event.clientY);
    });

    const nodePills = document.createElement('div');
    nodePills.className = 'radar-pills';
    nodePills.setAttribute('role', 'tablist');
    nodePills.setAttribute('aria-label', 'انتخاب محور شناختی');

    this.nodes.forEach((node, idx) => {
      const pill = document.createElement('button');
      pill.type = 'button';
      pill.className = 'radar-pill';
      pill.textContent = node.fa;
      pill.setAttribute('role', 'tab');
      pill.dataset.index = String(idx);
      this.on(pill, 'click', () => {
        this.selectedIndex = idx;
        this.updateReadout();
        this.scheduleDraw();
      });
      nodePills.appendChild(pill);
    });

    const readout = document.createElement('div');
    readout.className = 'node-readout';

    const head = document.createElement('div');
    head.className = 'readout-head';

    this.readoutTitleEl = document.createElement('h3');
    this.readoutTitleEl.className = 'readout-title';

    this.readoutStatEl = document.createElement('span');
    this.readoutStatEl.className = 'readout-stat';

    head.append(this.readoutTitleEl, this.readoutStatEl);

    const line = document.createElement('div');
    line.className = 'readout-line';
    this.readoutFillEl = document.createElement('div');
    this.readoutFillEl.className = 'readout-line-fill';
    line.appendChild(this.readoutFillEl);

    this.readoutDescEl = document.createElement('p');
    this.readoutDescEl.className = 'readout-desc';

    readout.append(head, line, this.readoutDescEl);

    this.on(window, 'resize', () => {
      this.scheduleDraw();
    });

    this.element.append(topRow, canvasBox, nodePills, readout);
    this.updateReadout();
    this.scheduleDraw();
  }

  private handleCanvasTap(clientX: number, clientY: number): void {
    const rect = this.canvasEl.getBoundingClientRect();
    const mx = clientX - rect.left;
    const my = clientY - rect.top;
    let bestIdx = -1;
    let bestDist = 48;

    this.hitPoints.forEach((pt, idx) => {
      const dist = Math.min(Math.hypot(mx - pt.labelX, my - pt.labelY), Math.hypot(mx - pt.x, my - pt.y));
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = idx;
      }
    });

    if (bestIdx !== -1) {
      this.selectedIndex = bestIdx;
      this.updateReadout();
      this.scheduleDraw();
    }
  }

  private updateReadout(): void {
    const active = this.nodes[this.selectedIndex];
    if (!active) {
      return;
    }

    const maxScore = Math.max(...this.nodes.map((n) => n.score), 45);
    const title = this.showCodes ? `${active.fa} (${active.code})` : active.fa;
    const scoreFormatted = Number.isInteger(active.score) ? String(active.score) : active.score.toFixed(1);

    this.readoutTitleEl.textContent = title;
    this.readoutStatEl.textContent = `رتبه ${toPersianDigits(active.rank)} از ۸ · ${toPersianDigits(scoreFormatted)}`;
    this.readoutFillEl.style.width = `${Math.min(100, Math.round((active.score / maxScore) * 100))}%`;
    this.readoutDescEl.textContent = active.desc;

    const pills = this.element.querySelectorAll<HTMLButtonElement>('.radar-pill');
    pills.forEach((pill, idx) => {
      const isSelected = idx === this.selectedIndex;
      pill.classList.toggle('is-active', isSelected);
      pill.setAttribute('aria-selected', String(isSelected));
    });
  }

  scheduleDraw(): void {
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
    }
    this.rafId = window.requestAnimationFrame(() => {
      this.rafId = null;
      if (!this.isDestroyed) {
        this.draw();
      }
    });
  }

  private draw(): void {
    const parent = this.canvasEl.parentElement;
    if (!parent || this.nodes.length === 0) {
      return;
    }
    const rect = parent.getBoundingClientRect();
    if (!rect.width || !rect.height) {
      return;
    }

    const ctx = this.canvasEl.getContext('2d');
    if (!ctx) {
      return;
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvasEl.width = Math.round(rect.width * dpr);
    this.canvasEl.height = Math.round(rect.height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const w = rect.width;
    const h = rect.height;
    const cx = w / 2;
    const cy = h / 2;
    const maxR = Math.min(w, h) / 2 - 42;
    if (maxR <= 10) {
      return;
    }

    ctx.clearRect(0, 0, w, h);
    const scaleCap = Math.max(...this.nodes.map((n) => n.score), 46);

    this.hitPoints = this.nodes.map((node, idx) => {
      const angle = (idx * Math.PI * 2) / this.nodes.length - Math.PI / 2;
      const radius = maxR * Math.min(1, Math.max(0.08, node.score / scaleCap));
      return {
        x: cx + radius * Math.cos(angle),
        y: cy + radius * Math.sin(angle),
        outerX: cx + maxR * Math.cos(angle),
        outerY: cy + maxR * Math.sin(angle),
        labelX: cx + (maxR + 26) * Math.cos(angle),
        labelY: cy + (maxR + 22) * Math.sin(angle),
        node,
      };
    });

    // Concentric guides
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(239, 236, 227, 0.06)';
    for (let ring = 1; ring <= 3; ring += 1) {
      ctx.beginPath();
      ctx.arc(cx, cy, (maxR * ring) / 3, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Radial axes
    this.hitPoints.forEach((pt, idx) => {
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(pt.outerX, pt.outerY);
      ctx.strokeStyle =
        idx === this.selectedIndex ? 'rgba(216, 175, 123, 0.5)' : 'rgba(239, 236, 227, 0.07)';
      ctx.lineWidth = 1;
      ctx.stroke();
    });

    // Smooth closed spline
    const mids = this.hitPoints.map((pt, idx) => {
      const next = this.hitPoints[(idx + 1) % this.hitPoints.length];
      return {
        x: (pt.x + (next?.x ?? pt.x)) / 2,
        y: (pt.y + (next?.y ?? pt.y)) / 2,
      };
    });

    const firstMid = mids[0];
    if (firstMid) {
      ctx.beginPath();
      ctx.moveTo(firstMid.x, firstMid.y);
      for (let i = 0; i < this.hitPoints.length; i += 1) {
        const nextIdx = (i + 1) % this.hitPoints.length;
        const ctrl = this.hitPoints[nextIdx];
        const end = mids[nextIdx];
        if (ctrl && end) {
          ctx.quadraticCurveTo(ctrl.x, ctrl.y, end.x, end.y);
        }
      }
      ctx.closePath();
      ctx.fillStyle = 'rgba(141, 168, 139, 0.14)';
      ctx.fill();
      ctx.lineWidth = 1.75;
      ctx.strokeStyle = '#8DA88B';
      ctx.stroke();
    }

    // Nodes & labels
    this.hitPoints.forEach((pt, idx) => {
      const active = idx === this.selectedIndex;
      if (active) {
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 7.5, 0, Math.PI * 2);
        ctx.strokeStyle = '#D8AF7B';
        ctx.lineWidth = 1.3;
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, active ? 3.5 : 2.4, 0, Math.PI * 2);
      ctx.fillStyle = active ? '#D8AF7B' : '#EFECE3';
      ctx.fill();

      ctx.font = active ? '600 11.5px Vazirmatn, sans-serif' : '400 10.5px Vazirmatn, sans-serif';
      ctx.fillStyle = active ? '#F7F4EC' : '#B3AEA2';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(this.showCodes ? pt.node.code : pt.node.fa, pt.labelX, pt.labelY);
    });
  }
}
