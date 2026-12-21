import type { QuestionItem } from '../../types/domain.types';

function isValidQuestionItem(item: unknown): item is QuestionItem {
  if (!item || typeof item !== 'object') {
    return false;
  }
  const candidate = item as Record<string, unknown>;
  return (
    typeof candidate.key === 'string' &&
    candidate.key.trim().length > 0 &&
    typeof candidate.text === 'string' &&
    candidate.text.trim().length > 0
  );
}

export async function loadQuestions(
  signal?: AbortSignal,
  fetchImpl: typeof fetch = fetch,
): Promise<QuestionItem[]> {
  const baseUrl = import.meta.env.BASE_URL || '/';
  const endpoint = `${baseUrl.replace(/\/?$/, '/')}data/questions.json`;

  const response = await fetchImpl(endpoint, { signal });
  if (!response.ok) {
    throw new Error('بارگذاری پرسش‌های آزمون با خطا مواجه شد.');
  }

  const parsed: unknown = await response.json();
  if (!Array.isArray(parsed) || parsed.length === 0) {
    throw new Error('فهرست پرسش‌ها نامعتبر است.');
  }

  const valid = parsed.filter(isValidQuestionItem);
  if (valid.length === 0) {
    throw new Error('هیچ پرسش معتبری در فایل یافت نشد.');
  }

  return valid;
}
