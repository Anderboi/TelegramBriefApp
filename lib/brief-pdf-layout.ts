import type { ReviewRow, ReviewSection, ReviewDetail } from './brief-review.ts';

// Presentation-only helpers. Do not truncate or split on a delimiter supplied by a client.
export function compactPdfField(row: ReviewRow | ReviewDetail): boolean {
  return row.label.length <= 44 && row.value.length <= 82 && !/[\r\n]/.test(row.label + row.value) && !/\S{23}/u.test(row.label) && !/\S{29}/u.test(row.value);
}

/** Keep an unbroken URL or identifier from overflowing the printable width.
 *  Insert only invisible line-break opportunities in the rendered string.
 *  The original text and hyperlink target remain unchanged in the model.
 */
export function printableText(text: string): string {
  return text.replace(/\S{33,}/gu, token => {
    const chars = Array.from(token);
    const chunks: string[] = [];
    for (let i = 0; i < chars.length; i += 28) chunks.push(chars.slice(i, i + 28).join(''));
    return chunks.join('\u200b');
  });
}

export function webLink(value: string): string | undefined {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' || url.protocol === 'http:' ? value : undefined;
  } catch { return undefined; }
}

/** Group optional unanswered themes by their actual room scope, not by parsing labels. */
export function unansweredPdfRows(section: ReviewSection): ReviewRow[] {
  const scopes = new Map<string, string[]>();
  for (const topic of section.emptyTopics) {
    const scope = topic.scope ?? '';
    const labels = scopes.get(scope) ?? [];
    labels.push(topic.label);
    scopes.set(scope, labels);
  }
  return [...scopes].map(([scope, labels]) => ({ label: scope || section.title, value: labels.join('; ') }));
}
