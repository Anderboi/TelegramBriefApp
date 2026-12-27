"use client";

import { Button } from '@/components/ui/button';
import { ChevronDown, Pencil } from 'lucide-react';
import { objectSummary } from '@/lib/brief-object';
import { residentsSummary } from '@/lib/brief-lifestyle';
import { interiorSummary } from '@/lib/interior-options';
import { planningSummary, changeKeys, changeQuestions, readChangeDecision } from '@/lib/planning-options';
import { finishSummary } from '@/lib/finish-options';
import { engineeringNeedsSummary } from '@/lib/engineering-options';
import { buildBriefReview, REVIEW_SECTIONS, type ReviewIssue, type ReviewRows } from '@/lib/brief-review';
import type { useBriefStore } from '@/lib/store/briefStore';

type Props = { state: ReturnType<typeof useBriefStore.getState>; onEdit: (step: number) => void };

function IssueList({ issues, onEdit }: { issues: readonly ReviewIssue[]; onEdit: (step: number) => void }) {
  return <ul className="divide-y divide-border">
    {issues.map(issue => <li key={issue.id} className="flex flex-wrap items-start justify-between gap-2 py-3">
      <div className="min-w-0 flex-1 space-y-1">
        <p className="text-xs text-muted-foreground">{REVIEW_SECTIONS[issue.step - 1]}</p>
        <p className="text-sm font-medium break-words">{issue.title}</p>
        {issue.detail && <p className="text-sm text-muted-foreground break-words">{issue.detail}</p>}
      </div>
      <Button type="button" variant="outline" size="sm" className="min-h-11 shrink-0" onClick={() => onEdit(issue.step)} aria-label={`Уточнить: ${issue.title}`}>Уточнить</Button>
    </li>)}
  </ul>;
}

export function BriefReview({ state, onEdit }: Props) {
  const object = state.commonData ? objectSummary(state.commonData) : undefined;
  const rows: ReviewRows = {
    1: object ? [...object.rows, ...(object.contract ? [{ label: 'Номер договора', value: object.contract }] : [])] : [],
    2: state.residentsData ? residentsSummary(state.residentsData) : [],
    4: state.interiorData ? interiorSummary(state.interiorData) : [],
    5: state.demolitionData ? planningSummary(state.demolitionData) : [],
    6: finishSummary(state.constructionData?.preferences),
    8: engineeringNeedsSummary(state.engineeringData?.needs),
  };
  const planningQuestions: ReviewIssue[] = changeKeys.filter(key => readChangeDecision(state.demolitionData, key) === 'discuss').map(key => ({
    id: `plan.discuss.${key}`, step: 5, title: changeQuestions[key].label, detail: 'Обсудить с дизайнером',
  }));
  const review = buildBriefReview(state, rows, planningQuestions);
  return <section aria-label="Проверка ответов" className="min-w-0 space-y-5">
    <header className="space-y-2">
      <h2 className="text-2xl font-semibold">Проверьте техническое задание</h2>
      <p className="text-sm text-muted-foreground">Все восемь разделов подтверждены. Просмотрите ответы, при необходимости уточните их и скачайте документ.</p>
      <dl className="grid grid-cols-2 gap-3 rounded-lg border border-border bg-card p-4 sm:grid-cols-4">
        {[
          ['Подтверждено разделов', '8 / 8'],
          ['Описано тем', `${review.answered} / ${review.total}`],
          ['Вопросов к уточнению', review.questions.length],
          ['Связей к проверке', review.links.length],
        ].map(([label, value]) => <div key={label} className="min-w-0 space-y-1"><dt className="text-xs text-muted-foreground">{label}</dt><dd className="text-xl font-medium tabular-nums">{value}</dd></div>)}
      </dl>
    </header>
    {(review.questions.length > 0 || review.links.length > 0) && <section aria-label="Требуется уточнить" className="space-y-3 rounded-lg border border-border bg-card p-4">
      <h3 className="text-base font-medium">К уточнению</h3>
      <p className="text-sm text-muted-foreground">Это открытые пожелания и вопросы для обсуждения, а не обязательные ошибки. Они не блокируют скачивание.</p>
      {review.questions.length > 0 && <div><h4 className="text-sm font-medium">Открытые решения</h4><IssueList issues={review.questions} onEdit={onEdit} /></div>}
      {review.links.length > 0 && <div><h4 className="text-sm font-medium">Привязки к помещениям</h4><IssueList issues={review.links} onEdit={onEdit} /></div>}
    </section>}
    <section className="space-y-2" aria-label="Ответы по разделам">
      <h3 className="text-base font-medium">Ваши ответы</h3>
      {review.sections.map(section => <details key={section.step} className="group rounded-lg border border-border bg-card">
        <summary className="flex min-h-11 cursor-pointer list-none items-center gap-3 px-3 py-3 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring [&::-webkit-details-marker]:hidden sm:px-4">
          <span className="shrink-0 font-mono text-xs tabular-nums text-muted-foreground">{String(section.step).padStart(2,'0')}</span>
          <span className="min-w-0 flex-1 font-medium">{section.title}</span>
          <span className="shrink-0 text-xs tabular-nums text-muted-foreground">{section.answered}/{section.total}</span>
          <ChevronDown aria-hidden="true" className="size-4 shrink-0 transition-transform group-open:rotate-180 motion-reduce:transition-none" strokeWidth={1.75} />
        </summary>
        <div className="space-y-4 border-t border-border px-3 py-4 sm:px-4">
          {section.groups.length ? section.groups.map(group => <div key={group.id} className="min-w-0 space-y-2">
            {group.title && <h4 className="text-sm font-medium break-words">{group.title}</h4>}
            {group.rows.length ? <dl className="divide-y divide-border">{group.rows.map((row,index) => <div key={index} className="grid min-w-0 gap-1 py-2 text-sm sm:grid-cols-[minmax(0,11fr)_minmax(0,21fr)] sm:gap-3"><dt className="min-w-0 break-words text-muted-foreground">{row.label}</dt><dd className="min-w-0 whitespace-pre-wrap [overflow-wrap:anywhere]">{row.value}</dd></div>)}</dl> : <p className="text-sm text-muted-foreground">Пожелания пока не указаны.</p>}
          </div>) : <p className="text-sm text-muted-foreground">Пока нет содержательных ответов.</p>}
          {section.emptyTopics.length > 0 && <details className="rounded-md bg-muted px-3 py-2"><summary className="min-h-11 cursor-pointer py-2 text-sm text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">Без ответа: {section.emptyTopics.length} · необязательные темы</summary><ul className="space-y-1 pb-2 text-sm text-muted-foreground">{section.emptyTopics.map(topic => <li key={topic.id}>{topic.scope ? `${topic.scope}: ` : ''}{topic.label}</li>)}</ul></details>}
          <Button type="button" variant="outline" className="min-h-11 w-full sm:w-auto" onClick={() => onEdit(section.step)}><Pencil aria-hidden="true" className="size-4" strokeWidth={1.75} />Редактировать раздел</Button>
        </div>
      </details>)}
    </section>
    <p className="text-xs leading-relaxed text-muted-foreground">Тем без ответа: {review.empty}. Необязательные вопросы можно оставить открытыми. Техническую реализуемость решений проверяет специалист.</p>
  </section>;
}
