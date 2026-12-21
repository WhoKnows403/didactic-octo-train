export interface ReportChapter {
  title: string;
  lead: string;
  paragraphs: string[];
  quote?: string;
}

const MARKDOWN_HEADING_RE = /^#{1,3}\s*(?:\d+[.)]\s*)?(.+)$/;
const EMOJI_HEADING_RE =
  /^([\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}][\u{FE0F}\u{200D}]*)\s+(.{3,80})$/u;
const BOLD_ONLY_HEADING_RE = /^(?:\*\*|<b>)([^*\n<]{3,72})(?:\*\*|<\/b>)$/i;

function cleanHeadingTitle(raw: string): string {
  return raw
    .replace(/^#{1,3}\s*/, '')
    .replace(/^\d+[.)]\s*/, '')
    .replace(/<\/?b>/gi, '')
    .replace(/\*\*/g, '')
    .trim();
}

function isQuoteLine(line: string): boolean {
  const trimmed = line.trim();
  return (
    trimmed.startsWith('>') ||
    (trimmed.startsWith('«') && trimmed.endsWith('»') && trimmed.length > 10)
  );
}

function stripQuoteMarkers(line: string): string {
  return line.replace(/^>\s*/, '').trim();
}

/**
 * Parses backend basic-analysis text emitted by either:
 * - Legacy Markdown format (`## 0. ...` through `## 10. ...` in ai_analysis.py)
 * - Newer emoji-headed plain text format (ai_config.py)
 * - Unstructured plain narrative fallback
 */
export function parseBasicReport(rawText: string): ReportChapter[] {
  const normalized = rawText.replace(/\r\n?/g, '\n').trim();
  if (!normalized) {
    return [];
  }

  const lines = normalized.split('\n');
  const rawChapters: Array<{ title: string; bodyLines: string[] }> = [];
  let current: { title: string; bodyLines: string[] } | null = null;

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed) {
      if (current && current.bodyLines.length > 0 && current.bodyLines[current.bodyLines.length - 1] !== '') {
        current.bodyLines.push('');
      }
      continue;
    }

    const mdMatch = MARKDOWN_HEADING_RE.exec(trimmed);
    const emojiMatch = !mdMatch ? EMOJI_HEADING_RE.exec(trimmed) : null;
    const boldHeadingMatch =
      !mdMatch && !emojiMatch && trimmed.length <= 75 ? BOLD_ONLY_HEADING_RE.exec(trimmed) : null;

    if (mdMatch?.[1]) {
      current = { title: cleanHeadingTitle(mdMatch[1]), bodyLines: [] };
      rawChapters.push(current);
      continue;
    }

    if (emojiMatch?.[2]) {
      current = { title: cleanHeadingTitle(emojiMatch[2]), bodyLines: [] };
      rawChapters.push(current);
      continue;
    }

    if (boldHeadingMatch?.[1] && !/[.؟!]$/.test(boldHeadingMatch[1].trim())) {
      current = { title: cleanHeadingTitle(boldHeadingMatch[1]), bodyLines: [] };
      rawChapters.push(current);
      continue;
    }

    if (!current) {
      current = { title: 'نمای کلی ذهن شما', bodyLines: [] };
      rawChapters.push(current);
    }
    current.bodyLines.push(trimmed);
  }

  const chapters: ReportChapter[] = [];

  for (const block of rawChapters) {
    const joined = block.bodyLines.join('\n').trim();
    if (!joined) {
      continue;
    }

    const rawParas = joined
      .split(/\n{2,}/)
      .map((p) => p.trim())
      .filter((p) => p.length > 0);

    const paragraphs: string[] = [];
    let quote: string | undefined;

    for (const para of rawParas) {
      if (!quote && isQuoteLine(para)) {
        quote = stripQuoteMarkers(para);
      } else {
        paragraphs.push(para.replace(/\n+/g, ' '));
      }
    }

    const lead = paragraphs.shift() ?? quote ?? '';
    if (!lead && paragraphs.length === 0) {
      continue;
    }

    chapters.push({
      title: block.title,
      lead,
      paragraphs,
      quote: quote && quote !== lead ? quote : undefined,
    });
  }

  return chapters;
}
