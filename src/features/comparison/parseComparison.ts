export type ComparisonLensId = 'synergy' | 'rhythm' | 'friction';

export interface ComparisonSection {
  title: string;
  paragraphs: string[];
  lens: ComparisonLensId;
}

export interface ParsedComparison {
  initiatorName: string;
  partnerName: string;
  sections: ComparisonSection[];
  hasDeepDiveFooter: boolean;
}

const DEEP_DIVE_TRIGGER = 'اگر برای کشفِ این بخش‌ها کنجکاو هستید';
const DEEP_DIVE_FALLBACK = 'اگر برای کشف این بخش‌ها کنجکاو هستید';
const HEADING_RE = /^#{1,3}\s*(?:\d+[.)]\s*)?(.+)$/;
const EMOJI_HEADING_RE =
  /^([\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}][\u{FE0F}\u{200D}]*)\s+(.{3,80})$/u;

function classifyLens(title: string, index: number): ComparisonLensId {
  const lower = title.toLowerCase();
  if (/تفاوت|سرعت|ریتم|تصمیم|ارتباط|گفت/.test(lower)) {
    return 'rhythm';
  }
  if (/چالش|تنش|اصطکاک|سوء|هشدار|مراقبت|فشار|اختلاف/.test(lower)) {
    return 'friction';
  }
  if (/هم‌افزایی|هم‌مسیر|قدرت|ترکیب|مکمل|آغاز|نگاه/.test(lower)) {
    return 'synergy';
  }
  const cycle: ComparisonLensId[] = ['synergy', 'rhythm', 'friction'];
  return cycle[index % cycle.length] ?? 'synergy';
}

function cleanLineTitle(raw: string): string {
  return raw
    .replace(/^#{1,3}\s*/, '')
    .replace(/^\d+[.)]\s*/, '')
    .replace(/<\/?b>/gi, '')
    .replace(/\*\*/g, '')
    .trim();
}

function extractParticipants(text: string): {
  initiatorName: string;
  partnerName: string;
  cleanedText: string;
} {
  const initLineRe = /^شروع‌کننده\s*[:：]\s*([^\n]+)$/m;
  const partLineRe = /^شرکت‌کننده\s*[:：]\s*([^\n]+)$/m;

  const initMatch = initLineRe.exec(text);
  const partMatch = partLineRe.exec(text);

  let cleanedText = text;
  if (initMatch) {
    cleanedText = cleanedText.replace(initLineRe, '');
  }
  if (partMatch) {
    cleanedText = cleanedText.replace(partLineRe, '');
  }

  return {
    initiatorName: initMatch?.[1]?.trim().slice(0, 32) || 'شروع‌کننده',
    partnerName: partMatch?.[1]?.trim().slice(0, 32) || 'شرکت‌کننده',
    cleanedText: cleanedText.trim(),
  };
}

/**
 * Parses backend comparison text, safely stripping the inline concatenated
 * DEEP_DIVE_FOOTER sentence and mapping sections to interactive lenses.
 */
export function parseComparison(rawText: string): ParsedComparison {
  let working = rawText.replace(/\r\n?/g, '\n').trim();
  let hasDeepDiveFooter = false;

  const triggerIdx =
    working.indexOf(DEEP_DIVE_TRIGGER) !== -1
      ? working.indexOf(DEEP_DIVE_TRIGGER)
      : working.indexOf(DEEP_DIVE_FALLBACK);

  if (triggerIdx !== -1) {
    hasDeepDiveFooter = true;
    working = working.slice(0, triggerIdx).trim();
  }

  const { initiatorName, partnerName, cleanedText } = extractParticipants(working);
  working = cleanedText;
  if (!working) {
    return { initiatorName, partnerName, sections: [], hasDeepDiveFooter };
  }

  const rawBlocks: Array<{ title: string; bodyLines: string[] }> = [];
  let current: { title: string; bodyLines: string[] } | null = null;

  for (const rawLine of working.split('\n')) {
    const trimmed = rawLine.trim();
    if (!trimmed) {
      if (current && current.bodyLines.length > 0 && current.bodyLines[current.bodyLines.length - 1] !== '') {
        current.bodyLines.push('');
      }
      continue;
    }

    const mdMatch = HEADING_RE.exec(trimmed);
    const emojiMatch = !mdMatch ? EMOJI_HEADING_RE.exec(trimmed) : null;

    if (mdMatch?.[1]) {
      current = { title: cleanLineTitle(mdMatch[1]), bodyLines: [] };
      rawBlocks.push(current);
      continue;
    }

    if (emojiMatch?.[2]) {
      current = { title: cleanLineTitle(emojiMatch[2]), bodyLines: [] };
      rawBlocks.push(current);
      continue;
    }

    if (!current) {
      current = { title: 'نمای کلی پیوند دو ذهن', bodyLines: [] };
      rawBlocks.push(current);
    }
    current.bodyLines.push(trimmed);
  }

  const sections: ComparisonSection[] = [];
  rawBlocks.forEach((block, idx) => {
    const joined = block.bodyLines.join('\n').trim();
    if (!joined) {
      return;
    }
    const paragraphs = joined
      .split(/\n{2,}/)
      .map((p) => p.replace(/\n+/g, ' ').trim())
      .filter((p) => p.length > 0);
    if (paragraphs.length > 0) {
      sections.push({
        title: block.title,
        paragraphs,
        lens: classifyLens(block.title, idx),
      });
    }
  });

  return {
    initiatorName,
    partnerName,
    sections,
    hasDeepDiveFooter,
  };
}
