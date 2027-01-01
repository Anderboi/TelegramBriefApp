"use client";

import { Check, Lightbulb, X, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { SectionRecap } from "@/lib/brief-section-recap";

/** A transient, dismissible recap. No navigation or persistence side effects. */
export function BriefSectionRecap({ recap, onDismiss }: { recap: SectionRecap; onDismiss: () => void }) {
  return (
    <aside aria-label="Итоги предыдущего раздела" className="mb-4 min-w-0 rounded-lg border border-border bg-card p-3 sm:p-4">
      <div className="flex items-start gap-3">
        <Check aria-hidden="true" strokeWidth={1.75} className="mt-1 size-5 shrink-0 text-primary" />
        <div className="min-w-0 flex-1 space-y-1" role="status">
          <p className="text-sm font-medium">{recap.title} · раздел подтверждён</p>
          <p className="text-xs leading-relaxed text-muted-foreground">
            {recap.total > 0 ? `Описано тем: ${recap.answered} из ${recap.total}` : "Нет тем для подсчёта"}
            {recap.clarify > 0 && ` · К уточнению: ${recap.clarify}`}
          </p>
          {recap.themes.length > 0 ? (
            <p className="text-xs leading-relaxed text-muted-foreground">
              {recap.themes.join("; ")}{recap.additionalThemes > 0 && `; ещё ${recap.additionalThemes}`}
            </p>
          ) : recap.clarify === 0 ? (
            <p className="text-xs text-muted-foreground">Пожелания можно дополнить позднее.</p>
          ) : null}
        </div>
        <Button type="button" variant="ghost" size="icon" aria-label="Закрыть итоги раздела" className="-mt-2 -mr-2 size-11 shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground" onClick={onDismiss}>
          <X aria-hidden="true" strokeWidth={1.75} className="size-4" />
        </Button>
      </div>
      <details className="group mt-2 border-t border-border">
        <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground [&::-webkit-details-marker]:hidden">
          <Lightbulb aria-hidden="true" strokeWidth={1.75} className="size-4 shrink-0 text-muted-foreground" />
          <span className="min-w-0 flex-1">{recap.insight.title}</span>
          <ChevronDown aria-hidden="true" strokeWidth={1.75} className="size-4 shrink-0 text-muted-foreground group-open:rotate-180" />
        </summary>
        <p className="pl-6 pb-2 text-sm leading-relaxed text-muted-foreground">{recap.insight.text}</p>
      </details>
    </aside>
  );
}
