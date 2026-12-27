"use client";

import { Lightbulb } from "lucide-react";
import { roomRecommendations, type RoomRecommendationInput } from "@/lib/recommendations/room";

export default function RoomRecommendations(props: RoomRecommendationInput) {
  const [first, ...rest] = roomRecommendations(props);
  if (!first) return null;
  return (
    <section aria-label="Рекомендации для помещения" className="min-w-0 space-y-2 rounded-lg border border-border bg-card p-3">
      <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
        <Lightbulb aria-hidden="true" strokeWidth={1.75} className="size-5 shrink-0" />
        <span>Полезно учесть</span>
      </div>
      <h3 className="text-sm font-medium">{first.title}</h3>
      <p className="text-sm leading-relaxed text-muted-foreground">{first.explanation}</p>
      {rest.length > 0 && <details className="border-t border-border pt-1">
        <summary className="min-h-11 cursor-pointer py-3 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground">Ещё рекомендации ({rest.length})</summary>
        <div className="space-y-3 pb-2">
          {rest.map(tip => <div key={tip.id} className="space-y-1 border-t border-border pt-3">
            <h4 className="text-sm font-medium">{tip.title}</h4>
            <p className="text-sm leading-relaxed text-muted-foreground">{tip.explanation}</p>
          </div>)}
        </div>
      </details>}
    </section>
  );
}
