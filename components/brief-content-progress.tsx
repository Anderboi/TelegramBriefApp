"use client";

import { CheckCircle2, Circle, CircleDot, ChevronDown } from "lucide-react";
import { getContentProgress, type ContentProgress, type ContentProgressState, type TopicStatus } from "@/lib/brief-content-progress";

const statusLabel: Record<TopicStatus, string> = {
  answered: "Описано", clarify: "К уточнению", empty: "Пока нет ответа",
};

export function BriefContentProgress({ state, step, progress: supplied }: { state: ContentProgressState; step: number; progress?: ContentProgress }) {
  const progress = supplied ?? getContentProgress(state, step);
  if (!progress.total) return null;
  const { answered, addressed, clarify, total } = progress;
  return <details className="group min-w-0 rounded-lg border border-border bg-card px-3 xl:px-5">
    <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-md py-3 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground [&::-webkit-details-marker]:hidden">
      <span className="min-w-0 flex-1 space-y-1.5">
        <span className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1">
          <span className="font-medium">Темы с ответами</span>
          <span className="tabular-nums">{addressed} из {total}</span>
        </span>
        <span aria-hidden="true" className="flex h-1.5 overflow-hidden rounded-sm bg-muted">
          <span className="h-full bg-primary" style={{width: `${answered / total * 100}%`}}/>
          <span className="h-full bg-muted-foreground/60" style={{width: `${clarify / total * 100}%`}}/>
        </span>
        {clarify > 0 && <span className="block text-xs text-muted-foreground">К уточнению: {clarify}</span>}
      </span>
      <ChevronDown aria-hidden="true" strokeWidth={1.75} className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180 motion-reduce:transition-none"/>
    </summary>
    <div className="space-y-3 border-t border-border pb-3 pt-3">
      <p className="text-xs leading-relaxed text-muted-foreground">Тема считается затронутой, если есть хотя бы один содержательный ответ или явно указано, что её нужно уточнить. Это не оценка готовности ремонта. Необязательные вопросы можно пропустить.</p>
      <ul className="space-y-2">
        {progress.topics.map((topic,index) => {
          const Icon = topic.status === 'answered' ? CheckCircle2 : topic.status === 'clarify' ? CircleDot : Circle;
          const newScope = topic.scope && topic.scope !== progress.topics[index-1]?.scope;
          return <li key={topic.id} className="min-w-0 space-y-1">
            {newScope && <p className="border-t border-border pt-2 text-xs font-medium break-words">{topic.scope}</p>}
            <div className="flex min-w-0 flex-wrap items-start gap-x-2 gap-y-1 text-sm">
              <Icon aria-hidden="true" strokeWidth={1.75} className="mt-0.5 size-4 shrink-0 text-muted-foreground"/>
              <span className="min-w-0 flex-1 break-words">{topic.label}</span>
              <span className="text-xs leading-5 text-muted-foreground">{statusLabel[topic.status]}</span>
            </div>
          </li>;
        })}
      </ul>
    </div>
  </details>;
}
