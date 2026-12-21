import type { InnerWorldSection, InnerWorldSectionType } from '../../types/api.types';

export type SectionVisualMode =
  | 'prose'
  | 'scene'
  | 'experiment'
  | 'quote'
  | 'mirror'
  | 'question'
  | 'list';

export interface SectionRoleMeta {
  eyebrow: string;
  mode: SectionVisualMode;
}

const ROLE_REGISTRY: Record<InnerWorldSectionType, SectionRoleMeta> = {
  discover: { eyebrow: 'لایه پنهان', mode: 'prose' },
  recognize: { eyebrow: 'نقطه هم‌مرزی', mode: 'prose' },
  scene: { eyebrow: 'صحنه روزمره', mode: 'scene' },
  respond: { eyebrow: 'الگوی واکنش', mode: 'list' },
  test: { eyebrow: 'آزمایش کوچک', mode: 'experiment' },
  reflect: { eyebrow: 'درنگ', mode: 'quote' },
  contextualize: { eyebrow: 'بافت ذهنی', mode: 'prose' },
  translate: { eyebrow: 'ترجمه در عمل', mode: 'list' },
  mirror: { eyebrow: 'آینه بیرونی', mode: 'mirror' },
  remember: { eyebrow: 'یادآوری', mode: 'quote' },
  question: { eyebrow: 'پرسش باز', mode: 'question' },
  integrate: { eyebrow: 'جمع‌بندی مسیر', mode: 'prose' },
};

const FALLBACK_ROLE: SectionRoleMeta = {
  eyebrow: 'فصل تحلیل',
  mode: 'prose',
};

export function resolveSectionRole(section: InnerWorldSection): SectionRoleMeta {
  const normalized = section.type.trim().toLowerCase();
  if (normalized in ROLE_REGISTRY) {
    return ROLE_REGISTRY[normalized as InnerWorldSectionType];
  }
  return FALLBACK_ROLE;
}
