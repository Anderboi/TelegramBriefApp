import { REVIEW_SECTIONS, type BriefReview, type ReviewRow } from './brief-review.ts';

export type PdfMode = 'brief' | 'extended';
export type PdfAdvice = { step: number; id: string; title: string; explanation: string; scopes?: readonly string[] };
export const PDF_CONTENT_REVISION = '1.1';

/** Export preference may hide more, but must never override an existing privacy choice. */
export function withExportPrivacy<T extends { hideDetails?: boolean }>(data: T, hide: boolean): T {
  return { ...data, hideDetails: data.hideDetails === true || hide };
}

export function mergePdfAdvice(items: readonly PdfAdvice[]): PdfAdvice[] {
  const groups = new Map<string, PdfAdvice>();
  for (const item of items) {
    const key = JSON.stringify([item.step, item.id, item.title, item.explanation]);
    const previous = groups.get(key);
    groups.set(key, { ...item, scopes: [...new Set([...(previous?.scopes ?? []), ...(item.scopes ?? [])])] });
  }
  return [...groups.values()];
}

export function buildPdfContent(review: BriefReview, mode: PdfMode, advice: readonly PdfAdvice[] = []) {
  const issueRows = (issues: BriefReview['questions']): ReviewRow[] => issues.map(issue => ({
    label: `${REVIEW_SECTIONS[issue.step - 1]} · ${issue.title}`,
    value: issue.detail || 'Обсудить и уточнить',
  }));
  return {
    sections: review.sections,
    questions: issueRows(review.questions),
    links: issueRows(review.links),
    unanswered: review.sections.flatMap(section => section.emptyTopics.length ? [{
      label: section.title,
      value: section.emptyTopics.map(topic => `${topic.scope ? topic.scope + ': ' : ''}${topic.label}`).join('; '),
    }] : []),
    advice: mode === 'extended' ? mergePdfAdvice(advice) : [],
  };
}
