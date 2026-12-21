const HTML_ESCAPE_MAP: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

/**
 * Escapes HTML special characters to neutralize untrusted strings before DOM insertion.
 */
export function escapeHTML(raw: string): string {
  return raw.replace(/[&<>"']/g, (char) => HTML_ESCAPE_MAP[char] ?? char);
}

/**
 * Safely renders inline emphasis (`**bold**` and `<b>...</b>` emitted by prompts)
 * after escaping all HTML tokens first so untrusted tags/attributes never execute.
 */
export function formatSafeProse(raw: string): string {
  const escaped = escapeHTML(raw);
  return escaped
    .replace(/&lt;b&gt;([\s\S]*?)&lt;\/b&gt;/gi, '<strong>$1</strong>')
    .replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\n/g, '<br>');
}
