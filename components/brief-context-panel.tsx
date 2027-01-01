"use client";

import { useId, useState } from "react";
import { ChevronDown, Lightbulb } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BriefRecommendations } from "@/components/brief-recommendations";
import { BriefContentProgress } from "@/components/brief-content-progress";
import { getBriefContext } from "@/lib/brief-context";
import { getBriefRecommendations } from "@/lib/recommendations";
import type { NavigationState } from "@/lib/brief-navigation";
import { cn } from "@/lib/utils";

const formatNumber = new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 2 });

export function BriefContextPanel({ state, step }: { state: NavigationState; step: number }) {
  const [expanded, setExpanded] = useState(false);
  const contentId = useId();
  const context = getBriefContext(state, step);
  if (!context) return null;
  const tips = getBriefRecommendations(state, step);

  return (
    <aside aria-label="Контекст текущего раздела" className="min-w-0 space-y-2 xl:col-start-2 xl:row-start-1 xl:space-y-4 xl:sticky xl:top-6 xl:self-start xl:max-h-[calc(100dvh_-_136px_-_env(safe-area-inset-bottom,0px))] xl:overflow-y-auto xl:overscroll-contain">
      <BriefContentProgress state={state} step={step} />
      <section className={cn("rounded-lg border border-border bg-muted p-3 xl:p-5", !context.metrics.length && "hidden xl:block")}>
        {context.metrics.length > 0 ? (
          <dl className={cn("grid gap-x-4 gap-y-3 xl:block xl:divide-y xl:divide-border", context.metrics.length > 1 ? "grid-cols-2" : "grid-cols-1")}>
            {context.metrics.map((metric) => (
              <div key={metric.label} className="min-w-0 space-y-1 xl:py-4 xl:first:pt-0 xl:last:pb-0">
                <dt className="text-xs text-muted-foreground xl:text-sm xl:text-foreground">{metric.label}</dt>
                <dd className="flex flex-wrap items-baseline gap-x-1.5 gap-y-1">
                  <span className="break-all font-mono text-xl leading-[1.1] tabular-nums xl:text-[32px]">{formatNumber.format(metric.value)}</span>
                  {metric.unit && <span className="text-xs text-muted-foreground xl:text-sm">{metric.unit}</span>}
                </dd>
              </div>
            ))}
          </dl>
        ) : (
          <p className="text-sm text-muted-foreground">Здесь появятся сведения по мере заполнения раздела.</p>
        )}
      </section>
      <Button
        type="button"
        variant="outline"
        aria-expanded={expanded}
        aria-controls={contentId}
        onClick={() => setExpanded(value => !value)}
        className="h-auto min-h-11 w-full justify-between gap-3 whitespace-normal px-3 py-2 text-left xl:hidden"
      >
        <span className="flex min-w-0 flex-1 items-center gap-2">
          <Lightbulb aria-hidden="true" strokeWidth={1.75} className="size-5 shrink-0" />
          <span className="min-w-0">{tips.length ? "Советы для вас" : "Полезно учесть"}</span>
        </span>
        {tips.length > 0 && <span className="shrink-0 rounded-sm bg-muted px-2 py-1 font-mono text-xs tabular-nums text-foreground" aria-label={`Рекомендаций: ${tips.length}`}>{tips.length}</span>}
        <ChevronDown aria-hidden="true" strokeWidth={1.75} className={cn("size-4 shrink-0", expanded && "rotate-180")} />
      </Button>
      <div id={contentId} className={cn(!expanded && "hidden xl:block")}>
        <BriefRecommendations key={step} state={state} step={step} fallback={context} recommendations={tips} />
      </div>
    </aside>
  );
}
