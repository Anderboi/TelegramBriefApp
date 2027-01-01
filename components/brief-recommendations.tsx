"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, Lightbulb } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getBriefRecommendations, resolveRecommendationIndex } from "@/lib/recommendations";
import type { NavigationState } from "@/lib/brief-navigation";
import type { Recommendation } from "@/lib/recommendations/types";

type Props = { state: NavigationState; step: number; fallback: { question: string; explanation: string }; recommendations?: readonly Recommendation[] };

export function BriefRecommendations({ state, step, fallback, recommendations }: Props) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const tips = recommendations ?? getBriefRecommendations(state, step);
  const index = resolveRecommendationIndex(tips, selectedId);
  const tip = tips[index];
  return (
    <section aria-label="Рекомендации по интерьеру" className="min-w-0 space-y-3 rounded-lg border border-border bg-card p-4 sm:p-5">
      <div className="flex items-center justify-between gap-2 text-muted-foreground">
        <div className="flex min-w-0 items-center gap-2">
          <Lightbulb aria-hidden="true" strokeWidth={1.75} className="size-5 shrink-0" />
          <span className="text-xs font-medium">{tip ? "На основе ваших ответов" : "Полезно учесть"}</span>
        </div>
        {tips.length > 1 && <span className="shrink-0 font-mono text-xs tabular-nums">{String(index + 1).padStart(2, "0")} / {String(tips.length).padStart(2, "0")}</span>}
      </div>
      <div aria-live="polite" aria-atomic="true" className="space-y-2">
        {tip && <p className="text-xs text-muted-foreground">{tip.category}</p>}
        <h2 className="text-lg font-medium leading-snug">{tip?.title ?? fallback.question}</h2>
        <p className="text-sm leading-relaxed text-muted-foreground">{tip?.explanation ?? fallback.explanation}</p>
      </div>
      {tips.length > 1 && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
          <p className="text-xs text-muted-foreground">Листайте советы</p>
          <div className="flex gap-2">
            <Button type="button" variant="outline" size="icon" className="min-h-11 min-w-11" aria-label="Предыдущая рекомендация" disabled={index <= 0} onClick={() => setSelectedId(tips[index - 1]?.id ?? null)}>
              <ChevronLeft aria-hidden="true" strokeWidth={1.75} />
            </Button>
            <Button type="button" variant="outline" size="icon" className="min-h-11 min-w-11" aria-label="Следующая рекомендация" disabled={index >= tips.length - 1} onClick={() => setSelectedId(tips[index + 1]?.id ?? null)}>
              <ChevronRight aria-hidden="true" strokeWidth={1.75} />
            </Button>
          </div>
        </div>
      )}
    </section>
  );
}
