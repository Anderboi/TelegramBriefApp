"use client";

import { Lightbulb } from "lucide-react";
import { engineeringRecommendations, type EngineeringRecommendation } from "@/lib/engineering-recommendations";
import type { EngineeringContext, EngineeringNeeds } from "@/lib/engineering-options";

function Advice({ advice, context }: { advice: EngineeringRecommendation; context: EngineeringContext }) {
  const names = advice.rooms.map(room => {
    const all = context.rooms ?? [];
    const name = room.name.trim() || 'Помещение';
    return all.filter(r => r.name.trim() === room.name.trim()).length > 1
      ? `${name} · ${all.findIndex(r => r.roomId === room.roomId) + 1}` : name;
  });
  return <article className="min-w-0 space-y-1">
    {names.length > 0 && <p className="text-xs text-muted-foreground break-words">{names.join(' · ')}</p>}
    <h3 className="text-sm font-medium leading-snug">{advice.title}</h3>
    <p className="text-sm leading-relaxed text-muted-foreground">{advice.explanation}</p>
  </article>;
}

export default function EngineeringRecommendations({ context, needs }: { context: EngineeringContext; needs?: EngineeringNeeds }) {
  const tips = engineeringRecommendations(context, needs);
  if (!tips.length) return null;
  return <section className="min-w-0 space-y-3 rounded-lg border border-border bg-card p-3 sm:p-4" aria-label="Что стоит уточнить">
    <div className="flex items-center gap-2">
      <Lightbulb className="size-5 shrink-0 text-muted-foreground" strokeWidth={1.75} aria-hidden="true"/>
      <h2 className="text-sm font-medium">Что стоит уточнить</h2>
    </div>
    <p className="text-xs text-muted-foreground">На основе ваших ответов. Это вопросы для обсуждения, а не назначенные системы.</p>
    <Advice advice={tips[0]} context={context}/>
    {tips.length > 1 && <details className="border-t border-border">
      <summary className="min-h-11 cursor-pointer py-3 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground">Другие рекомендации ({tips.length - 1})</summary>
      <div className="space-y-3 pb-1">
        {tips.slice(1).map(tip => <Advice key={tip.id} advice={tip} context={context}/>)}
      </div>
    </details>}
    <p className="text-xs text-muted-foreground">Уточнения можно записать в дополнительных пожеланиях ниже.</p>
  </section>;
}
