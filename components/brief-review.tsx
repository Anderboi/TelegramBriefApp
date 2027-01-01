"use client";

import { useId, useState } from 'react';
import { Button } from '@/components/ui/button';
import { ChevronDown, Pencil, ArrowDown } from 'lucide-react';
import { confirmedBriefReview } from '@/lib/brief-review-data';
import { REVIEW_SECTIONS, type ReviewIssue } from '@/lib/brief-review';
import type { useBriefStore } from '@/lib/store/briefStore';
import { cn } from '@/lib/utils';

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
  const review = confirmedBriefReview(state);
  const [expanded, setExpanded] = useState<readonly number[]>([]);
  const prefix = useId();
  const goToExport = () => {
    const heading = document.getElementById('brief-pdf-export-title');
    heading?.focus({ preventScroll: true });
    heading?.scrollIntoView({ block: 'start', behavior: 'auto' });
  };
  return <section aria-label="Проверка ответов" className="min-w-0 space-y-5">
    <header className="space-y-3">
      <h2 tabIndex={-1} className="text-2xl font-medium">Проверьте техническое задание</h2>
      <p className="text-sm text-muted-foreground">Все разделы подтверждены. Просмотрите ответы, при необходимости уточните их и скачайте документ.</p>
      <Button type="button" className="min-h-11 w-full justify-between sm:w-auto" onClick={goToExport}>
        К экспорту PDF <ArrowDown className="size-5" strokeWidth={1.75} aria-hidden="true" />
      </Button>
      <dl className="grid grid-cols-2 gap-3 rounded-lg border border-border bg-card p-4 sm:grid-cols-4">
        {[
          ['Подтверждено разделов', `${review.sections.length} / ${review.sections.length}`],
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
      {review.sections.map(section => {
        const open = expanded.includes(section.step);
        const contentId = `${prefix}-${section.step}`;
        return <div key={section.step} className="rounded-lg border border-border bg-card">
          <div className="flex min-w-0 items-center gap-1 p-1 sm:gap-2 sm:p-2">
            <button type="button" aria-expanded={open} aria-controls={contentId} onClick={() => setExpanded(previous => previous.includes(section.step) ? previous.filter(step => step !== section.step) : [...previous, section.step])} className="flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded-md px-2 py-2 text-left text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground">
              <span className="shrink-0 font-mono text-xs tabular-nums text-muted-foreground">{String(section.step).padStart(2,'0')}</span>
              <span className="min-w-0 flex-1 break-words font-medium">{section.title}</span>
              <span className="shrink-0 text-xs tabular-nums text-muted-foreground" aria-label={`Описано тем: ${section.answered} из ${section.total}`}>{section.answered}/{section.total}</span>
              <ChevronDown aria-hidden="true" className={cn("size-4 shrink-0 transition-transform motion-reduce:transition-none", open && "rotate-180")} strokeWidth={1.75} />
            </button>
            <Button type="button" variant="outline" size="default" className="h-11 w-11 shrink-0 px-0 sm:w-auto sm:px-3 md:h-11" aria-label={`Редактировать: ${section.title}`} onClick={() => onEdit(section.step)}>
              <Pencil aria-hidden="true" className="size-4" strokeWidth={1.75} /><span className="hidden sm:inline">Изменить</span>
            </Button>
          </div>
          <div id={contentId} hidden={!open} className="space-y-4 border-t border-border px-3 py-4 sm:px-4">
            {section.groups.length ? section.groups.map(group => <div key={group.id} className="min-w-0 space-y-2">
              {group.title && <h4 className="text-sm font-medium break-words">{group.title}</h4>}
              {group.rows.length ? <dl className="divide-y divide-border">{group.rows.map((row,index) => <div key={index} className="grid min-w-0 gap-1 py-2 text-sm sm:grid-cols-[minmax(0,11fr)_minmax(0,21fr)] sm:gap-3"><dt className="min-w-0 break-words text-muted-foreground">{row.label}</dt><dd className="min-w-0 whitespace-pre-wrap [overflow-wrap:anywhere]">{row.value}</dd></div>)}</dl> : <p className="text-sm text-muted-foreground">Пожелания пока не указаны.</p>}
            </div>) : <p className="text-sm text-muted-foreground">Пока нет содержательных ответов.</p>}
            {section.emptyTopics.length > 0 && <details className="rounded-md bg-muted px-3 py-2"><summary className="min-h-11 cursor-pointer py-2 text-sm text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground">Без ответа: {section.emptyTopics.length} · необязательные темы</summary><ul className="space-y-1 pb-2 text-sm text-muted-foreground">{section.emptyTopics.map(topic => <li key={topic.id}>{topic.scope ? `${topic.scope}: ` : ''}{topic.label}</li>)}</ul></details>}
          </div>
        </div>;
      })}
    </section>
    <p className="text-xs leading-relaxed text-muted-foreground">Тем без ответа: {review.empty}. Необязательные вопросы можно оставить открытыми. Техническую реализуемость решений проверяет специалист.</p>
  </section>;
}
